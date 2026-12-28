// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {ERC20} from "solady/tokens/ERC20.sol";
import {FixedPointMathLib} from "solady/utils/FixedPointMathLib.sol";

import {PhosmoTest} from "./utils/PhosmoTest.sol";

/// @notice Tries to take the money that waits to become support: pump the price, have the bid
/// placed under the pumped price, sell into it.
contract AttacksTest is PhosmoTest {
    address internal attacker;
    address internal token;

    /// A token with a lot of sniper fee waiting, and an attacker who already holds some of it.
    function prepare(uint256 snipers, uint256 trading, uint256 holding) internal {
        attacker = trader;
        token = launch(basicParams(MON));
        buyFor(partner, token, bound(snipers, 1 ether, 500_000 ether));
        vm.roll(block.number + 50);
        buyFor(partner, token, bound(trading, 5_000 ether, 500_000 ether));
        buyFor(attacker, token, bound(holding, 1 ether, 200_000 ether));
        vm.roll(block.number + 20_000);
    }

    /// What the attacker's tokens fetch if the bid is placed at the honest price.
    function honestly() internal returns (uint256 received) {
        uint256 snapshot = vm.snapshotState();
        hook.addSupport(token);
        received = sell(attacker, token, ERC20(token).balanceOf(attacker));
        vm.revertToState(snapshot);
    }

    /// What they fetch, less what the pump cost, if the attacker holds a pump for some blocks.
    function withPump(uint256 pump, uint256 blocks) internal returns (int256) {
        uint256 before = attacker.balance;
        buyFor(attacker, token, pump);
        vm.roll(block.number + blocks);
        // Nothing to add when the slow price is still at the start.
        try hook.addSupport(token) {} catch {}
        sell(attacker, token, ERC20(token).balanceOf(attacker));
        return int256(attacker.balance) - int256(before);
    }

    function testFuzz_aPumpWithinABlockNeverPays(
        uint256 snipers,
        uint256 trading,
        uint256 holding,
        uint256 pump
    ) public {
        prepare(snipers, trading, holding);
        uint256 honest = honestly();
        assertLt(withPump(bound(pump, 1 ether, 1_000_000 ether), 0), int256(honest));
    }

    /// Held for longer, a pump can pay, because at some point it is the price. The slow price
    /// limits it: each block of holding puts at most that block's rise, 0.02% of the waiting money,
    /// at stake, plus 0.6% once for rounding. Anyone who sells or calls `addSupport` in between
    /// ends it.
    function testFuzz_aHeldPumpGainsAtMostTheRiseOfTheSlowPrice(
        uint256 snipers,
        uint256 trading,
        uint256 holding,
        uint256 pump,
        uint256 blocks
    ) public {
        prepare(snipers, trading, holding);
        blocks = bound(blocks, 1, 5_000);
        uint256 waiting = hook.poolOf(token).pendingSupport;
        uint256 honest = honestly();
        int256 gain = withPump(bound(pump, 1 ether, 1_000_000 ether), blocks) - int256(honest);
        // 0.01% per tick, compounded, and one more step of 60 ticks: the bid ends at a multiple of
        // that, so the first tick can already move it by a whole step.
        uint256 ticks = blocks * hook.slowTicksPerBlock() + 60;
        uint256 rise = FixedPointMathLib.rpow(1.0001e18, ticks, 1e18) - 1e18;
        assertLe(gain, int256(FixedPointMathLib.fullMulDivUp(waiting, rise, 1e18)));
    }

    /// Somebody sells, and in the same block the attacker buys the price back up, has the bid placed
    /// and sells into it. The slow price has to know about the fall already, or the bid would reach
    /// up to the price from before it, far above what the attacker paid.
    function testFuzz_aBuybackAfterASellNeverPays(
        uint256 snipers,
        uint256 trading,
        uint256 part,
        uint256 back
    ) public {
        prepare(snipers, trading, 1 ether);
        sell(attacker, token, ERC20(token).balanceOf(attacker));
        // The sale is the first thing that happens in its block.
        vm.roll(block.number + 1);
        sell(partner, token, ERC20(token).balanceOf(partner) * bound(part, 1, 100) / 100);
        assertLe(withPump(bound(back, 1 ether, 2_000_000 ether), 0), 0);
    }

    /// The same with the amounts that would have paid best: 93,000 of 201,000 MON.
    function test_aBuybackAfterABigSellNeverPays() public {
        prepare(202_000 ether, 0, 0);
        buyFor(partner, token, 600_000 ether);
        vm.roll(block.number + 40_000);
        sell(attacker, token, ERC20(token).balanceOf(attacker));
        vm.roll(block.number + 1);
        sell(partner, token, ERC20(token).balanceOf(partner));
        assertLt(withPump(600_000 ether, 0), 0);
    }

    /// Pushing the price down first places the bid lower. It costs the attacker and gains nothing.
    function testFuzz_aDumpNeverPays(uint256 snipers, uint256 trading, uint256 holding) public {
        prepare(snipers, trading, holding);
        uint256 snapshot = vm.snapshotState();
        uint256 before = attacker.balance;
        uint256 held = ERC20(token).balanceOf(attacker);
        sell(attacker, token, held);
        try hook.addSupport(token) {} catch {}
        trade(attacker, token, true, int256(held));
        assertLt(attacker.balance, before);
        vm.revertToState(snapshot);
    }
}
