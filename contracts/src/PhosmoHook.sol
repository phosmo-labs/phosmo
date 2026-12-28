// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {FixedPointMathLib} from "solady/utils/FixedPointMathLib.sol";
import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";
import {IHooks} from "v4-core/interfaces/IHooks.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {IUnlockCallback} from "v4-core/interfaces/callback/IUnlockCallback.sol";
import {Hooks} from "v4-core/libraries/Hooks.sol";
import {SafeCast} from "v4-core/libraries/SafeCast.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";
import {BalanceDelta} from "v4-core/types/BalanceDelta.sol";
import {
    BeforeSwapDelta,
    BeforeSwapDeltaLibrary,
    toBeforeSwapDelta
} from "v4-core/types/BeforeSwapDelta.sol";
import {Currency} from "v4-core/types/Currency.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";

import {TOKEN_SUPPLY} from "./PhosmoToken.sol";
import {PoolMath, TICK_SPACING} from "./PoolMath.sol";

/// @title The hook of every Phosmo pool
/// @notice Holds each pool's liquidity for good, charges the fees and records who gets them.
///
/// The liquidity is locked because this contract owns it and has no code that removes any. It has
/// no admin and can't be upgraded.
///
/// In every pool the pair token (MON or USDC) is `currency0` and the launched token `currency1`.
/// The pool's price is therefore tokens per pair token: when a token gets dearer, the tick falls.
contract PhosmoHook is IHooks, IUnlockCallback {
    using SafeCast for uint256;
    using PoolMath for IPoolManager;

    /// @notice Fixed for this deployment. Fees are in millionths: 5,000 is 0.5%.
    struct Config {
        /// Charged on every trade, in the pair token.
        uint24 tradingFee;
        /// What a buy pays in the launch block, the trading fee included.
        uint24 firstBuyFee;
        /// Blocks until buys pay only the trading fee.
        uint32 sniperBlocks;
        /// How far the slow price can rise in one block, in ticks (0.01% each).
        uint24 slowTicksPerBlock;
        /// Blocks between two parts of the waiting fees that `addSupport` locks, and between the
        /// launch and the first.
        uint32 supportBlocks;
        /// How much of the waiting fees one part is, in millionths.
        uint24 supportPart;
        /// The least one part is, in millionths of the starting market cap. Without it a small
        /// amount would take hundreds of calls.
        uint24 minSupportPart;
    }

    /// @notice Part of the trading fee for one address, in ten-thousandths of the whole fee.
    struct FeeShare {
        address recipient;
        uint16 bps;
    }

    /// @notice Liquidity to lock when a pool opens.
    struct Position {
        int24 tickLower;
        int24 tickUpper;
        uint128 liquidity;
    }

    struct OpenParams {
        address token;
        address pair;
        uint160 sqrtPriceX96;
        Position[] positions;
        /// The pool's own part of the trading fee, in ten-thousandths.
        uint16 poolBps;
        FeeShare[] recipients;
    }

    struct Pool {
        address pair;
        uint48 openBlock;
        int24 startTick;
        uint16 poolBps;
        /// The slow price and the block it was last moved in. See `_moveSlowTick`.
        int24 slowTick;
        uint48 slowBlock;
        /// The block `addSupport` last locked a part in, or the launch block.
        uint48 supportBlock;
        /// Fees for all recipients together since the launch, claimed or not.
        uint128 recipientFees;
        /// Fees that `addSupport` will lock in the pool.
        uint128 pendingSupport;
    }

    struct Account {
        uint16 bps;
        uint128 claimed;
    }

    enum Action {
        Open,
        Claim,
        Support
    }

    uint256 internal constant MILLION = 1_000_000;
    uint256 internal constant BPS = 10_000;
    /// @dev Above 99%, a buy with a fixed amount out would cost more than 100 times its price.
    uint256 internal constant MAX_FEE = 990_000;

    IPoolManager public immutable poolManager;
    /// @notice The only address that opens pools. Its own buys pay no sniper fee.
    address public immutable launcher;
    uint24 public immutable tradingFee;
    uint24 public immutable firstBuyFee;
    uint32 public immutable sniperBlocks;
    uint24 public immutable slowTicksPerBlock;
    uint32 public immutable supportBlocks;
    uint24 public immutable supportPart;
    uint24 public immutable minSupportPart;

    mapping(address token => Pool) internal _pools;
    mapping(address token => mapping(address recipient => Account)) internal _accounts;

    event PoolOpened(
        address indexed token,
        address indexed pair,
        uint160 sqrtPriceX96,
        uint16 poolBps,
        FeeShare[] recipients
    );
    /// @notice A trade's fee in the pair token. `sniperFee` is what a buy paid on top.
    event FeeCharged(address indexed token, bool buy, uint256 tradingFee, uint256 sniperFee);
    event FeesClaimed(address indexed token, address indexed recipient, uint256 amount);
    event SupportAdded(
        address indexed token, uint256 amount, int24 tickLower, int24 tickUpper, uint128 liquidity
    );

    error NotPoolManager();
    error NotLauncher();
    error NotAllowed();
    error InvalidConfig();
    error InvalidPair();
    error InvalidFeeSplit();
    error PoolExists();
    error NoPool();
    error PartialFill();
    error NoLiquidity();
    error NothingToClaim();
    error NothingToAdd();
    error TooSoon();

    modifier onlyPoolManager() {
        if (msg.sender != address(poolManager)) revert NotPoolManager();
        _;
    }

    /// @dev Deployed by the launcher. v4 reads a hook's permissions from its address, so the
    /// address must be mined to match them.
    constructor(IPoolManager poolManager_, Config memory config) {
        if (
            config.tradingFee > config.firstBuyFee || config.firstBuyFee > MAX_FEE
                || config.sniperBlocks == 0 || config.slowTicksPerBlock == 0
                || config.supportBlocks == 0 || config.supportPart == 0
                || config.supportPart > MILLION
        ) revert InvalidConfig();

        poolManager = poolManager_;
        launcher = msg.sender;
        tradingFee = config.tradingFee;
        firstBuyFee = config.firstBuyFee;
        sniperBlocks = config.sniperBlocks;
        slowTicksPerBlock = config.slowTicksPerBlock;
        supportBlocks = config.supportBlocks;
        supportPart = config.supportPart;
        minSupportPart = config.minSupportPart;

        Hooks.validateHookPermissions(IHooks(address(this)), permissions());
    }

    /// @notice What the hook takes part in. `beforeRemoveLiquidity` isn't there because nobody else
    /// can have liquidity to remove.
    function permissions() public pure returns (Hooks.Permissions memory p) {
        p.beforeInitialize = true;
        p.beforeAddLiquidity = true;
        p.beforeDonate = true;
        p.beforeSwap = true;
        p.afterSwap = true;
        p.beforeSwapReturnDelta = true;
        p.afterSwapReturnDelta = true;
    }

    // -----------------------------------------------------------------------------------------
    // Opening a pool

    /// @notice Opens a token's pool and locks its first liquidity. The launcher pays: tokens and an
    /// ERC-20 pair are taken from its allowance, MON from the value sent, and unused MON goes back.
    function open(OpenParams calldata params) external payable {
        if (msg.sender != launcher) revert NotLauncher();
        if (params.pair >= params.token) revert InvalidPair();

        Pool storage pool = _pools[params.token];
        if (pool.openBlock != 0) revert PoolExists();
        _setFeeSplit(params.token, params.poolBps, params.recipients);

        int24 tick = TickMath.getTickAtSqrtPrice(params.sqrtPriceX96);
        pool.pair = params.pair;
        pool.openBlock = _blockNumber();
        pool.startTick = tick;
        pool.poolBps = params.poolBps;
        pool.slowTick = tick;
        pool.slowBlock = _blockNumber();
        pool.supportBlock = _blockNumber();
        emit PoolOpened(
            params.token, params.pair, params.sqrtPriceX96, params.poolBps, params.recipients
        );

        // v4 skips a hook's callbacks for the hook's own calls, so these pass where anyone else's
        // are refused.
        poolManager.initialize(poolKey(params.token), params.sqrtPriceX96);
        bytes memory result =
            poolManager.unlock(abi.encode(Action.Open, abi.encode(params.token, params.positions)));

        // Not this contract's whole balance: anyone can force MON on it, which must not matter.
        uint256 unused = msg.value - abi.decode(result, (uint256));
        if (unused != 0) SafeTransferLib.safeTransferETH(msg.sender, unused);
    }

    function _setFeeSplit(address token, uint16 poolBps, FeeShare[] calldata recipients) internal {
        uint256 total = poolBps;
        for (uint256 i; i < recipients.length; ++i) {
            FeeShare calldata share = recipients[i];
            Account storage account = _accounts[token][share.recipient];
            if (share.recipient == address(0) || share.bps == 0 || account.bps != 0) {
                revert InvalidFeeSplit();
            }
            account.bps = share.bps;
            total += share.bps;
        }
        if (total != BPS) revert InvalidFeeSplit();
    }

    // -----------------------------------------------------------------------------------------
    // Fees on trades

    /// @notice Charges the fee when the trader fixed the pair token's amount.
    function beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata
    ) external onlyPoolManager returns (bytes4, BeforeSwapDelta, uint24) {
        address token = Currency.unwrap(key.currency1);
        _moveSlowTick(token, poolManager.tickOf(key));

        if (!_fixesPair(params)) {
            return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
        }
        uint256 fee = _feeOnFixedPair(token, sender, params);
        _charge(token, params.zeroForOne, _grossOfFixedPair(params, fee), fee);
        return (IHooks.beforeSwap.selector, toBeforeSwapDelta(fee.toInt128(), 0), 0);
    }

    /// @notice Charges the fee when the trader fixed the token's amount, now that the pair token's
    /// amount is known.
    function afterSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        BalanceDelta delta,
        bytes calldata
    ) external onlyPoolManager returns (bytes4, int128) {
        address token = Currency.unwrap(key.currency1);
        // A sell into an empty pool would move the price to its limit for free.
        if (!params.zeroForOne && poolManager.isOutOfLiquidity(key, _pools[token].startTick)) {
            revert NoLiquidity();
        }

        uint256 traded = FixedPointMathLib.abs(delta.amount0());
        if (_fixesPair(params)) {
            // The fee was charged on the whole amount, so the whole amount has to trade.
            uint256 fixedAmount = FixedPointMathLib.abs(params.amountSpecified);
            uint256 charged = _feeOnFixedPair(token, sender, params);
            uint256 expected = params.zeroForOne ? fixedAmount - charged : fixedAmount + charged;
            if (traded != expected) revert PartialFill();
            return (IHooks.afterSwap.selector, 0);
        }

        // A buyer pays the fee on top of `traded`, a seller gets `traded` less the fee.
        uint256 rate = params.zeroForOne ? buyFee(token, sender) : tradingFee;
        uint256 fee = params.zeroForOne ? _feeOnTop(traded, rate) : _feeWithin(traded, rate);
        _charge(token, params.zeroForOne, params.zeroForOne ? traded + fee : traded, fee);
        return (IHooks.afterSwap.selector, fee.toInt128());
    }

    /// @notice What a buy through `sender` pays now, in millionths of all it costs, the trading fee
    /// included. It falls evenly over `sniperBlocks`.
    function buyFee(address token, address sender) public view returns (uint256) {
        uint256 age = block.number - _pools[token].openBlock;
        if (age >= sniperBlocks || sender == launcher) return tradingFee;
        return firstBuyFee - uint256(firstBuyFee - tradingFee) * age / sniperBlocks;
    }

    /// @dev True for a buy with a fixed amount in, and for a sell with a fixed amount out.
    function _fixesPair(IPoolManager.SwapParams calldata params) internal pure returns (bool) {
        return params.zeroForOne == (params.amountSpecified < 0);
    }

    function _feeOnFixedPair(address token, address sender, IPoolManager.SwapParams calldata params)
        internal
        view
        returns (uint256)
    {
        uint256 amount = FixedPointMathLib.abs(params.amountSpecified);
        // The buyer's amount includes the fee; the seller wants the amount after it.
        return params.zeroForOne
            ? _feeWithin(amount, buyFee(token, sender))
            : _feeOnTop(amount, tradingFee);
    }

    /// @dev What the buyer pays or the pool pays out, the fee included.
    function _grossOfFixedPair(IPoolManager.SwapParams calldata params, uint256 fee)
        internal
        pure
        returns (uint256)
    {
        uint256 amount = FixedPointMathLib.abs(params.amountSpecified);
        return params.zeroForOne ? amount : amount + fee;
    }

    /// @dev The fee inside `gross`, rounded up.
    function _feeWithin(uint256 gross, uint256 rate) internal pure returns (uint256) {
        return FixedPointMathLib.fullMulDivUp(gross, rate, MILLION);
    }

    /// @dev The fee on top of `net`, so that it is `rate` of both together, rounded up.
    function _feeOnTop(uint256 net, uint256 rate) internal pure returns (uint256) {
        return FixedPointMathLib.fullMulDivUp(net, rate, MILLION - rate);
    }

    /// @dev Takes `fee` as a claim on the PoolManager and records whose it is: the trading fee
    /// follows the launch's split, everything above it goes to the pool.
    function _charge(address token, bool buy, uint256 gross, uint256 fee) internal {
        if (fee == 0) return;
        Pool storage pool = _pools[token];
        uint256 trading = FixedPointMathLib.min(_feeWithin(gross, tradingFee), fee);
        uint256 toPool = trading * pool.poolBps / BPS;

        pool.recipientFees += (trading - toPool).toUint128();
        pool.pendingSupport += (toPool + fee - trading).toUint128();
        emit FeeCharged(token, buy, trading, fee - trading);
        poolManager.mint(address(this), _currencyId(pool.pair), fee);
    }

    // -----------------------------------------------------------------------------------------
    // Paying the fees out

    /// @notice Sends a recipient their part of the fees so far. Anyone can call it.
    function claim(address token, address recipient) external returns (uint256 amount) {
        amount = claimable(token, recipient);
        if (amount == 0) revert NothingToClaim();

        _accounts[token][recipient].claimed += amount.toUint128();
        emit FeesClaimed(token, recipient, amount);
        poolManager.unlock(
            abi.encode(Action.Claim, abi.encode(_pools[token].pair, recipient, amount))
        );
    }

    /// @notice What `claim` would send now, in the pair token.
    function claimable(address token, address recipient) public view returns (uint256) {
        Account storage account = _accounts[token][recipient];
        if (account.bps == 0) return 0;
        Pool storage pool = _pools[token];
        // `recipientFees` leaves out the pool's part, so each share counts against the rest.
        return uint256(pool.recipientFees) * account.bps / (BPS - pool.poolBps) - account.claimed;
    }

    /// @notice Locks a part of the fees that wait for the pool, as a bid that spreads from just
    /// under the current price down to the starting price. Anyone can call it, but only once every
    /// `supportBlocks`.
    function addSupport(address token) external returns (uint256 amount) {
        if (_pools[token].openBlock == 0) revert NoPool();
        return
            abi.decode(poolManager.unlock(abi.encode(Action.Support, abi.encode(token))), (uint256));
    }

    /// @inheritdoc IUnlockCallback
    function unlockCallback(bytes calldata data)
        external
        onlyPoolManager
        returns (bytes memory result)
    {
        (Action action, bytes memory args) = abi.decode(data, (Action, bytes));
        if (action == Action.Open) {
            (address token, Position[] memory positions) = abi.decode(args, (address, Position[]));
            result = abi.encode(_lockPositions(token, positions));
        } else if (action == Action.Claim) {
            (address pair, address to, uint256 amount) =
                abi.decode(args, (address, address, uint256));
            poolManager.burn(address(this), _currencyId(pair), amount);
            poolManager.take(Currency.wrap(pair), to, amount);
        } else {
            result = abi.encode(_lockSupport(abi.decode(args, (address))));
        }
    }

    /// @return monPaid What it took from the value the launcher sent.
    function _lockPositions(address token, Position[] memory positions)
        internal
        returns (uint256 monPaid)
    {
        PoolKey memory key = poolKey(token);
        uint256 pairOwed;
        uint256 tokenOwed;
        for (uint256 i; i < positions.length; ++i) {
            BalanceDelta delta = _lockLiquidity(
                key, positions[i].tickLower, positions[i].tickUpper, positions[i].liquidity
            );
            pairOwed += FixedPointMathLib.abs(delta.amount0());
            tokenOwed += FixedPointMathLib.abs(delta.amount1());
        }
        if (tokenOwed != 0) _payFromLauncher(token, tokenOwed);
        if (pairOwed == 0) return 0;
        if (!key.currency0.isAddressZero()) {
            _payFromLauncher(Currency.unwrap(key.currency0), pairOwed);
            return 0;
        }
        poolManager.settle{value: pairOwed}();
        return pairOwed;
    }

    function _payFromLauncher(address erc20, uint256 amount) internal {
        poolManager.sync(Currency.wrap(erc20));
        SafeTransferLib.safeTransferFrom(erc20, launcher, address(poolManager), amount);
        poolManager.settle();
    }

    function _lockSupport(address token) internal returns (uint256 amount) {
        Pool storage pool = _pools[token];
        // One small part at a time. Whoever moves the price for some minutes, up to sell into the
        // bid or down to put it at the bottom, only reaches the parts of those minutes.
        if (block.number < uint256(pool.supportBlock) + supportBlocks) revert TooSoon();
        pool.supportBlock = _blockNumber();

        PoolKey memory key = poolKey(token);
        // The slow price keeps a pumped price from moving the bid up. It is never above the current
        // price, and below that only the pair token fits.
        int24 slowTick = _moveSlowTick(token, poolManager.tickOf(key));
        int24 tickLower = PoolMath.roundDown(slowTick) + TICK_SPACING;
        int24 tickUpper = PoolMath.roundDown(pool.startTick);
        if (tickLower >= tickUpper) revert NothingToAdd();

        uint128 liquidity = PoolMath.liquidityForPair(tickLower, tickUpper, _nextPart(pool));
        if (liquidity == 0) revert NothingToAdd();

        amount =
            FixedPointMathLib.abs(_lockLiquidity(key, tickLower, tickUpper, liquidity).amount0());
        // At most the part: the liquidity is rounded down. Checked all the same.
        pool.pendingSupport -= amount.toUint128();
        // The amount is only known after the call, and the PoolManager can't call back in here.
        // forge-lint: disable-next-line(reentrancy-events)
        emit SupportAdded(token, amount, tickLower, tickUpper, liquidity);
        poolManager.burn(address(this), _currencyId(pool.pair), amount);
    }

    /// @dev How much of the waiting fees `addSupport` locks next.
    function _nextPart(Pool storage pool) internal view returns (uint256) {
        uint256 waiting = pool.pendingSupport;
        uint256 least =
            PoolMath.worthInPair(TOKEN_SUPPLY, pool.startTick) * minSupportPart / MILLION;
        uint256 part = FixedPointMathLib.max(waiting * supportPart / MILLION, least);
        return FixedPointMathLib.min(part, waiting);
    }

    /// @dev The only place that changes liquidity, and `liquidity` can't be negative.
    function _lockLiquidity(PoolKey memory key, int24 tickLower, int24 tickUpper, uint128 liquidity)
        internal
        returns (BalanceDelta delta)
    {
        (delta,) = poolManager.modifyLiquidity(
            key,
            IPoolManager.ModifyLiquidityParams({
                tickLower: tickLower,
                tickUpper: tickUpper,
                liquidityDelta: int256(uint256(liquidity)),
                salt: 0
            }),
            ""
        );
    }

    /// @dev Moves the slow price towards `tick`, the pool's price before a trade. It follows a
    /// falling token price at once and a rising one by a few ticks per block, so a price held for
    /// a moment hardly counts. It never goes under the starting price.
    function _moveSlowTick(address token, int24 tick) internal returns (int24 slowTick) {
        Pool storage pool = _pools[token];
        slowTick = pool.slowTick;
        if (tick > slowTick) {
            // Also within a block. Otherwise somebody could undo a sale in its own block, and have
            // the bid placed as if the price had never fallen.
            slowTick = tick < pool.startTick ? tick : pool.startTick;
        } else {
            uint256 blocks = block.number - pool.slowBlock;
            // Can't overflow: the blocks come from 48 bits and the ticks from 24.
            // forge-lint: disable-next-line(unsafe-typecast)
            int256 lowest = int256(slowTick) - int256(blocks * slowTicksPerBlock);
            // Between `tick` and the old slow tick, so it fits.
            // forge-lint: disable-next-line(unsafe-typecast)
            slowTick = tick >= lowest ? tick : int24(lowest);
        }
        pool.slowTick = slowTick;
        pool.slowBlock = _blockNumber();
    }

    /// @dev 48 bits are enough for millions of years of blocks.
    function _blockNumber() internal view returns (uint48) {
        // forge-lint: disable-next-line(unsafe-typecast)
        return uint48(block.number);
    }

    // -----------------------------------------------------------------------------------------
    // Reading

    function poolOf(address token) external view returns (Pool memory) {
        return _pools[token];
    }

    /// @notice A recipient's part of the trading fee, in ten-thousandths of the whole fee.
    function feeShareOf(address token, address recipient) external view returns (uint256) {
        return _accounts[token][recipient].bps;
    }

    /// @notice The v4 key of a token's pool. The pool's own fee is 0: the hook charges it.
    function poolKey(address token) public view returns (PoolKey memory) {
        return PoolKey({
            currency0: Currency.wrap(_pools[token].pair),
            currency1: Currency.wrap(token),
            fee: 0,
            tickSpacing: TICK_SPACING,
            hooks: IHooks(address(this))
        });
    }

    function _currencyId(address currency) internal pure returns (uint256) {
        return uint160(currency);
    }

    // -----------------------------------------------------------------------------------------
    // Refused for everyone but this contract, whose own calls v4 doesn't send here

    function beforeInitialize(address, PoolKey calldata, uint160) external pure returns (bytes4) {
        revert NotAllowed();
    }

    function beforeAddLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata,
        bytes calldata
    ) external pure returns (bytes4) {
        revert NotAllowed();
    }

    function beforeDonate(address, PoolKey calldata, uint256, uint256, bytes calldata)
        external
        pure
        returns (bytes4)
    {
        revert NotAllowed();
    }

    // Part of the interface, but never called: the hook's address doesn't ask for them.

    function afterInitialize(address, PoolKey calldata, uint160, int24)
        external
        pure
        returns (bytes4)
    {
        revert NotAllowed();
    }

    function afterAddLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata,
        BalanceDelta,
        BalanceDelta,
        bytes calldata
    ) external pure returns (bytes4, BalanceDelta) {
        revert NotAllowed();
    }

    function beforeRemoveLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata,
        bytes calldata
    ) external pure returns (bytes4) {
        revert NotAllowed();
    }

    function afterRemoveLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata,
        BalanceDelta,
        BalanceDelta,
        bytes calldata
    ) external pure returns (bytes4, BalanceDelta) {
        revert NotAllowed();
    }

    function afterDonate(address, PoolKey calldata, uint256, uint256, bytes calldata)
        external
        pure
        returns (bytes4)
    {
        revert NotAllowed();
    }
}
