// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Ownable} from "solady/auth/Ownable.sol";
import {EIP712} from "solady/utils/EIP712.sol";
import {ReentrancyGuardTransient} from "solady/utils/ReentrancyGuardTransient.sol";
import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";
import {SignatureCheckerLib} from "solady/utils/SignatureCheckerLib.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {IUnlockCallback} from "v4-core/interfaces/callback/IUnlockCallback.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";
import {BalanceDelta} from "v4-core/types/BalanceDelta.sol";
import {Currency} from "v4-core/types/Currency.sol";

import {FounderLocks} from "./FounderLocks.sol";
import {PhosmoHook} from "./PhosmoHook.sol";
import {PhosmoToken, TOKEN_SUPPLY} from "./PhosmoToken.sol";
import {PoolMath, TICK_SPACING} from "./PoolMath.sol";

/// @title Launches a token that trades from its first block
/// @notice `launch` creates the token, locks its whole supply in a Uniswap v4 pool, buys the
/// founders' share and locks it, all in one transaction.
///
/// Phosmo gets the launch fee and a share of the trading fee. This contract is the one that the
/// hook pays, because a token's recipients never change and the treasury can: see `withdrawFees`.
///
/// The owner decides only about new launches: which pair tokens they can use and at what starting
/// price, the launch fee and Phosmo's share, both up to a fixed maximum, and whether launching is
/// paused. Nothing here reaches a token that has launched.
contract InstantLauncher is IUnlockCallback, Ownable, EIP712, ReentrancyGuardTransient {
    /// @notice Fixed for this deployment, except `launchFee`, `platformBps`, `treasury` and the
    /// owner.
    struct Config {
        address owner;
        address treasury;
        /// In MON, whatever the pair token is.
        uint256 launchFee;
        uint256 maxLaunchFee;
        /// Phosmo's share of the trading fee, in ten-thousandths of the whole fee.
        uint16 platformBps;
        uint16 maxPlatformBps;
        /// The most the founders can buy together, in ten-thousandths of the supply.
        uint16 founderCapBps;
        uint8 maxFounders;
        uint8 maxRecipients;
        uint32 minLock;
        uint32 maxLock;
        uint32 maxRelease;
    }

    /// @notice A token that launches can pair with, and what a new token's whole supply is worth in
    /// it at the start, in its base units.
    struct Pair {
        address token;
        uint256 startMarketCap;
    }

    /// @notice A pair's starting price as the pool's tick. The higher the tick, the cheaper the
    /// launched token.
    struct PairTerms {
        bool allowed;
        int24 startTick;
    }

    struct Founder {
        address wallet;
        /// Tokens bought at launch; may be 0.
        uint128 amount;
        /// Seconds until anything is released; 0 is no lock.
        uint32 lockFor;
        /// Seconds the release then takes; 0 is all at once.
        uint32 releaseOver;
    }

    struct LaunchParams {
        string name;
        string symbol;
        address pair;
        /// Picks the token's address together with the sender. See `tokenAddress`.
        bytes32 salt;
        /// The sender first. Every other founder signs `consentDigest`.
        Founder[] founders;
        /// The pool's own part of the trading fee, in ten-thousandths of the whole fee. Together with
        /// the recipients' and `platformBps` it has to come to 10,000.
        uint16 poolBps;
        /// Without Phosmo, which the launch adds.
        PhosmoHook.FeeShare[] recipients;
        uint256 deadline;
        /// The most the founders' tokens may cost, fee included, in the pair token.
        uint256 maxCost;
        /// What the sender saw. The launch reverts if any of them has changed since.
        int24 startTick;
        uint256 launchFee;
        uint16 platformBps;
    }

    struct Purchase {
        address token;
        address pair;
        address payer;
        uint256 amount;
        uint256 maxCost;
    }

    uint256 internal constant BPS = 10_000;

    bytes32 internal constant FOUNDER_TYPEHASH =
        keccak256("Founder(address wallet,uint128 amount,uint32 lockFor,uint32 releaseOver)");
    bytes32 internal constant FEE_SHARE_TYPEHASH =
        keccak256("FeeShare(address recipient,uint16 bps)");
    bytes32 internal constant CONSENT_TYPEHASH = keccak256(
        "Consent(address issuer,string name,string symbol,address pair,bytes32 salt,Founder[] founders,uint16 platformBps,uint16 poolBps,FeeShare[] recipients,uint256 deadline,uint256 nonce)"
        "FeeShare(address recipient,uint16 bps)"
        "Founder(address wallet,uint128 amount,uint32 lockFor,uint32 releaseOver)"
    );

    IPoolManager public immutable poolManager;
    PhosmoHook public immutable hook;
    FounderLocks public immutable locks;

    uint256 public immutable maxLaunchFee;
    uint256 public immutable maxPlatformBps;
    uint256 public immutable founderCap;
    uint256 public immutable maxFounders;
    uint256 public immutable maxRecipients;
    uint256 public immutable minLock;
    uint256 public immutable maxLock;
    uint256 public immutable maxRelease;

    address public treasury;
    bool public paused;
    /// @notice Phosmo's share of the trading fee of new launches, in ten-thousandths of the whole
    /// fee. What a launched token pays is in the hook: `feeShareOf(token, this contract)`.
    uint16 public platformBps;
    uint256 public launchFee;
    mapping(address pair => PairTerms) public pairs;
    /// @notice Part of what a founder signs. A signature counts only while this number is the one
    /// in it, so raising it takes back every signature given so far. See `withdrawSignatures`.
    mapping(address founder => uint256) public consentNonce;

    event Launched(
        address indexed token,
        address indexed issuer,
        address indexed pair,
        string name,
        string symbol,
        int24 startTick,
        Founder[] founders,
        uint256 foundersCost
    );
    event SignaturesWithdrawn(address indexed founder, uint256 nonce);
    event PairSet(address indexed pair, bool allowed, int24 startTick);
    event LaunchFeeSet(uint256 launchFee);
    event PlatformBpsSet(uint16 platformBps);
    event TreasurySet(address indexed treasury);
    event PausedSet(bool paused);

    error Paused();
    error Expired();
    error NotPoolManager();
    error InvalidConfig();
    error InvalidName();
    error InvalidFounders();
    error InvalidLock();
    error InvalidSignature();
    error PairNotAllowed();
    error TermsChanged();
    error LaunchFeeTooHigh();
    error PlatformBpsTooHigh();
    error TooManyFounders();
    error TooManyRecipients();
    error FounderCapExceeded();
    error TokenBelowPair();
    error CostTooHigh();
    error NotEnoughValue();

    /// @param hookSalt Gives the hook an address that asks v4 for the right callbacks.
    constructor(
        IPoolManager poolManager_,
        Config memory config,
        Pair[] memory pairs_,
        PhosmoHook.Config memory hookConfig,
        bytes32 hookSalt
    ) {
        if (
            config.owner == address(0) || config.maxPlatformBps >= BPS
                || config.founderCapBps >= BPS || config.maxFounders == 0 || config.minLock == 0
                || config.minLock > config.maxLock
        ) revert InvalidConfig();

        poolManager = poolManager_;
        maxLaunchFee = config.maxLaunchFee;
        maxPlatformBps = config.maxPlatformBps;
        founderCap = TOKEN_SUPPLY * config.founderCapBps / BPS;
        maxFounders = config.maxFounders;
        maxRecipients = config.maxRecipients;
        minLock = config.minLock;
        maxLock = config.maxLock;
        maxRelease = config.maxRelease;

        _initializeOwner(config.owner);
        _setTreasury(config.treasury);
        _setLaunchFee(config.launchFee);
        _setPlatformBps(config.platformBps);
        for (uint256 i; i < pairs_.length; ++i) {
            _setPair(pairs_[i].token, pairs_[i].startMarketCap);
        }

        hook = new PhosmoHook{salt: hookSalt}(poolManager_, hookConfig);
        locks = new FounderLocks(address(this));
    }

    // -----------------------------------------------------------------------------------------
    // Launching

    /// @notice Launches a token. Send the launch fee in MON and, for a MON pair, up to `maxCost` for
    /// the founders' tokens on top; what isn't used comes back. For an ERC-20 pair, approve this
    /// contract for `maxCost` instead.
    /// @param signatures One from each founder after the first, in their order.
    function launch(LaunchParams calldata params, bytes[] calldata signatures)
        external
        payable
        nonReentrant
        returns (address token)
    {
        if (paused) revert Paused();
        if (block.timestamp > params.deadline) revert Expired();
        PairTerms memory terms = pairs[params.pair];
        if (!terms.allowed) revert PairNotAllowed();
        if (
            terms.startTick != params.startTick || launchFee != params.launchFee
                || platformBps != params.platformBps
        ) revert TermsChanged();
        if (msg.value < params.launchFee) revert NotEnoughValue();
        if (bytes(params.name).length == 0 || bytes(params.symbol).length == 0) {
            revert InvalidName();
        }
        if (params.recipients.length > maxRecipients) revert TooManyRecipients();
        uint256 bought = _checkFounders(params.founders);
        _checkSignatures(params, signatures);

        token = address(
            new PhosmoToken{salt: _tokenSalt(msg.sender, params.salt)}(params.name, params.symbol)
        );
        if (token <= params.pair) revert TokenBelowPair();
        _openPool(token, params);

        uint256 unused = msg.value - params.launchFee;
        uint256 cost;
        if (bought != 0) {
            cost = _buy(token, params, bought, unused);
            if (params.pair == address(0)) unused -= cost;
            _handOver(token, params.founders);
        }

        _emitLaunched(token, params, cost);
        if (unused != 0) SafeTransferLib.safeTransferETH(msg.sender, unused);
    }

    /// @dev On its own because `launch` has no room left on the stack for it. It comes after the
    /// calls because it reports the cost; `launch` can't be entered twice.
    function _emitLaunched(address token, LaunchParams calldata params, uint256 cost) internal {
        // forge-lint: disable-start(reentrancy-events)
        emit Launched(
            token,
            msg.sender,
            params.pair,
            params.name,
            params.symbol,
            params.startTick,
            params.founders,
            cost
        );
        // forge-lint: disable-end(reentrancy-events)
    }

    /// @notice Where a launch will put its token. The address has to be above the pair token's:
    /// try salts until it is.
    function tokenAddress(
        address issuer,
        bytes32 salt,
        string calldata name,
        string calldata symbol
    ) external view returns (address) {
        // The code is always the same, so two different inputs can't look alike.
        bytes32 codeHash = keccak256(
            // forge-lint: disable-next-line(encode-packed-collision)
            abi.encodePacked(type(PhosmoToken).creationCode, abi.encode(name, symbol))
        );
        bytes32 hash = keccak256(
            abi.encodePacked(bytes1(0xff), address(this), _tokenSalt(issuer, salt), codeHash)
        );
        return address(uint160(uint256(hash)));
    }

    /// @notice Takes back every signature the sender has given as a co-founder, for every launch that
    /// hasn't happened yet. Terms that changed since leave the old signature valid until its
    /// deadline, and only this ends it sooner. It can't undo a launch, and one that lands first
    /// still counts. Works while launching is paused too.
    function withdrawSignatures() external {
        emit SignaturesWithdrawn(msg.sender, ++consentNonce[msg.sender]);
    }

    /// @notice What `founder` signs to agree to a launch (EIP-712), for each founder after the first:
    /// every term that can't change later, and their `consentNonce`. Phosmo's share is one of the
    /// terms, so what they sign shows who gets the whole trading fee. It leaves out the starting
    /// price and the launch fee, which can move before the launch.
    function consentDigest(address issuer, LaunchParams calldata params, address founder)
        public
        view
        returns (bytes32)
    {
        return _consentDigest(_consentTerms(issuer, params), founder);
    }

    /// @dev The terms are the same for every founder, so a launch encodes them once. The number comes
    /// last in the type, which makes the whole encoding these two parts in a row.
    function _consentDigest(bytes memory terms, address founder) internal view returns (bytes32) {
        return _hashTypedData(keccak256(bytes.concat(terms, bytes32(consentNonce[founder]))));
    }

    /// @dev The encoded `Consent` up to its last member, the founder's number.
    function _consentTerms(address issuer, LaunchParams calldata params)
        internal
        pure
        returns (bytes memory)
    {
        bytes32[] memory founders = new bytes32[](params.founders.length);
        for (uint256 i; i < founders.length; ++i) {
            founders[i] = keccak256(abi.encode(FOUNDER_TYPEHASH, params.founders[i]));
        }
        bytes32[] memory recipients = new bytes32[](params.recipients.length);
        for (uint256 i; i < recipients.length; ++i) {
            recipients[i] = keccak256(abi.encode(FEE_SHARE_TYPEHASH, params.recipients[i]));
        }
        return abi.encode(
            CONSENT_TYPEHASH,
            issuer,
            keccak256(bytes(params.name)),
            keccak256(bytes(params.symbol)),
            params.pair,
            params.salt,
            keccak256(abi.encodePacked(founders)),
            params.platformBps,
            params.poolBps,
            keccak256(abi.encodePacked(recipients)),
            params.deadline
        );
    }

    /// @return bought The founders' tokens together.
    function _checkFounders(Founder[] calldata founders) internal view returns (uint256 bought) {
        if (founders.length == 0 || founders[0].wallet != msg.sender) revert InvalidFounders();
        if (founders.length > maxFounders) revert TooManyFounders();

        for (uint256 i; i < founders.length; ++i) {
            Founder calldata founder = founders[i];
            if (founder.wallet == address(0)) revert InvalidFounders();
            for (uint256 j; j < i; ++j) {
                if (founders[j].wallet == founder.wallet) revert InvalidFounders();
            }
            if (founder.lockFor == 0 || founder.amount == 0) {
                // No lock, or nothing to lock. Refused rather than ignored, so that nobody shows a
                // lock that holds nothing.
                if (founder.lockFor != 0 || founder.releaseOver != 0) revert InvalidLock();
            } else if (
                founder.lockFor < minLock || founder.lockFor > maxLock
                    || founder.releaseOver > maxRelease
            ) {
                revert InvalidLock();
            }
            bought += founder.amount;
        }
        if (bought > founderCap) revert FounderCapExceeded();
    }

    function _checkSignatures(LaunchParams calldata params, bytes[] calldata signatures)
        internal
        view
    {
        if (signatures.length != params.founders.length - 1) revert InvalidSignature();
        if (signatures.length == 0) return;
        bytes memory terms = _consentTerms(msg.sender, params);
        for (uint256 i; i < signatures.length; ++i) {
            address founder = params.founders[i + 1].wallet;
            bool valid = SignatureCheckerLib.isValidSignatureNowCalldata(
                founder, _consentDigest(terms, founder), signatures[i]
            );
            if (!valid) revert InvalidSignature();
        }
    }

    /// @dev One position holds the whole supply, from the starting price up to the highest there is.
    /// Rounding leaves a speck of it here, far less than a millionth of a token.
    function _openPool(address token, LaunchParams calldata params) internal {
        int24 lowest = TickMath.minUsableTick(TICK_SPACING);
        PhosmoHook.Position[] memory positions = new PhosmoHook.Position[](1);
        positions[0] = PhosmoHook.Position({
            tickLower: lowest,
            tickUpper: params.startTick,
            liquidity: PoolMath.liquidityForToken(lowest, params.startTick, TOKEN_SUPPLY)
        });

        SafeTransferLib.safeApprove(token, address(hook), TOKEN_SUPPLY);
        hook.open(
            PhosmoHook.OpenParams({
                token: token,
                pair: params.pair,
                sqrtPriceX96: TickMath.getSqrtPriceAtTick(params.startTick),
                positions: positions,
                poolBps: params.poolBps,
                recipients: _withPlatform(params.recipients, params.platformBps)
            })
        );
        SafeTransferLib.safeApprove(token, address(hook), 0);
    }

    /// @dev The hook refuses a split that doesn't come to 10,000, and one that names a recipient
    /// twice, this contract included. It also refuses a share of 0, so without one Phosmo is left
    /// out.
    function _withPlatform(PhosmoHook.FeeShare[] calldata recipients, uint16 platformBps_)
        internal
        view
        returns (PhosmoHook.FeeShare[] memory all)
    {
        uint256 count = recipients.length;
        all = new PhosmoHook.FeeShare[](platformBps_ == 0 ? count : count + 1);
        for (uint256 i; i < count; ++i) {
            all[i] = recipients[i];
        }
        if (platformBps_ != 0) all[count] = PhosmoHook.FeeShare(address(this), platformBps_);
    }

    /// @dev Buys the founders' tokens from the pool. The hook charges the trading fee on it, but no
    /// sniper fee.
    function _buy(address token, LaunchParams calldata params, uint256 amount, uint256 value)
        internal
        returns (uint256 cost)
    {
        // For MON, stay within what was sent: this contract also holds Phosmo's fees.
        uint256 maxCost = params.maxCost;
        if (params.pair == address(0) && value < maxCost) maxCost = value;
        cost = abi.decode(
            poolManager.unlock(
                abi.encode(Purchase(token, params.pair, msg.sender, amount, maxCost))
            ),
            (uint256)
        );
    }

    /// @inheritdoc IUnlockCallback
    function unlockCallback(bytes calldata data) external returns (bytes memory) {
        if (msg.sender != address(poolManager)) revert NotPoolManager();
        Purchase memory p = abi.decode(data, (Purchase));

        BalanceDelta delta = poolManager.swap(
            hook.poolKey(p.token),
            IPoolManager.SwapParams({
                zeroForOne: true,
                // At most the founders' cap, so it fits.
                // forge-lint: disable-next-line(unsafe-typecast)
                amountSpecified: int256(p.amount),
                sqrtPriceLimitX96: TickMath.MIN_SQRT_PRICE + 1
            }),
            ""
        );
        // A buy pays, so the amount is negative. If it weren't, this would be too high to pass.
        // forge-lint: disable-next-line(unsafe-typecast)
        uint256 cost = uint256(-int256(delta.amount0()));
        if (cost > p.maxCost) revert CostTooHigh();

        if (p.pair == address(0)) {
            poolManager.settle{value: cost}();
        } else {
            poolManager.sync(Currency.wrap(p.pair));
            // The payer is whoever called `launch`: see `_buy`, the only place that unlocks.
            // forge-lint: disable-next-line(arbitrary-send-erc20)
            SafeTransferLib.safeTransferFrom(p.pair, p.payer, address(poolManager), cost);
            poolManager.settle();
        }
        poolManager.take(Currency.wrap(p.token), address(this), p.amount);
        return abi.encode(cost);
    }

    function _handOver(address token, Founder[] calldata founders) internal {
        SafeTransferLib.safeApprove(token, address(locks), founderCap);
        for (uint256 i; i < founders.length; ++i) {
            Founder calldata founder = founders[i];
            if (founder.amount == 0) continue;
            if (founder.lockFor == 0) {
                SafeTransferLib.safeTransfer(token, founder.wallet, founder.amount);
                continue;
            }
            // forge-lint: disable-next-line(unsafe-typecast)
            uint64 start = uint64(block.timestamp) + founder.lockFor;
            locks.lock(token, founder.wallet, founder.amount, start, start + founder.releaseOver);
        }
        SafeTransferLib.safeApprove(token, address(locks), 0);
    }

    /// @dev Mixed with the issuer, so nobody can take a token's address first.
    function _tokenSalt(address issuer, bytes32 salt) internal pure returns (bytes32) {
        return keccak256(abi.encode(issuer, salt));
    }

    // -----------------------------------------------------------------------------------------
    // The owner, for new launches only

    /// @notice Allows a pair token at a starting market cap, in its base units, or stops it with 0.
    function setPair(address pair, uint256 startMarketCap) external onlyOwner {
        _setPair(pair, startMarketCap);
    }

    function setLaunchFee(uint256 launchFee_) external onlyOwner {
        _setLaunchFee(launchFee_);
    }

    /// @notice Sets Phosmo's share of the trading fee for new launches. A launched token keeps its
    /// own.
    function setPlatformBps(uint16 platformBps_) external onlyOwner {
        _setPlatformBps(platformBps_);
    }

    function setTreasury(address treasury_) external onlyOwner {
        _setTreasury(treasury_);
    }

    /// @notice Stops new launches, or allows them again.
    function setPaused(bool paused_) external onlyOwner {
        paused = paused_;
        emit PausedSet(paused_);
    }

    /// @notice Sends what this contract holds of a pair token to the treasury: MON with `address(0)`,
    /// or an ERC-20. Anyone can call it. Phosmo's share of a token's trading fee gets here through
    /// the hook's `claim(token, this contract)`, which anyone can call too.
    ///
    /// It takes any address, so that a pair the owner has stopped still pays out. Outside of a
    /// launch, nothing in here belongs to anybody else.
    function withdrawFees(address pair) external nonReentrant {
        // Only the owner chooses the treasury.
        if (pair == address(0)) {
            // forge-lint: disable-next-line(arbitrary-send-eth)
            SafeTransferLib.safeTransferAllETH(treasury);
        } else {
            SafeTransferLib.safeTransferAll(pair, treasury);
        }
    }

    /// @notice Takes Phosmo's share in MON, which the hook has the PoolManager send. Anyone else's
    /// would be a mistake.
    receive() external payable {
        if (msg.sender != address(poolManager)) revert NotPoolManager();
    }

    function _setPair(address pair, uint256 startMarketCap) internal {
        PairTerms memory terms;
        if (startMarketCap != 0) {
            terms = PairTerms(true, PoolMath.startTickFor(startMarketCap, TOKEN_SUPPLY));
        }
        pairs[pair] = terms;
        emit PairSet(pair, terms.allowed, terms.startTick);
    }

    function _setLaunchFee(uint256 launchFee_) internal {
        if (launchFee_ > maxLaunchFee) revert LaunchFeeTooHigh();
        launchFee = launchFee_;
        emit LaunchFeeSet(launchFee_);
    }

    function _setPlatformBps(uint16 platformBps_) internal {
        if (platformBps_ > maxPlatformBps) revert PlatformBpsTooHigh();
        platformBps = platformBps_;
        emit PlatformBpsSet(platformBps_);
    }

    function _setTreasury(address treasury_) internal {
        if (treasury_ == address(0)) revert InvalidConfig();
        treasury = treasury_;
        emit TreasurySet(treasury_);
    }

    // -----------------------------------------------------------------------------------------

    function _domainNameAndVersion()
        internal
        pure
        override
        returns (string memory name, string memory version)
    {
        return ("Phosmo InstantLauncher", "1");
    }

    /// @dev Solady's guard uses transient storage only on Ethereum unless told otherwise. Monad has
    /// it too.
    function _useTransientReentrancyGuardOnlyOnMainnet() internal pure override returns (bool) {
        return false;
    }
}
