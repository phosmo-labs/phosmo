// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {ERC20} from "solady/tokens/ERC20.sol";
import {FixedPointMathLib} from "solady/utils/FixedPointMathLib.sol";
import {IHooks} from "v4-core/interfaces/IHooks.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {IUnlockCallback} from "v4-core/interfaces/callback/IUnlockCallback.sol";
import {CustomRevert} from "v4-core/libraries/CustomRevert.sol";
import {Hooks} from "v4-core/libraries/Hooks.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";
import {BalanceDelta} from "v4-core/types/BalanceDelta.sol";
import {Currency} from "v4-core/types/Currency.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";

import {Launchpad} from "../script/Launchpad.sol";
import {InstantLauncher} from "../src/InstantLauncher.sol";
import {PhosmoHook} from "../src/PhosmoHook.sol";
import {PoolMath, TICK_SPACING} from "../src/PoolMath.sol";
import {PhosmoToken, TOKEN_SUPPLY} from "../src/PhosmoToken.sol";
import {MockUsdc} from "./utils/MockUsdc.sol";
import {PhosmoTest} from "./utils/PhosmoTest.sol";

/// @notice Tries to add liquidity or donate, as any stranger could.
contract Stranger is IUnlockCallback {
    IPoolManager internal immutable manager;

    constructor(IPoolManager manager_) {
        manager = manager_;
    }

    function add(PoolKey memory key, int24 lower, int24 upper) external {
        manager.unlock(abi.encode(true, key, lower, upper));
    }

    function donate(PoolKey memory key) external {
        manager.unlock(abi.encode(false, key, int24(0), int24(0)));
    }

    function unlockCallback(bytes calldata data) external returns (bytes memory) {
        (bool adds, PoolKey memory key, int24 lower, int24 upper) =
            abi.decode(data, (bool, PoolKey, int24, int24));
        if (adds) {
            manager.modifyLiquidity(
                key, IPoolManager.ModifyLiquidityParams(lower, upper, 1e18, 0), ""
            );
        } else {
            manager.donate(key, 1, 0, "");
        }
        return "";
    }
}

contract PhosmoHookTest is PhosmoTest {
    using PoolMath for IPoolManager;

    // -------------------------------------------------------------------------------------------
    // What a trade costs, for each of the four ways to trade, in both pair tokens

    struct Seen {
        uint256 held;
        uint256 pending;
        uint256 recipients;
        uint256 phosmo;
    }

    function see(address token) internal view returns (Seen memory s) {
        PhosmoHook.Pool memory pool = hook.poolOf(token);
        s = Seen(
            heldFees(pool.pair),
            pool.pendingSupport,
            pool.recipientFees,
            hook.claimable(token, address(launcher))
        );
    }

    /// Checks that one trade was charged `rate` of `gross`, and that the fee went to the right
    /// places.
    function checkFee(address token, Seen memory before, uint256 gross, uint256 rate)
        internal
        view
    {
        Seen memory now_ = see(token);
        uint256 fee = now_.held - before.held;
        // `gross` counts the fee, so on a fixed net amount the fee can be a unit above.
        assertApproxEqAbs(fee, ceilDiv(gross, rate, MILLION), 1, "fee");
        uint256 trading = FixedPointMathLib.min(ceilDiv(gross, 5_000, MILLION), fee);
        // Phosmo has a fifth of it, and the pool half of the rest and the whole sniper fee.
        uint256 toPool = trading * 2 / 5 + (fee - trading);
        assertEq(now_.pending - before.pending, toPool, "pool's part");
        assertEq(now_.recipients - before.recipients, fee - toPool, "recipients' part");
        assertApproxEqAbs(now_.phosmo - before.phosmo, trading / 5, 2, "Phosmo's part");
    }

    function testFuzz_buyWithAFixedAmountIn(uint256 spend, uint8 age, bool inUsdc) public {
        address pair = inUsdc ? usdc : MON;
        address token = launch(basicParams(pair));
        vm.roll(block.number + age);
        spend = bound(spend, 1_000, starting(pair) * 10);
        Seen memory before = see(token);
        uint256 rate = hook.buyFee(token, address(router));

        (int256 paid, int256 got) = trade(trader, token, true, -int256(spend));

        assertEq(uint256(-paid), spend, "pays exactly what was fixed");
        assertGe(got, 0);
        checkFee(token, before, spend, rate);
    }

    function testFuzz_buyWithAFixedAmountOut(uint256 tokens, uint8 age, bool inUsdc) public {
        address pair = inUsdc ? usdc : MON;
        address token = launch(basicParams(pair));
        vm.roll(block.number + age);
        tokens = bound(tokens, 1e18, 400_000_000e18);
        Seen memory before = see(token);
        uint256 rate = hook.buyFee(token, address(router));

        (int256 paid, int256 got) = trade(trader, token, true, int256(tokens));

        assertEq(uint256(got), tokens, "gets exactly what was fixed");
        checkFee(token, before, uint256(-paid), rate);
    }

    function testFuzz_sellWithAFixedAmountIn(uint256 part, uint8 age, bool inUsdc) public {
        address pair = inUsdc ? usdc : MON;
        address token = launchAndWait(pair);
        uint256 bought = buyFor(trader, token, starting(pair) / 4);
        vm.roll(block.number + age);
        uint256 tokens = bound(part, 1e18, bought);
        Seen memory before = see(token);

        (int256 got, int256 paid) = trade(trader, token, false, -int256(tokens));

        assertEq(uint256(-paid), tokens, "pays exactly what was fixed");
        uint256 fee = see(token).held - before.held;
        checkFee(token, before, uint256(got) + fee, 5_000);
    }

    function testFuzz_sellWithAFixedAmountOut(uint256 want, bool inUsdc) public {
        address pair = inUsdc ? usdc : MON;
        address token = launchAndWait(pair);
        buyFor(trader, token, starting(pair) / 4);
        want = bound(want, 1_000, starting(pair) / 5);
        Seen memory before = see(token);

        (int256 got,) = trade(trader, token, false, int256(want));

        assertEq(uint256(got), want, "gets exactly what was fixed");
        uint256 fee = see(token).held - before.held;
        checkFee(token, before, want + fee, 5_000);
    }

    /// Fixing the amount in or the amount out must not make a difference worth having.
    function testFuzz_bothWaysToBuyCostTheSame(uint256 spend, uint8 age) public {
        address token = launch(basicParams(MON));
        vm.roll(block.number + age);
        spend = bound(spend, 1 ether, 1_000_000 ether);
        uint256 snapshot = vm.snapshotState();
        uint256 bought = buyFor(trader, token, spend);
        vm.revertToState(snapshot);
        (int256 paid,) = trade(trader, token, true, int256(bought));
        assertApproxEqRel(uint256(-paid), spend, 1e6);
    }

    function testFuzz_splittingABuySavesNothing(uint256 spend, uint8 age) public {
        address token = launch(basicParams(MON));
        vm.roll(block.number + age);
        spend = bound(spend, 1 ether, 1_000_000 ether);
        uint256 snapshot = vm.snapshotState();
        uint256 whole = buyFor(trader, token, spend);
        vm.revertToState(snapshot);
        uint256 parts;
        for (uint256 i; i < 5; ++i) {
            parts += buyFor(trader, token, spend / 5);
        }
        assertLe(parts, whole + 1e6);
    }

    // -------------------------------------------------------------------------------------------
    // The sniper fee

    function test_sniperFeeFallsEvenlyOver50Blocks() public {
        vm.roll(7); // A young chain, to see that only the difference counts.
        address token = launch(basicParams(MON));
        uint256 start = block.number;
        assertEq(hook.buyFee(token, trader), 990_000);
        uint256 last = 990_000;
        for (uint256 i = 1; i <= 50; ++i) {
            vm.roll(start + i);
            uint256 fee = hook.buyFee(token, trader);
            assertEq(last - fee, 19_700, "985,000 in 50 equal steps");
            last = fee;
        }
        assertEq(last, 5_000);
        vm.roll(start + 51);
        assertEq(hook.buyFee(token, trader), 5_000);
        vm.roll(start + 1_000_000);
        assertEq(hook.buyFee(token, trader), 5_000);
    }

    /// The founders buy through the launcher. Nobody else gets out of the sniper fee.
    function test_onlyTheLauncherSkipsTheSniperFee() public {
        address token = launch(basicParams(MON));
        uint160 exact = uint160(address(launcher));
        assertEq(hook.buyFee(token, address(launcher)), 5_000);
        assertEq(hook.buyFee(token, address(exact - 1)), 990_000);
        assertEq(hook.buyFee(token, address(exact + 1)), 990_000);
    }

    function test_sniperFeeGoesToThePool() public {
        address token = launch(basicParams(MON));
        buyFor(trader, token, 1_000 ether);
        // The trading fee is split: 0.1% for Phosmo, 0.2% for the issuer and 0.2% for the pool. The
        // other 98.5% belongs to the pool.
        PhosmoHook.Pool memory pool = hook.poolOf(token);
        assertEq(pool.recipientFees, 3 ether);
        assertEq(pool.pendingSupport, 987 ether);
        assertEq(hook.claimable(token, issuer), 2 ether);
        assertEq(hook.claimable(token, address(launcher)), 1 ether);
    }

    function test_sellsNeverPayTheSniperFee() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.founders[0].amount = 1_000_000e18;
        address token = launch(p);
        Seen memory before = see(token);
        uint256 got = sell(issuer, token, 500_000e18);
        checkFee(token, before, got + see(token).held - before.held, 5_000);
    }

    // -------------------------------------------------------------------------------------------
    // Paying out

    function test_recipientsGetTheirShares() public {
        address token = launch(fullParams(usdc));
        vm.roll(block.number + 50);
        buyFor(trader, token, 2_000e6);
        uint256 all = hook.poolOf(token).recipientFees;

        uint16[4] memory bps = [2_000, 1_201, 799, 2_000];
        uint256 sum;
        for (uint256 i; i < 4; ++i) {
            address who = [issuer, partner, team, address(launcher)][i];
            assertEq(hook.feeShareOf(token, who), bps[i]);
            uint256 before = pairBalance(usdc, who);
            vm.prank(trader);
            uint256 amount = hook.claim(token, who);
            assertEq(amount, all * bps[i] / 6_000);
            assertEq(pairBalance(usdc, who) - before, amount);
            assertEq(hook.claimable(token, who), 0);
            sum += amount;
        }
        assertLe(all - sum, 3);

        vm.expectRevert(PhosmoHook.NothingToClaim.selector);
        hook.claim(token, issuer);
        vm.expectRevert(PhosmoHook.NothingToClaim.selector);
        hook.claim(token, trader);
    }

    /// Claiming often or once comes to the same.
    function testFuzz_claimingInBetweenChangesNothing(uint256[6] memory spends) public {
        address token = launch(fullParams(MON));
        vm.roll(block.number + 50);
        uint256 before = team.balance;
        for (uint256 i; i < spends.length; ++i) {
            buyFor(trader, token, bound(spends[i], 1 ether, 10_000 ether));
            if (hook.claimable(token, team) != 0) hook.claim(token, team);
        }
        assertEq(team.balance - before, uint256(hook.poolOf(token).recipientFees) * 799 / 6_000);
    }

    function test_aRecipientThatRefusesMoneyBlocksOnlyItself() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        // The PoolManager takes no plain MON.
        p.recipients = new PhosmoHook.FeeShare[](2);
        p.recipients[0] = PhosmoHook.FeeShare(address(manager), 2_000);
        p.recipients[1] = PhosmoHook.FeeShare(team, 2_000);
        address token = launch(p);
        vm.roll(block.number + 50);
        sell(trader, token, buyFor(trader, token, 1_000 ether));

        vm.expectRevert();
        hook.claim(token, address(manager));
        assertGt(hook.claim(token, team), 0);
    }

    /// Of what Phosmo leaves, that is: its share is the same either way.
    function test_thePoolCanTakeAllOrNothing() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.poolBps = 8_000;
        p.recipients = new PhosmoHook.FeeShare[](0);
        address all = launch(p);

        p = basicParams(MON);
        p.name = "Second";
        p.poolBps = 0;
        p.recipients[0].bps = 8_000;
        address nothing = launch(p);
        vm.roll(block.number + 50);

        buyFor(trader, all, 1_000 ether);
        assertEq(hook.poolOf(all).recipientFees, 1 ether);
        assertEq(hook.poolOf(all).pendingSupport, 4 ether);
        assertEq(hook.claimable(all, issuer), 0);
        assertEq(hook.claim(all, address(launcher)), 1 ether);

        buyFor(trader, nothing, 1_000 ether);
        assertEq(hook.poolOf(nothing).recipientFees, 5 ether);
        assertEq(hook.poolOf(nothing).pendingSupport, 0);
        assertEq(hook.claim(nothing, issuer), 4 ether);
        assertEq(hook.claim(nothing, address(launcher)), 1 ether);

        // The price has risen, but no fees wait to become support.
        vm.roll(vm.getBlockNumber() + 5_000);
        buyFor(trader, nothing, 50_000 ether);
        vm.roll(vm.getBlockNumber() + 5_000);
        vm.expectRevert(PhosmoHook.NothingToAdd.selector);
        hook.addSupport(nothing);
    }

    /// Without a share for Phosmo, the pool can have the whole fee, and nobody is left to claim.
    function test_thePoolCanTakeTheWholeFee() public {
        setPlatformBps(0);
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.poolBps = 10_000;
        p.recipients = new PhosmoHook.FeeShare[](0);
        address token = launch(p);
        vm.roll(block.number + 50);

        buyFor(trader, token, 1_000 ether);
        assertEq(hook.poolOf(token).recipientFees, 0);
        assertEq(hook.poolOf(token).pendingSupport, 5 ether);
        assertEq(hook.claimable(token, issuer), 0);
        assertEq(hook.claimable(token, address(launcher)), 0);
    }

    /// The smallest sale is worth less than the smallest amount of MON. It goes through, for nothing.
    function test_sellsDustWithoutAFee() public {
        address token = launchAndWait(MON);
        buyFor(trader, token, 1 ether);
        uint256 held = heldFees(MON);
        assertEq(sell(trader, token, 1), 0);
        assertEq(heldFees(MON), held);
    }

    // -------------------------------------------------------------------------------------------
    // The pool's part becomes liquidity

    function test_supportIsLockedBelowThePrice() public {
        for (uint256 i; i < 2; ++i) {
            address pair = [MON, usdc][i];
            address token = launch(basicParams(pair));
            buyFor(trader, token, starting(pair) / 10); // Mostly sniper fee.
            vm.roll(block.number + 50);
            buyFor(trader, token, starting(pair) / 2);
            vm.roll(block.number + 5_000);

            PhosmoHook.Pool memory pool = hook.poolOf(token);
            int24 tick = tickOf(token);
            int24 lower = PoolMath.roundDown(tick) + TICK_SPACING;
            uint256 pending = pool.pendingSupport;
            uint256 part = pending / 100;
            uint256 held = heldFees(pair);

            vm.expectEmit(true, false, false, false, address(hook));
            emit PhosmoHook.SupportAdded(token, 0, 0, 0, 0);
            uint256 amount = hook.addSupport(token);

            // One hundredth of it but for a rounding, and it doesn't move the price.
            assertApproxEqAbs(amount, part, 1e6);
            assertLe(amount, part);
            assertEq(tickOf(token), tick);
            assertEq(heldFees(pair), held - amount);
            assertEq(hook.poolOf(token).pendingSupport, pending - amount);
            assertGt(positionLiquidity(token, lower, pool.startTick), 0);
        }
    }

    function test_supportMakesSellingBetter() public {
        address token = launch(basicParams(MON));
        buyFor(trader, token, 50_000 ether);
        vm.roll(block.number + 50);
        uint256 bought = buyFor(trader, token, 100_000 ether);
        vm.roll(block.number + 5_000);

        uint256 snapshot = vm.snapshotState();
        uint256 without = sell(trader, token, bought);
        vm.revertToState(snapshot);
        hook.addSupport(token);
        assertGt(sell(trader, token, bought), without);
    }

    /// A hundredth at a time, but at least 0.002% of the starting market cap, until nothing waits.
    function test_supportComesInParts() public {
        for (uint256 i; i < 2; ++i) {
            address pair = [MON, usdc][i];
            address token = launch(basicParams(pair));
            buyFor(trader, token, starting(pair) / 300);
            vm.roll(vm.getBlockNumber() + 50);
            buyFor(trader, token, starting(pair) / 2);
            vm.roll(vm.getBlockNumber() + 5_000);

            uint256 least = starting(pair) / 50_000;
            uint256 waiting = hook.poolOf(token).pendingSupport;
            assertGt(waiting, 200 * least);
            uint256 parts;
            for (; waiting > 1e6; ++parts) {
                uint256 amount = hook.addSupport(token);
                uint256 part = waiting / 100;
                if (part >= least * 101 / 100) {
                    assertApproxEqAbs(amount, part, 1e6);
                } else if (waiting >= least * 101 / 100) {
                    // The start is up to 0.6% above the wanted market cap.
                    assertApproxEqRel(amount, least, 0.01e18);
                } else {
                    assertApproxEqAbs(amount, waiting, 1e6);
                }
                waiting = hook.poolOf(token).pendingSupport;
                vm.roll(vm.getBlockNumber() + hook.supportBlocks());
            }
            // A hundredth at a time alone would take more than 1,000 to get this far.
            assertGt(parts, 100);
            assertLt(parts, 250);
        }
    }

    function test_supportWaitsBetweenParts() public {
        vm.roll(7); // A young chain, to see that only the difference counts.
        address token = launch(basicParams(MON));
        buyFor(trader, token, 1_000_000 ether);
        // Until a while after the launch, and then after each part.
        for (uint256 i; i < 3; ++i) {
            vm.expectRevert(PhosmoHook.TooSoon.selector);
            hook.addSupport(token);
            vm.roll(vm.getBlockNumber() + hook.supportBlocks() - 1);
            vm.expectRevert(PhosmoHook.TooSoon.selector);
            hook.addSupport(token);
            vm.roll(vm.getBlockNumber() + 1);
            assertGt(hook.addSupport(token), 0);
            assertEq(hook.poolOf(token).supportBlock, vm.getBlockNumber());
        }
        // Each token has its own turn.
        address other = launch(basicParams(MON));
        buyFor(trader, other, 1_000_000 ether);
        vm.roll(vm.getBlockNumber() + hook.supportBlocks());
        hook.addSupport(token);
        hook.addSupport(other);
    }

    function test_supportWaitsUntilThePriceHasRisen() public {
        address token = launch(basicParams(MON));
        vm.roll(vm.getBlockNumber() + hook.supportBlocks());
        vm.expectRevert(PhosmoHook.NothingToAdd.selector);
        hook.addSupport(token);

        // The slow price has risen, but by no more than a step of 60 ticks yet.
        buyFor(trader, token, 1_000_000 ether);
        vm.roll(vm.getBlockNumber() + 30);
        vm.expectRevert(PhosmoHook.NothingToAdd.selector);
        hook.addSupport(token);
        vm.roll(vm.getBlockNumber() + 1);
        assertGt(hook.addSupport(token), 0);

        vm.expectRevert(PhosmoHook.NoPool.selector);
        hook.addSupport(trader);
    }

    /// A pump counts for nothing in its own block, the launch block too.
    function test_aPumpMovesNoSupportInItsOwnBlock() public {
        address token = launch(basicParams(MON));
        int24 start = tickOf(token);
        buyFor(trader, token, 20_000_000 ether);
        assertLt(tickOf(token), start - 1_000);
        buyFor(trader, token, 1 ether);
        assertEq(hook.poolOf(token).slowTick, start);

        token = launch(basicParams(MON));
        buyFor(trader, token, 1 ether);
        vm.roll(vm.getBlockNumber() + 5_000);
        buyFor(trader, token, 1_000_000 ether);
        assertLt(tickOf(token), start - 1_000);
        vm.expectRevert(PhosmoHook.NothingToAdd.selector);
        hook.addSupport(token);
    }

    /// When the price falls after the slow price has moved in that block, the pool's own price
    /// decides where the bid starts.
    function test_supportFollowsADumpInTheSameBlock() public {
        address token = launchAndWait(MON);
        uint256 bought = buyFor(trader, token, 100_000 ether);
        vm.roll(vm.getBlockNumber() + 5_000);
        buyFor(trader, token, 1 ether);
        sell(trader, token, bought / 2);

        PhosmoHook.Pool memory pool = hook.poolOf(token);
        int24 tick = tickOf(token);
        assertGt(tick, pool.slowTick + 600);
        assertGt(hook.addSupport(token), 0);
        assertEq(tickOf(token), tick);
        int24 lower = PoolMath.roundDown(tick) + TICK_SPACING;
        assertGt(positionLiquidity(token, lower, pool.startTick), 0);
    }

    function positionLiquidity(address token, int24 lower, int24 upper)
        internal
        view
        returns (uint128)
    {
        bytes32 id = keccak256(abi.encode(hook.poolKey(token)));
        bytes32 state = keccak256(abi.encode(id, uint256(6)));
        bytes32 position = keccak256(abi.encodePacked(address(hook), lower, upper, bytes32(0)));
        // `positions` is the seventh field of a pool's state.
        bytes32 slot = keccak256(abi.encode(position, uint256(state) + 6));
        return uint128(uint256(manager.extsload(slot)));
    }

    // -------------------------------------------------------------------------------------------
    // The slow price

    function test_slowPriceRisesSlowlyAndFallsAtOnce() public {
        vm.roll(7); // A young chain, to see that only the difference counts.
        address token = launchAndWait(MON);
        int24 start = hook.poolOf(token).startTick;
        uint256 bought = buyFor(trader, token, 200_000 ether);
        int24 high = tickOf(token);
        assertLt(high, start - 5_000);

        // The trade itself doesn't count yet: the slow price follows the price before a trade.
        assertEq(hook.poolOf(token).slowTick, start);

        vm.roll(block.number + 150);
        int24 risen = start - 150 * int24(hook.slowTicksPerBlock());
        buyFor(trader, token, 1 ether);
        assertEq(hook.poolOf(token).slowTick, risen);
        // Once per block.
        buyFor(trader, token, 1 ether);
        assertEq(hook.poolOf(token).slowTick, risen);

        // A fall counts from the next trade on, in the same block too.
        sell(trader, token, bought * 99 / 100);
        int24 low = tickOf(token);
        assertGt(low, risen);
        buyFor(trader, token, 100_000 ether);
        assertEq(hook.poolOf(token).slowTick, low);
        // And the price that came back counts only block by block.
        buyFor(trader, token, 1 ether);
        assertEq(hook.poolOf(token).slowTick, low);
        vm.roll(block.number + 1);
        buyFor(trader, token, 1 ether);
        assertEq(hook.poolOf(token).slowTick, low - int24(hook.slowTicksPerBlock()));
    }

    // -------------------------------------------------------------------------------------------
    // Refused

    function test_refusesPartialFills() public {
        address token = launchAndWait(MON);
        PoolKey memory key = hook.poolKey(token);
        uint256 bought = buyFor(trader, token, 1_000 ether);

        // A buy that stops at a price limit before it has spent its amount.
        uint160 near = TickMath.getSqrtPriceAtTick(tickOf(token) - 60);
        vm.prank(trader);
        expectHookRevert(IHooks.afterSwap.selector, PhosmoHook.PartialFill.selector);
        router.trade{value: 100_000 ether}(key, true, -100_000 ether, near);

        // A sell that wants more than the pool holds.
        vm.prank(trader);
        vm.expectRevert();
        router.trade(key, false, 2_000 ether);

        // With the token's amount fixed, a limit is fine: the fee follows what traded.
        vm.prank(trader);
        BalanceDelta delta = router.trade{value: 100_000 ether}(key, true, 1e27, near);
        assertLt(delta.amount1(), 1e27);
        sell(trader, token, bought);
    }

    /// Without this, one free call would push the price of an empty pool to its limit.
    function test_refusesSellsIntoAnEmptyPool() public {
        address token = launch(basicParams(MON));
        PoolKey memory key = hook.poolKey(token);
        vm.prank(trader);
        expectHookRevert(IHooks.afterSwap.selector, PhosmoHook.NoLiquidity.selector);
        router.trade(key, false, -1);
    }

    /// We read it from the PoolManager's storage ourselves. Several pools, because the place
    /// depends on the pool's id.
    function test_readsTheRightLiquidity() public {
        int24 lowest = TickMath.minUsableTick(TICK_SPACING);
        for (uint256 i; i < 8; ++i) {
            address token = launchAndWait([MON, usdc][i % 2]);
            PoolKey memory key = hook.poolKey(token);
            assertEq(manager.liquidityOf(key), 0);
            buyFor(trader, token, 1e6);
            int24 start = hook.poolOf(token).startTick;
            assertEq(
                manager.liquidityOf(key), PoolMath.liquidityForToken(lowest, start, TOKEN_SUPPLY)
            );
        }
    }

    /// The last holder can always get out.
    function testFuzz_everyoneCanSellEverything(uint256[5] memory spends, bool support) public {
        address token = launch(basicParams(MON));
        uint256[5] memory bought;
        for (uint256 i; i < 5; ++i) {
            bought[i] = buyFor(trader, token, bound(spends[i], 1e15, 1_000_000 ether));
            vm.roll(block.number + 40);
        }
        vm.roll(block.number + 1_000);
        for (uint256 i; support && i < 5; ++i) {
            try hook.addSupport(token) {} catch {}
            vm.roll(block.number + 100);
        }
        for (uint256 i; i < 5; ++i) {
            if (bought[i] != 0) sell(trader, token, bought[i]);
        }
        assertEq(ERC20(token).balanceOf(trader), 0);
    }

    function expectHookRevert(bytes4 callback, bytes4 why) internal {
        vm.expectRevert(
            abi.encodeWithSelector(
                CustomRevert.WrappedError.selector,
                address(hook),
                callback,
                abi.encodeWithSelector(why),
                abi.encodeWithSelector(Hooks.HookCallFailed.selector)
            )
        );
    }

    function test_nobodyElseAddsLiquidityOrDonates() public {
        address token = launchAndWait(MON);
        PoolKey memory key = hook.poolKey(token);
        Stranger stranger = new Stranger(manager);
        int24 start = hook.poolOf(token).startTick;

        expectHookRevert(IHooks.beforeAddLiquidity.selector, PhosmoHook.NotAllowed.selector);
        stranger.add(key, start, start + 600);
        expectHookRevert(IHooks.beforeDonate.selector, PhosmoHook.NotAllowed.selector);
        stranger.donate(key);
    }

    function test_nobodyElseOpensAPool() public {
        PoolKey memory key = PoolKey({
            currency0: Currency.wrap(MON),
            currency1: Currency.wrap(usdc),
            fee: 0,
            tickSpacing: TICK_SPACING,
            hooks: IHooks(address(hook))
        });
        expectHookRevert(IHooks.beforeInitialize.selector, PhosmoHook.NotAllowed.selector);
        manager.initialize(key, 1 << 96);

        // The owner can't, and neither can the addresses next to the launcher's.
        PhosmoHook.OpenParams memory p;
        uint160 exact = uint160(address(launcher));
        for (uint256 i; i < 3; ++i) {
            vm.prank([owner, address(exact - 1), address(exact + 1)][i]);
            vm.expectRevert(PhosmoHook.NotLauncher.selector);
            hook.open(p);
        }
    }

    /// Not even the launcher can open a token's pool again, or one that is the wrong way round.
    function test_opensEachPoolOnce() public {
        PhosmoHook.OpenParams memory p;
        p.token = launch(basicParams(MON));
        vm.startPrank(address(launcher));
        vm.expectRevert(PhosmoHook.PoolExists.selector);
        hook.open(p);
        p.pair = p.token;
        vm.expectRevert(PhosmoHook.InvalidPair.selector);
        hook.open(p);
        p.pair = address(uint160(p.token) + 1);
        vm.expectRevert(PhosmoHook.InvalidPair.selector);
        hook.open(p);
        vm.stopPrank();
    }

    function test_onlyThePoolManagerCallsTheHook() public {
        PoolKey memory key = hook.poolKey(launchAndWait(MON));
        IPoolManager.SwapParams memory params;
        // The addresses next to it, so that only the exact one passes.
        for (uint160 i; i < 2; ++i) {
            vm.startPrank(address(uint160(address(manager)) - 1 + 2 * i));
            vm.expectRevert(PhosmoHook.NotPoolManager.selector);
            hook.beforeSwap(trader, key, params, "");
            vm.expectRevert(PhosmoHook.NotPoolManager.selector);
            hook.afterSwap(trader, key, params, BalanceDelta.wrap(0), "");
            vm.expectRevert(PhosmoHook.NotPoolManager.selector);
            hook.unlockCallback("");
            vm.stopPrank();
        }
    }

    function test_refusesAConfigThatMakesNoSense() public {
        PhosmoHook.Config[7] memory bad;
        for (uint256 i; i < 7; ++i) {
            bad[i] = Launchpad.hookConfig();
        }
        bad[0].firstBuyFee = 990_001;
        bad[1].firstBuyFee = bad[1].tradingFee - 1;
        bad[2].sniperBlocks = 0;
        bad[3].slowTicksPerBlock = 0;
        bad[4].supportBlocks = 0;
        bad[5].supportPart = 0;
        bad[6].supportPart = 1_000_001;
        for (uint256 i; i < 7; ++i) {
            vm.expectRevert(PhosmoHook.InvalidConfig.selector);
            new PhosmoHook(manager, bad[i]);
        }
        // And an address that doesn't ask v4 for the right callbacks.
        vm.expectRevert();
        new PhosmoHook(manager, Launchpad.hookConfig());
    }

    function test_theAddressAsksForExactlyWhatIsUsed() public view {
        assertEq(uint160(address(hook)) & Hooks.ALL_HOOK_MASK, Launchpad.HOOK_FLAGS);
    }

    // -------------------------------------------------------------------------------------------
    // The seam for the auction launch: a pool that opens with money on both sides. This contract
    // stands in for the auction's launcher and deploys its own hook, as that one will.

    receive() external payable {}

    function openTwoSided(address pair) internal returns (address token, int24 tick) {
        bytes32 salt = Launchpad.mineHookSalt(address(this), manager, Launchpad.hookConfig());
        if (address(hook) == address(launcher.hook())) {
            hook = new PhosmoHook{salt: salt}(manager, Launchpad.hookConfig());
        }
        do {
            token = address(new PhosmoToken("Auctioned", "AUC"));
        } while (token <= pair);
        ERC20(token).approve(address(hook), type(uint256).max);
        ERC20(usdc).approve(address(hook), type(uint256).max);
        vm.deal(address(this), 1_000_000 ether);
        MockUsdc(usdc).mint(address(this), 1e12);

        // Not on a multiple of the spacing: an auction ends at any price.
        (, tick) = launcher.pairs(pair);
        tick -= 7;
        int24 lowest = TickMath.minUsableTick(TICK_SPACING);
        uint128 liquidity =
            PoolMath.liquidityForToken(lowest, PoolMath.roundDown(tick), 100_000_000e18);
        // In two parts, to see that both are paid for.
        PhosmoHook.Position[] memory positions = new PhosmoHook.Position[](2);
        for (uint256 i; i < 2; ++i) {
            positions[i] = PhosmoHook.Position({
                tickLower: lowest,
                tickUpper: TickMath.maxUsableTick(TICK_SPACING),
                liquidity: i == 0 ? liquidity / 3 : liquidity - liquidity / 3
            });
        }
        PhosmoHook.FeeShare[] memory recipients = new PhosmoHook.FeeShare[](1);
        recipients[0] = PhosmoHook.FeeShare(team, 5_000);
        hook.open{value: 900_000 ether}(
            PhosmoHook.OpenParams({
                token: token,
                pair: pair,
                sqrtPriceX96: TickMath.getSqrtPriceAtTick(tick),
                positions: positions,
                poolBps: 5_000,
                recipients: recipients
            })
        );
        vm.prank(trader);
        ERC20(token).approve(address(router), type(uint256).max);
    }

    function test_opensWithMoneyOnBothSides() public {
        for (uint256 i; i < 2; ++i) {
            address pair = [MON, usdc][i];
            openTwoSided(pair);

            // 10% of the supply at the launch price is worth about 10% of the market cap. The MON
            // that wasn't needed came back.
            uint256 spentMon = 1_000_000 ether - address(this).balance;
            uint256 spentUsdc = ERC20(usdc).balanceOf(address(manager));
            assertApproxEqRel(pair == MON ? spentMon : spentUsdc, starting(pair) / 10, 0.02e18);
            assertEq(pair == MON ? spentUsdc : spentMon, 0);
            assertEq(address(hook).balance, 0);
        }
    }

    /// MON forced onto the hook must not reach a launcher, or stop it.
    function test_ignoresMonForcedOnTheHook() public {
        openTwoSided(MON);
        vm.deal(address(hook), 5 ether);
        openTwoSided(usdc);
        assertEq(address(hook).balance, 5 ether);
    }

    /// Below the launch price, the slow price stops at the launch price, so that support is
    /// possible again as soon as the price has recovered.
    function test_tradesBelowTheLaunchPriceAndRecovers() public {
        (address token, int24 tick) = openTwoSided(MON);
        ERC20(token).transfer(trader, 300_000_000e18);
        vm.roll(block.number + 100);
        sell(trader, token, 300_000_000e18);
        assertGt(tickOf(token), tick + 10_000);

        vm.roll(block.number + 1);
        buyFor(trader, token, 1 ether);
        assertEq(hook.poolOf(token).slowTick, tick);
        vm.expectRevert(PhosmoHook.NothingToAdd.selector);
        hook.addSupport(token);

        buyFor(trader, token, 100_000 ether);
        assertLt(tickOf(token), tick - 200);
        vm.roll(block.number + 100);
        assertGt(hook.addSupport(token), 0);
    }

    /// A token worth more than a whole pair token has a tick below zero.
    function test_supportsATokenWorthMoreThanItsPair() public {
        vm.prank(owner);
        launcher.setPair(MON, 900_000_000 ether);
        address token = launchAndWait(MON);
        buyFor(trader, token, 5_000_000_000 ether);
        assertLt(tickOf(token), 0);
        vm.roll(block.number + 30_000);
        // At this price one unit of liquidity costs several units of MON, so a few stay behind.
        uint256 pending = hook.poolOf(token).pendingSupport;
        uint256 part = nextPart(token);
        uint256 amount = hook.addSupport(token);
        assertApproxEqAbs(amount, part, 1_000);
        assertLt(amount, part);
        assertEq(hook.poolOf(token).pendingSupport, pending - amount);
    }

    function testFuzz_roundsTicksDown(int24 tick) public pure {
        tick = int24(bound(tick, TickMath.MIN_TICK + 60, TickMath.MAX_TICK));
        int24 rounded = PoolMath.roundDown(tick);
        assertEq(rounded % TICK_SPACING, 0);
        assertLe(rounded, tick);
        assertGt(rounded + TICK_SPACING, tick);
    }
}
