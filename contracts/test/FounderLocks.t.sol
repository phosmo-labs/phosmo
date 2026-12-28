// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";

import {FounderLocks} from "../src/FounderLocks.sol";
import {PhosmoToken} from "../src/PhosmoToken.sol";

/// @dev This contract stands in for the launcher.
contract FounderLocksTest is Test {
    FounderLocks internal locks = new FounderLocks(address(this));
    PhosmoToken internal token = new PhosmoToken("Mossy", "MOSS");
    address internal founder = makeAddr("founder");
    address internal stranger = makeAddr("stranger");

    uint128 internal constant AMOUNT = 100e18;
    uint64 internal start = uint64(block.timestamp + 30 days);
    uint64 internal end = uint64(block.timestamp + 90 days);

    function setUp() public {
        token.approve(address(locks), type(uint256).max);
    }

    function lock() internal {
        locks.lock(address(token), founder, AMOUNT, start, end);
    }

    function test_takesTheTokens() public {
        lock();
        assertEq(token.balanceOf(address(locks)), AMOUNT);
        FounderLocks.Lock memory l = locks.lockOf(address(token), founder);
        assertEq(l.amount, AMOUNT);
        assertEq(l.claimed, 0);
        assertEq(l.start, start);
        assertEq(l.end, end);
    }

    function test_releasesNothingThenEvenlyThenAll() public {
        lock();
        vm.warp(start - 1);
        vm.expectRevert(FounderLocks.NothingToClaim.selector);
        locks.claim(address(token), founder);

        vm.warp(start + (end - start) / 4);
        // Anyone can trigger it; it goes to the founder.
        vm.prank(stranger);
        assertEq(locks.claim(address(token), founder), AMOUNT / 4);
        assertEq(token.balanceOf(founder), AMOUNT / 4);
        assertEq(token.balanceOf(stranger), 0);

        vm.warp(end);
        assertEq(locks.claim(address(token), founder), AMOUNT - AMOUNT / 4);
        assertEq(token.balanceOf(founder), AMOUNT);

        vm.warp(end + 365 days);
        vm.expectRevert(FounderLocks.NothingToClaim.selector);
        locks.claim(address(token), founder);
    }

    function test_releasesAllAtOnceWithoutAReleaseTime() public {
        locks.lock(address(token), founder, AMOUNT, start, start);
        vm.warp(start - 1);
        assertEq(locks.claimable(address(token), founder), 0);
        vm.warp(start);
        assertEq(locks.claim(address(token), founder), AMOUNT);
    }

    function test_onlyTheLauncherLocks() public {
        // The neighbours of the launcher's address, so that only the exact one passes.
        for (uint160 i; i < 2; ++i) {
            vm.prank(address(uint160(address(this)) - 1 + 2 * i));
            vm.expectRevert(FounderLocks.NotLauncher.selector);
            locks.lock(address(token), founder, AMOUNT, start, end);
        }
    }

    function test_refusesASecondOrEmptyOrBackwardsLock() public {
        vm.expectRevert(FounderLocks.NoLock.selector);
        locks.lock(address(token), founder, 0, start, end);
        vm.expectRevert(FounderLocks.InvalidDates.selector);
        locks.lock(address(token), founder, AMOUNT, end, start);
        lock();
        vm.expectRevert(FounderLocks.LockExists.selector);
        locks.lock(address(token), founder, AMOUNT, start, end);
    }

    function test_onlyTheFounderExtends() public {
        lock();
        vm.prank(stranger);
        vm.expectRevert(FounderLocks.NoLock.selector);
        locks.extend(address(token), start + 1, end + 1);

        vm.prank(founder);
        locks.extend(address(token), start + 1 days, end);
        assertEq(locks.lockOf(address(token), founder).start, start + 1 days);
    }

    function test_neverShortens() public {
        lock();
        uint64 limit = uint64(block.timestamp + locks.MAX_AHEAD());
        uint64[2][9] memory bad = [
            // One date earlier, or both.
            [start - 1, end],
            [start, end - 1],
            [start - 1, end - 1],
            [start - 1, end + 1],
            [start + 1, end - 1],
            // No change.
            [start, end],
            // The wrong way round, also outside of the other limits.
            [end + 1, end],
            [start, start - 1],
            [limit + 2, limit + 1]
        ];
        vm.startPrank(founder);
        for (uint256 i; i < bad.length; ++i) {
            vm.expectRevert(FounderLocks.InvalidDates.selector);
            locks.extend(address(token), bad[i][0], bad[i][1]);
        }
        // A date in milliseconds, by mistake.
        vm.expectRevert(FounderLocks.InvalidDates.selector);
        locks.extend(address(token), start, uint64(uint256(end) * 1000));
        vm.stopPrank();
    }

    function test_extendsAtMostFiveYearsAhead() public {
        // A real date: the tests start at second 1, where a wrong limit could look right.
        uint256 time = 1_800_000_000;
        vm.warp(time);
        locks.lock(address(token), founder, AMOUNT, uint64(time), uint64(time + 90 days));

        uint64 limit = uint64(time + locks.MAX_AHEAD());
        vm.startPrank(founder);
        vm.expectRevert(FounderLocks.InvalidDates.selector);
        locks.extend(address(token), uint64(time), limit + 1);
        locks.extend(address(token), uint64(time), limit);
        vm.stopPrank();
        assertEq(locks.lockOf(address(token), founder).end, limit);
    }

    function test_extendsOnlyTheEnd() public {
        lock();
        vm.prank(founder);
        locks.extend(address(token), start, end + 1);
        FounderLocks.Lock memory l = locks.lockOf(address(token), founder);
        assertEq(l.start, start);
        assertEq(l.end, end + 1);
    }

    function test_extendingAfterAClaimPausesTheRest() public {
        lock();
        vm.warp((start + end) / 2);
        locks.claim(address(token), founder);
        uint64 later = uint64(block.timestamp + 100 days);
        vm.prank(founder);
        locks.extend(address(token), later, later);

        assertEq(locks.claimable(address(token), founder), 0);
        vm.warp(later);
        assertEq(locks.claim(address(token), founder), AMOUNT / 2);
        assertEq(token.balanceOf(founder), AMOUNT);
    }

    /// Whatever the dates and however they are extended, at no moment is more released than before.
    function testFuzz_extendingNeverReleasesMore(
        uint128 amount,
        uint64 lockFor,
        uint64 releaseOver,
        uint64 startLater,
        uint64 endLater,
        uint64 at
    ) public {
        amount = uint128(bound(amount, 1, token.totalSupply()));
        start = uint64(block.timestamp + bound(lockFor, 0, 180 days));
        end = uint64(start + bound(releaseOver, 0, 90 days));
        locks.lock(address(token), founder, amount, start, end);

        uint64 newStart = uint64(start + bound(startLater, 0, 365 days));
        uint64 newEnd = uint64(end + bound(endLater, 0, 365 days));
        if (newEnd < newStart) newEnd = newStart;
        vm.assume(newStart > start || newEnd > end);

        uint256 time = bound(at, block.timestamp, newEnd + 1);
        uint256 before = locks.releasedAt(address(token), founder, time);
        vm.prank(founder);
        locks.extend(address(token), newStart, newEnd);
        assertLe(locks.releasedAt(address(token), founder, time), before);
        assertEq(locks.releasedAt(address(token), founder, newEnd), amount);
    }

    /// Claims at any times add up to what is released, and to everything at the end.
    function testFuzz_claimsAddUp(uint128 amount, uint256[8] memory times) public {
        amount = uint128(bound(amount, 1, token.totalSupply()));
        locks.lock(address(token), founder, amount, start, end);
        for (uint256 i; i < times.length; ++i) {
            uint256 time = bound(times[i], vm.getBlockTimestamp(), end);
            vm.warp(time);
            if (locks.claimable(address(token), founder) != 0) {
                locks.claim(address(token), founder);
            }
            assertEq(token.balanceOf(founder), locks.releasedAt(address(token), founder, time));
        }
        vm.warp(end);
        if (locks.claimable(address(token), founder) != 0) locks.claim(address(token), founder);
        assertEq(token.balanceOf(founder), amount);
        assertEq(token.balanceOf(address(locks)), 0);
    }
}
