// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {ERC20} from "solady/tokens/ERC20.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";

import {FounderLocks} from "../src/FounderLocks.sol";
import {InstantLauncher} from "../src/InstantLauncher.sol";
import {PhosmoHook} from "../src/PhosmoHook.sol";
import {PoolMath} from "../src/PoolMath.sol";
import {TOKEN_SUPPLY} from "../src/PhosmoToken.sol";
import {PhosmoTest} from "./utils/PhosmoTest.sol";

/// @notice Three launched tokens that anyone trades, claims from, supports and extends in any
/// order: two in MON, whose fees share one balance, and one in USDC. Meanwhile the owner keeps
/// changing Phosmo's share for launches to come.
contract InvariantsTest is PhosmoTest {
    using PoolMath for IPoolManager;

    address[3] internal tokens;
    address[2] internal traders;

    /// The most each founder's lock would have released by now under the dates it had so far.
    mapping(address token => mapping(address founder => uint256)) internal allowed;
    /// Paid out per pool, to check against what was charged.
    mapping(address token => uint256) internal paidOut;
    /// Phosmo's part of that, per pair token.
    mapping(address pair => uint256) internal paidToPhosmo;
    /// Each token's share for Phosmo when it launched.
    uint16[3] internal launchedWith = [2_000, 2_000, 3_000];

    function setUp() public override {
        super.setUp();
        traders = [trader, partner];
        address[3] memory pairs = [MON, MON, usdc];
        for (uint256 i; i < 3; ++i) {
            setPlatformBps(launchedWith[i]);
            InstantLauncher.LaunchParams memory p = fullParams(pairs[i]);
            p.salt = findSalt(p);
            // The pool gets nothing, or what a higher share for Phosmo leaves.
            if (i == 1) (p.poolBps, p.recipients[0].bps) = (0, 6_000);
            if (i == 2) p.poolBps = 3_000;
            tokens[i] = launch(p);
        }

        bytes4[] memory actions = new bytes4[](9);
        actions[0] = this.buy.selector;
        actions[1] = this.sellSome.selector;
        actions[2] = this.claimFees.selector;
        actions[3] = this.support.selector;
        actions[4] = this.extendLock.selector;
        actions[5] = this.claimLock.selector;
        actions[6] = this.wait.selector;
        actions[7] = this.withdraw.selector;
        actions[8] = this.changeShare.selector;
        targetSelector(FuzzSelector({addr: address(this), selectors: actions}));
        targetContract(address(this));
    }

    // -------------------------------------------------------------------------------------------
    // What can happen

    function buy(uint256 which, uint256 who, uint256 amount, bool fixesOut) public {
        address token = tokens[which % 3];
        address pair = hook.poolOf(token).pair;
        if (fixesOut) {
            trade(traders[who % 2], token, true, int256(bound(amount, 1, 50_000_000e18)));
        } else {
            buyFor(traders[who % 2], token, bound(amount, 1, starting(pair) / 2));
        }
    }

    function sellSome(uint256 which, uint256 who, uint256 amount) public {
        address token = tokens[which % 3];
        address seller = traders[who % 2];
        uint256 held = ERC20(token).balanceOf(seller);
        if (held == 0) return;
        sell(seller, token, bound(amount, 1, held));
    }

    function claimFees(uint256 which, uint256 who) public {
        address token = tokens[which % 3];
        address recipient = [issuer, partner, team, address(launcher)][who % 4];
        if (hook.claimable(token, recipient) == 0) return;
        uint256 amount = hook.claim(token, recipient);
        paidOut[token] += amount;
        if (recipient == address(launcher)) paidToPhosmo[hook.poolOf(token).pair] += amount;
    }

    function withdraw(bool inUsdc) public {
        launcher.withdrawFees(inUsdc ? usdc : MON);
    }

    function changeShare(uint256 bps) public {
        setPlatformBps(bound(bps, 0, launcher.maxPlatformBps()));
    }

    function support(uint256 which) public {
        address token = tokens[which % 3];
        int24 tick = tickOf(token);
        uint256 part = nextPart(token);
        uint256 next = uint256(hook.poolOf(token).supportBlock) + hook.supportBlocks();
        try hook.addSupport(token) returns (uint256 amount) {
            assertEq(tickOf(token), tick, "support moved the price");
            assertLe(amount, part, "more than one part");
            assertGe(block.number, next, "too soon");
        } catch (bytes memory why) {
            bytes4 expected = block.number < next
                ? PhosmoHook.TooSoon.selector
                : PhosmoHook.NothingToAdd.selector;
            assertEq(bytes4(why), expected);
        }
    }

    function extendLock(uint256 which, uint256 who, uint64 start, uint64 end) public {
        address token = tokens[which % 3];
        address founder = [issuer, partner][who % 2];
        FounderLocks.Lock memory l = locks.lockOf(token, founder);
        if (l.end >= block.timestamp + 1_000 days) return;
        noteAllowed(token, founder);
        start = uint64(bound(start, l.start, uint256(l.start) + 10 days));
        end = uint64(bound(end, l.end + 1, uint256(l.end) + 20 days));
        if (end < start) end = start;
        vm.prank(founder);
        locks.extend(token, start, end);
    }

    function claimLock(uint256 which, uint256 who) public {
        address token = tokens[which % 3];
        address founder = [issuer, partner][who % 2];
        noteAllowed(token, founder);
        if (locks.claimable(token, founder) != 0) locks.claim(token, founder);
    }

    function wait(uint256 blocks) public {
        blocks = bound(blocks, 1, 2_000);
        vm.roll(block.number + blocks);
        vm.warp(block.timestamp + blocks * 1 hours / 4);
    }

    function noteAllowed(address token, address founder) internal {
        uint256 released = locks.releasedAt(token, founder, block.timestamp);
        if (released > allowed[token][founder]) allowed[token][founder] = released;
    }

    // -------------------------------------------------------------------------------------------
    // What must stay true

    /// The hook's balance covers what every pool owes, and all but dust of it is owed.
    function invariant_theHookHoldsWhatItOwes() public view {
        uint256[2] memory owed;
        for (uint256 i; i < 3; ++i) {
            PhosmoHook.Pool memory pool = hook.poolOf(tokens[i]);
            uint256 unclaimed = pool.recipientFees - paidOut[tokens[i]];
            uint256 claimable = hook.claimable(tokens[i], issuer)
                + hook.claimable(tokens[i], partner) + hook.claimable(tokens[i], team)
                + hook.claimable(tokens[i], address(launcher));
            assertLe(claimable, unclaimed);
            assertLe(unclaimed - claimable, 4);
            owed[i / 2] += pool.pendingSupport + unclaimed;
        }
        assertEq(heldFees(MON), owed[0]);
        assertEq(heldFees(usdc), owed[1]);
    }

    /// Every token is in the pool, the locks or a wallet, and there are never more or fewer.
    function invariant_theSupplyNeverChanges() public view {
        for (uint256 i; i < 3; ++i) {
            ERC20 token = ERC20(tokens[i]);
            assertEq(token.totalSupply(), TOKEN_SUPPLY);
            assertEq(
                token.balanceOf(address(manager)) + token.balanceOf(address(locks))
                    + token.balanceOf(address(launcher)) + token.balanceOf(issuer)
                    + token.balanceOf(partner) + token.balanceOf(trader),
                TOKEN_SUPPLY
            );
            assertEq(manager.balanceOf(address(hook), uint160(tokens[i])), 0);
        }
    }

    /// The first position stays as it was opened, whatever happens.
    function invariant_theLockedLiquidityStays() public view {
        for (uint256 i; i < 3; ++i) {
            address token = tokens[i];
            PoolKey memory key = hook.poolKey(token);
            int24 start = hook.poolOf(token).startTick;
            uint128 locked = PoolMath.liquidityForToken(-887_220, start, TOKEN_SUPPLY);
            // Below the starting tick, which any purchase puts the price at, at least that much is
            // in use. Support only adds to it.
            assertLt(tickOf(token), start);
            assertGe(manager.liquidityOf(key), locked);
        }
    }

    /// The pool can buy back every token there is outside it.
    function invariant_everyTokenCanBeSold() public {
        uint256 snapshot = vm.snapshotState();
        for (uint256 i; i < 3; ++i) {
            for (uint256 j; j < 2; ++j) {
                uint256 held = ERC20(tokens[i]).balanceOf(traders[j]);
                if (held != 0) sell(traders[j], tokens[i], held);
            }
        }
        vm.revertToState(snapshot);
    }

    /// A lock pays out no more than its dates ever allowed, and always holds the rest.
    function invariant_locksKeepTheirWord() public view {
        for (uint256 i; i < 3; ++i) {
            uint256 left;
            for (uint256 j; j < 2; ++j) {
                address founder = [issuer, partner][j];
                FounderLocks.Lock memory l = locks.lockOf(tokens[i], founder);
                assertLe(l.claimed, allowed[tokens[i]][founder]);
                left += l.amount - l.claimed;
            }
            assertEq(ERC20(tokens[i]).balanceOf(address(locks)), left);
        }
    }

    /// Whatever the owner sets for new launches, a launched token's share for Phosmo stays.
    function invariant_phosmosShareIsFrozen() public view {
        for (uint256 i; i < 3; ++i) {
            assertEq(hook.feeShareOf(tokens[i], address(launcher)), launchedWith[i]);
        }
    }

    /// The launcher and the treasury together have the launch fees and what Phosmo claimed.
    function invariant_phosmoGetsItsFeesAndNothingElse() public view {
        assertEq(
            address(launcher).balance + treasury.balance,
            3 * launcher.launchFee() + paidToPhosmo[MON]
        );
        assertEq(
            pairBalance(usdc, address(launcher)) + pairBalance(usdc, treasury), paidToPhosmo[usdc]
        );
    }

    /// The slow price never overtakes the start, and the hook keeps no MON.
    function invariant_nothingElseMoves() public view {
        for (uint256 i; i < 3; ++i) {
            PhosmoHook.Pool memory pool = hook.poolOf(tokens[i]);
            assertLe(pool.slowTick, pool.startTick);
        }
        assertEq(address(hook).balance, 0);
    }
}
