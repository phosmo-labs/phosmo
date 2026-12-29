// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {TickMath} from "v4-core/libraries/TickMath.sol";

import {FounderLocks} from "../src/FounderLocks.sol";
import {InstantLauncher} from "../src/InstantLauncher.sol";
import {PhosmoHook} from "../src/PhosmoHook.sol";
import {PoolMath, TICK_SPACING} from "../src/PoolMath.sol";
import {PhosmoTest} from "./utils/PhosmoTest.sol";

/// @notice Every event with every value. An indexer sees nothing else, so a wrong one would show
/// wrong numbers in the app while the money is right.
contract EventsTest is PhosmoTest {
    function test_launch() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        address token = launcher.tokenAddress(issuer, p.salt, p.name, p.symbol);
        bytes[] memory signed = signatures(p);
        uint256 value = valueFor(p);

        // Once to see the cost, then again to compare.
        uint256 before = issuer.balance;
        uint256 snapshot = vm.snapshotState();
        launch(p);
        uint256 cost = before - issuer.balance - p.launchFee;
        vm.revertToState(snapshot);

        uint256 time = vm.getBlockTimestamp();
        vm.expectEmit(address(hook));
        emit PhosmoHook.PoolOpened(
            token, MON, TickMath.getSqrtPriceAtTick(p.startTick), p.poolBps, allRecipients(p)
        );
        vm.expectEmit(address(hook));
        emit PhosmoHook.FeeCharged(token, true, ceilDiv(cost, 5_000, MILLION), 0);
        vm.expectEmit(address(locks));
        emit FounderLocks.Locked(
            token, issuer, p.founders[0].amount, time + 90 days, time + 150 days
        );
        vm.expectEmit(address(locks));
        emit FounderLocks.Locked(
            token, partner, p.founders[1].amount, time + 30 days, time + 30 days
        );
        vm.expectEmit(address(launcher));
        emit InstantLauncher.Launched(
            token, issuer, MON, p.name, p.symbol, p.startTick, p.founders, cost
        );
        vm.prank(issuer);
        launcher.launch{value: value}(p, signed);
    }

    function test_trades() public {
        address token = launch(basicParams(MON));

        // In the launch block a buy pays 99%: 0.5% trading fee, the rest sniper fee.
        vm.expectEmit(address(hook));
        emit PhosmoHook.FeeCharged(token, true, 5 ether, 985 ether);
        buyFor(trader, token, 1_000 ether);

        vm.roll(vm.getBlockNumber() + 50);
        vm.expectEmit(address(hook));
        emit PhosmoHook.FeeCharged(token, true, 5 ether, 0);
        uint256 bought = buyFor(trader, token, 1_000 ether);

        // Who wants 199 MON out sells for 200.
        vm.expectEmit(address(hook));
        emit PhosmoHook.FeeCharged(token, false, 1 ether, 0);
        trade(trader, token, false, 199 ether);

        uint256 snapshot = vm.snapshotState();
        uint256 received = sell(trader, token, bought / 2);
        vm.revertToState(snapshot);
        // The seller gets the amount less the fee, so this is what the fee was taken from.
        uint256 fee = ceilDiv(received, 5_000, 995_000);
        vm.expectEmit(address(hook));
        emit PhosmoHook.FeeCharged(token, false, fee, 0);
        sell(trader, token, bought / 2);
    }

    function test_payouts() public {
        address token = launchAndWait(MON);
        buyFor(trader, token, 100_000 ether);
        vm.roll(vm.getBlockNumber() + 5_000);

        vm.expectEmit(address(hook));
        emit PhosmoHook.FeesClaimed(token, issuer, 200 ether);
        hook.claim(token, issuer);
        // 0.1% of the trade.
        vm.expectEmit(address(hook));
        emit PhosmoHook.FeesClaimed(token, address(launcher), 100 ether);
        hook.claim(token, address(launcher));

        uint256 part = nextPart(token);
        int24 lower = PoolMath.roundDown(tickOf(token)) + TICK_SPACING;
        int24 upper = hook.poolOf(token).startTick;
        uint256 snapshot = vm.snapshotState();
        uint256 amount = hook.addSupport(token);
        vm.revertToState(snapshot);
        vm.expectEmit(address(hook));
        emit PhosmoHook.SupportAdded(
            token, amount, lower, upper, PoolMath.liquidityForPair(lower, upper, part)
        );
        hook.addSupport(token);
    }

    function test_locks() public {
        address token = launch(fullParams(MON));
        FounderLocks.Lock memory l = locks.lockOf(token, issuer);

        vm.expectEmit(address(locks));
        emit FounderLocks.Extended(token, issuer, l.start + 1 days, l.end + 2 days);
        vm.prank(issuer);
        locks.extend(token, l.start + 1 days, l.end + 2 days);

        vm.warp(l.end + 2 days);
        vm.expectEmit(address(locks));
        emit FounderLocks.Claimed(token, issuer, l.amount);
        locks.claim(token, issuer);
    }

    function test_ownersTerms() public {
        vm.startPrank(owner);
        vm.expectEmit(address(launcher));
        emit InstantLauncher.PairSet(MON, true, PoolMath.startTickFor(500_000 ether, 1e27));
        launcher.setPair(MON, 500_000 ether);
        vm.expectEmit(address(launcher));
        emit InstantLauncher.PairSet(MON, false, 0);
        launcher.setPair(MON, 0);
        vm.expectEmit(address(launcher));
        emit InstantLauncher.LaunchFeeSet(7);
        launcher.setLaunchFee(7);
        vm.expectEmit(address(launcher));
        emit InstantLauncher.PlatformBpsSet(8);
        launcher.setPlatformBps(8);
        vm.expectEmit(address(launcher));
        emit InstantLauncher.TreasurySet(team);
        launcher.setTreasury(team);
        vm.expectEmit(address(launcher));
        emit InstantLauncher.PausedSet(true);
        launcher.setPaused(true);
        vm.expectEmit(address(launcher));
        emit InstantLauncher.PausedSet(false);
        launcher.setPaused(false);
        vm.stopPrank();
    }
}
