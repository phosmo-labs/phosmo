// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {ERC20} from "solady/tokens/ERC20.sol";
import {FixedPointMathLib} from "solady/utils/FixedPointMathLib.sol";

import {Launchpad} from "../script/Launchpad.sol";
import {InstantLauncher} from "../src/InstantLauncher.sol";
import {PhosmoHook} from "../src/PhosmoHook.sol";
import {Dipper} from "./utils/Dipper.sol";
import {PhosmoTest} from "./utils/PhosmoTest.sol";

/// @notice Tries to take the money that waits to become support: pump the price, have the bid
/// placed under the pumped price, sell into it. Or tries to have it placed badly.
contract AttacksTest is PhosmoTest {
    /// Fees and shares of them are rounded, by less than this in all.
    int256 internal constant ROUNDING = 100;

    address internal attacker;
    address internal token;

    /// A token with a lot of sniper fee waiting, and an attacker who already holds some of it.
    /// @param ownToken The attacker launched it and gets every trading fee, so trading is free. That
    /// takes a launch without Phosmo's share, which the owner can set to 0. With it, an issuer pays
    /// 0.1% on every trade and earns less than here.
    function prepare(uint256 snipers, uint256 trading, uint256 holding, bool ownToken) internal {
        prepareQuiet(bound(snipers, 1 ether, 500_000 ether), ownToken);
        buyFor(partner, token, bound(trading, 5_000 ether, 500_000 ether));
        buyFor(attacker, token, bound(holding, 1 ether, 200_000 ether));
        vm.roll(block.number + 20_000);
        claimFees();
    }

    function prepare(uint256 snipers, uint256 trading, uint256 holding) internal {
        prepare(snipers, trading, holding, false);
    }

    /// Only snipers have bought so far, and got almost nothing for it.
    function prepareQuiet(uint256 snipers, bool ownToken) internal {
        setPlatformBps(ownToken ? 0 : Launchpad.launcherConfig(owner, treasury).platformBps);
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        attacker = trader;
        if (ownToken) {
            attacker = issuer;
            p.poolBps = 0;
            p.recipients[0].bps = 10_000;
        }
        token = launch(p);
        buyFor(partner, token, snipers);
        vm.roll(block.number + 10_000);
        claimFees();
    }

    function claimFees() internal {
        if (hook.claimable(token, attacker) != 0) hook.claim(token, attacker);
    }

    /// A stranger loses the fees. Whoever gets them back can come out even, but for a rounding.
    function assertNoGain(int256 gain, bool ownToken) internal pure {
        if (ownToken) assertLe(gain, ROUNDING);
        else assertLt(gain, 0);
    }

    /// What the attacker's tokens fetch without a pump, with just as much support.
    function honestly(uint256 blocks) internal returns (int256 received) {
        uint256 snapshot = vm.snapshotState();
        (received,) = withPump(0, blocks);
        vm.revertToState(snapshot);
    }

    /// What they fetch, less what the pump cost, if the attacker holds a pump for some blocks. They
    /// call `addSupport` as often as it works, and as late as possible: the later, the higher.
    function withPump(uint256 pump, uint256 blocks)
        internal
        returns (int256 received, uint256 placed)
    {
        claimFees(); // What others' trades brought them isn't the pump's.
        uint256 before = attacker.balance;
        if (pump != 0) buyFor(attacker, token, pump);
        uint256 end = vm.getBlockNumber() + blocks;
        vm.roll(end - blocks / hook.supportBlocks() * hook.supportBlocks());
        while (true) {
            // Nothing to add when the slow price is still at the start.
            try hook.addSupport(token) returns (uint256 amount) {
                placed += amount;
            } catch {}
            if (vm.getBlockNumber() == end) break;
            vm.roll(vm.getBlockNumber() + hook.supportBlocks());
        }
        uint256 held = ERC20(token).balanceOf(attacker);
        if (held != 0) sell(attacker, token, held);
        claimFees();
        received = int256(attacker.balance) - int256(before);
    }

    function testFuzz_aPumpWithinABlockNeverPays(
        uint256 snipers,
        uint256 trading,
        uint256 holding,
        uint256 pump,
        bool ownToken
    ) public {
        prepare(snipers, trading, holding, ownToken);
        int256 honest = honestly(0);
        (int256 received,) = withPump(bound(pump, 1 ether, 1_000_000 ether), 0);
        assertNoGain(received - honest, ownToken);
    }

    /// Held for longer, a pump can pay, because at some point it is the price. Two things limit it:
    /// only the parts placed meanwhile are at stake, and of them only as much as the slow price rose:
    /// 0.02% per block, plus 0.6% once for rounding. Anyone who sells in between ends it.
    function testFuzz_aHeldPumpGainsAtMostTheRiseOfTheSlowPrice(
        uint256 snipers,
        uint256 trading,
        uint256 holding,
        uint256 pump,
        uint256 blocks,
        bool ownToken
    ) public {
        prepare(snipers, trading, holding, ownToken);
        blocks = bound(blocks, 1, 1_500);
        int256 honest = honestly(blocks);
        (int256 received, uint256 placed) = withPump(bound(pump, 1 ether, 1_000_000 ether), blocks);
        // 0.01% per tick, compounded, and one more step of 60 ticks: the bid ends at a multiple of
        // that, so the first tick can already move it by a whole step.
        uint256 ticks = blocks * hook.slowTicksPerBlock() + 60;
        uint256 rise = FixedPointMathLib.rpow(1.0001e18, ticks, 1e18) - 1e18;
        uint256 most = FixedPointMathLib.fullMulDivUp(placed, rise, 1e18);
        assertLe(received - honest, int256(most) + ROUNDING);
    }

    /// The easiest target: snipers paid 50,000 MON and hold nothing, and nobody else trades. If all
    /// of it were placed at once, holding a pump for five minutes would earn over 2,000 MON.
    function test_aPumpOnAQuietTokenHardlyPays() public {
        prepareQuiet(50_700 ether, false);
        assertLt(bestPump(1_000), 0);
        prepareQuiet(50_700 ether, true);
        assertLt(bestPump(1_000), 250 ether);
        // The less waits, the less there is to gain.
        prepareQuiet(1_000 ether, true);
        assertLt(bestPump(1_000), 10 ether);
    }

    function bestPump(uint256 blocks) internal returns (int256 best) {
        best = type(int256).min;
        for (uint256 pump = 1_000 ether; pump < 1_500_000 ether; pump = pump * 5 / 4) {
            uint256 snapshot = vm.snapshotState();
            (int256 received,) = withPump(pump, blocks);
            vm.revertToState(snapshot);
            if (received > best) best = received;
        }
    }

    /// Sells down to the starting price without owning a token, and buys the same amount back. The
    /// slow price follows the fall, and has to: see the buyback below. It costs the fees and can put
    /// one part of the money at the bottom, but not all of it.
    function test_aDipWithoutTokensMisplacesOnePartAtMost() public {
        prepare(50_700 ether, 50_000 ether, 0);
        Dipper dipper = new Dipper{value: 100_000 ether}(manager);
        PhosmoHook.Pool memory pool = hook.poolOf(token);
        int24 tick = tickOf(token);
        assertLt(tick, pool.startTick - 1_800);
        dipper.dip(hook.poolKey(token), pool.startTick);
        assertEq(tickOf(token), tick);
        assertEq(hook.poolOf(token).slowTick, pool.startTick);
        // 0.5% each way of about 50,000 MON.
        assertLt(address(dipper).balance, 99_510 ether);

        // As soon as anything can be added again, one part goes to the lowest step.
        uint256 waiting = hook.poolOf(token).pendingSupport;
        vm.roll(vm.getBlockNumber() + 31);
        assertLe(hook.addSupport(token), waiting / 100);
        // All the rest still waits, and the slow price is back in 1,100 blocks.
        assertGe(hook.poolOf(token).pendingSupport, waiting * 99 / 100);
        vm.roll(vm.getBlockNumber() + 1_100);
        hook.addSupport(token);
        assertEq(hook.poolOf(token).slowTick, tick);
    }

    /// Somebody sells, and in the same block the attacker buys the price back up, has the bid placed
    /// and sells into it. The slow price has to know about the fall already, or the bid would reach
    /// up to the price from before it, far above what the attacker paid.
    function testFuzz_aBuybackAfterASellNeverPays(
        uint256 snipers,
        uint256 trading,
        uint256 part,
        uint256 back,
        bool ownToken
    ) public {
        prepare(snipers, trading, 1 ether, ownToken);
        sell(attacker, token, ERC20(token).balanceOf(attacker));
        // The sale is the first thing that happens in its block.
        vm.roll(block.number + 1);
        sell(partner, token, ERC20(token).balanceOf(partner) * bound(part, 1, 100) / 100);
        (int256 received,) = withPump(bound(back, 1 ether, 2_000_000 ether), 0);
        assertNoGain(received, ownToken);
    }

    /// The same with the amounts that would have paid best: 93,000 of 201,000 MON.
    function test_aBuybackAfterABigSellNeverPays() public {
        prepare(202_000 ether, 0, 0);
        buyFor(partner, token, 600_000 ether);
        vm.roll(block.number + 40_000);
        sell(attacker, token, ERC20(token).balanceOf(attacker));
        vm.roll(block.number + 1);
        sell(partner, token, ERC20(token).balanceOf(partner));
        (int256 received,) = withPump(600_000 ether, 0);
        assertLt(received, 0);
    }

    /// Held for five minutes instead. The slow price has to start again from where the price fell to.
    /// Otherwise every part would be placed up to the price from before the sale, and this would
    /// earn 5,800 MON, or 12,000 for an issuer.
    function test_aBuybackHeldForMinutesHardlyPays() public {
        for (uint256 i; i < 2; ++i) {
            prepareQuiet(202_000 ether, i == 1);
            buyFor(partner, token, 600_000 ether);
            vm.roll(block.number + 40_000);
            sell(partner, token, ERC20(token).balanceOf(partner));
            assertLt(bestPump(1_000), i == 0 ? int256(250 ether) : int256(700 ether));
        }
    }

    /// Pushing the price down first places the bid lower. It costs the attacker and gains nothing.
    function testFuzz_aDumpNeverPays(
        uint256 snipers,
        uint256 trading,
        uint256 holding,
        bool ownToken
    ) public {
        prepare(snipers, trading, holding, ownToken);
        uint256 snapshot = vm.snapshotState();
        uint256 before = attacker.balance;
        uint256 held = ERC20(token).balanceOf(attacker);
        sell(attacker, token, held);
        try hook.addSupport(token) {} catch {}
        trade(attacker, token, true, int256(held));
        claimFees();
        assertNoGain(int256(attacker.balance) - int256(before), ownToken);
        vm.revertToState(snapshot);
    }
}
