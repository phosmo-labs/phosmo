// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "solady/tokens/ERC20.sol";
import {FixedPointMathLib} from "solady/utils/FixedPointMathLib.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {BalanceDelta} from "v4-core/types/BalanceDelta.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";

import {Launchpad} from "../../script/Launchpad.sol";
import {Monad} from "../../script/Monad.sol";
import {FounderLocks} from "../../src/FounderLocks.sol";
import {InstantLauncher} from "../../src/InstantLauncher.sol";
import {PhosmoHook} from "../../src/PhosmoHook.sol";
import {PhosmoToken, TOKEN_SUPPLY} from "../../src/PhosmoToken.sol";
import {PoolMath} from "../../src/PoolMath.sol";
import {MockUsdc} from "./MockUsdc.sol";
import {TradeRouter} from "./TradeRouter.sol";

/// @notice The whole set of contracts, deployed with the values we would deploy, and short ways to
/// launch and trade.
abstract contract PhosmoTest is Test {
    using PoolMath for IPoolManager;

    uint256 internal constant MILLION = 1_000_000;
    address internal constant MON = address(0);

    IPoolManager internal manager;
    InstantLauncher internal launcher;
    PhosmoHook internal hook;
    FounderLocks internal locks;
    TradeRouter internal router;
    address internal usdc = Monad.mainnet().usdc;

    address internal owner = makeAddr("owner");
    address internal treasury = makeAddr("treasury");
    address internal team = makeAddr("team");
    address internal trader = makeAddr("trader");
    address internal issuer;
    uint256 internal issuerKey;
    address internal partner;
    uint256 internal partnerKey;

    function setUp() public virtual {
        // Compiled on its own, because it isn't MIT: see foundry.toml.
        require(
            vm.exists("out-v4/PoolManager.sol/PoolManager.json"),
            "Uniswap's PoolManager isn't built yet. Run `vp run contracts:ready`"
        );
        // A real date and block. At second 1, or at a round number, a wrong sum can look right.
        vm.warp(1_800_000_001);
        vm.roll(99_999_999);
        manager = IPoolManager(
            deployCode("out-v4/PoolManager.sol/PoolManager.json", abi.encode(address(this)))
        );
        // At USDC's real address, so that tokens fall on both sides of it as they will on Monad.
        deployCodeTo("MockUsdc.sol", usdc);
        deployPhosmo();
    }

    function deployPhosmo() internal {
        launcher = Launchpad.deploy(
            address(this),
            manager,
            Launchpad.launcherConfig(owner, treasury),
            Launchpad.pairs(usdc),
            Launchpad.hookConfig()
        );
        hook = launcher.hook();
        locks = launcher.locks();
        router = new TradeRouter(manager);
        (issuer, issuerKey) = makeAddrAndKey("issuer");
        (partner, partnerKey) = makeAddrAndKey("partner");
        for (uint256 i; i < 3; ++i) {
            address who = [issuer, partner, trader][i];
            vm.deal(who, 1e30);
            giveUsdc(who, 1e15);
            vm.startPrank(who);
            ERC20(usdc).approve(address(router), type(uint256).max);
            ERC20(usdc).approve(address(launcher), type(uint256).max);
            vm.stopPrank();
        }
    }

    function giveUsdc(address who, uint256 amount) internal virtual {
        MockUsdc(usdc).mint(who, amount);
    }

    // -------------------------------------------------------------------------------------------
    // Launching

    /// @notice A launch by `issuer` alone, who buys nothing, with the default fee split.
    function basicParams(address pair)
        internal
        view
        returns (InstantLauncher.LaunchParams memory p)
    {
        (, int24 startTick) = launcher.pairs(pair);
        p.name = "Mossy";
        p.symbol = "MOSS";
        p.pair = pair;
        p.founders = new InstantLauncher.Founder[](1);
        p.founders[0].wallet = issuer;
        // Phosmo's share, then half of the rest for the issuer and half for the pool.
        p.platformBps = launcher.platformBps();
        uint16 half = (10_000 - p.platformBps) / 2;
        p.poolBps = 10_000 - p.platformBps - half;
        p.recipients = new PhosmoHook.FeeShare[](1);
        p.recipients[0] = PhosmoHook.FeeShare(issuer, half);
        p.deadline = block.timestamp + 1 hours;
        p.maxCost = type(uint128).max;
        p.startTick = startTick;
        p.launchFee = launcher.launchFee();
        p.salt = findSalt(p);
    }

    /// @notice Two founders with locked shares, and three recipients for 40% of the fee. Phosmo gets
    /// 20% and the pool 40%.
    function fullParams(address pair)
        internal
        view
        returns (InstantLauncher.LaunchParams memory p)
    {
        p = basicParams(pair);
        p.founders = new InstantLauncher.Founder[](2);
        p.founders[0] = InstantLauncher.Founder(issuer, 40_000_000e18, 90 days, 60 days);
        p.founders[1] = InstantLauncher.Founder(partner, 20_000_000e18, 30 days, 0);
        p.recipients = new PhosmoHook.FeeShare[](3);
        p.recipients[0] = PhosmoHook.FeeShare(issuer, 2_000);
        p.recipients[1] = PhosmoHook.FeeShare(partner, 1_201);
        p.recipients[2] = PhosmoHook.FeeShare(team, 799);
    }

    /// @notice Everyone the hook pays for this launch: the recipients it names, and Phosmo last.
    function allRecipients(InstantLauncher.LaunchParams memory p)
        internal
        view
        returns (PhosmoHook.FeeShare[] memory all)
    {
        uint256 count = p.recipients.length;
        all = new PhosmoHook.FeeShare[](count + 1);
        for (uint256 i; i < count; ++i) {
            all[i] = p.recipients[i];
        }
        all[count] = PhosmoHook.FeeShare(address(launcher), p.platformBps);
    }

    function setPlatformBps(uint256 bps) internal {
        vm.prank(owner);
        launcher.setPlatformBps(uint16(bps));
    }

    /// @notice A salt whose token address is above the pair's and still free.
    function findSalt(InstantLauncher.LaunchParams memory p) internal view returns (bytes32 salt) {
        while (true) {
            address token = launcher.tokenAddress(issuer, salt, p.name, p.symbol);
            if (token > p.pair && token.code.length == 0) return salt;
            salt = bytes32(uint256(salt) + 1);
        }
    }

    function sign(InstantLauncher.LaunchParams memory p, uint256 key)
        internal
        view
        returns (bytes memory)
    {
        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(key, launcher.consentDigest(issuer, p, vm.addr(key)));
        return abi.encodePacked(r, s, v);
    }

    function signatures(InstantLauncher.LaunchParams memory p)
        internal
        view
        returns (bytes[] memory list)
    {
        list = new bytes[](p.founders.length - 1);
        if (list.length == 1) list[0] = sign(p, partnerKey);
    }

    /// @notice What to send with a launch: the fee, and plenty for the founders' tokens.
    function valueFor(InstantLauncher.LaunchParams memory p) internal pure returns (uint256) {
        return p.launchFee + (p.pair == MON ? 1_000_000 ether : 0);
    }

    function launch(InstantLauncher.LaunchParams memory p) internal returns (address token) {
        bytes[] memory signed = signatures(p);
        uint256 value = valueFor(p);
        vm.prank(issuer);
        token = launcher.launch{value: value}(p, signed);
        for (uint256 i; i < 3; ++i) {
            vm.prank([issuer, partner, trader][i]);
            ERC20(token).approve(address(router), type(uint256).max);
        }
    }

    /// @notice A launch whose sniper fee is over.
    function launchAndWait(address pair) internal returns (address token) {
        token = launch(basicParams(pair));
        vm.roll(block.number + hook.sniperBlocks());
    }

    // -------------------------------------------------------------------------------------------
    // Trading

    /// @param amount Negative fixes what goes in, positive what comes out.
    /// @return pair What `who` paid (negative) or received, in the pair token.
    /// @return tokens The same in the launched token.
    function trade(address who, address token, bool buy, int256 amount)
        internal
        returns (int256 pair, int256 tokens)
    {
        PoolKey memory key = hook.poolKey(token);
        uint256 value = buy && key.currency0.isAddressZero() ? who.balance : 0;
        vm.prank(who);
        BalanceDelta delta = router.trade{value: value}(key, buy, amount);
        return (delta.amount0(), delta.amount1());
    }

    function buyFor(address who, address token, uint256 spend) internal returns (uint256 bought) {
        (, int256 tokens) = trade(who, token, true, -int256(spend));
        return uint256(tokens);
    }

    function sell(address who, address token, uint256 tokens) internal returns (uint256 received) {
        (int256 pair,) = trade(who, token, false, -int256(tokens));
        return uint256(pair);
    }

    // -------------------------------------------------------------------------------------------
    // Looking

    function tickOf(address token) internal view returns (int24) {
        return manager.tickOf(hook.poolKey(token));
    }

    function pairBalance(address pair, address who) internal view returns (uint256) {
        return pair == MON ? who.balance : ERC20(pair).balanceOf(who);
    }

    /// @notice The most that the next `addSupport` locks: 1% of what waits, but at least 0.002% of
    /// the starting market cap.
    function nextPart(address token) internal view returns (uint256 part) {
        PhosmoHook.Pool memory pool = hook.poolOf(token);
        uint256 least = PoolMath.worthInPair(TOKEN_SUPPLY, pool.startTick) / 50_000;
        part = pool.pendingSupport / 100;
        if (part < least) part = least;
        if (part > pool.pendingSupport) part = pool.pendingSupport;
    }

    /// @notice The hook's claim on the PoolManager: every fee it still holds.
    function heldFees(address pair) internal view returns (uint256) {
        return manager.balanceOf(address(hook), uint160(pair));
    }

    function starting(address pair) internal pure returns (uint256 marketCap) {
        return pair == MON ? 461_000 ether : 4_000e6;
    }

    function ceilDiv(uint256 a, uint256 b, uint256 c) internal pure returns (uint256) {
        return FixedPointMathLib.fullMulDivUp(a, b, c);
    }
}
