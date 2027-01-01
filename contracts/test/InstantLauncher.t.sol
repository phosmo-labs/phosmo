// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Vm} from "forge-std/Vm.sol";
import {Ownable} from "solady/auth/Ownable.sol";
import {ERC20} from "solady/tokens/ERC20.sol";
import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";

import {Launchpad} from "../script/Launchpad.sol";
import {FounderLocks} from "../src/FounderLocks.sol";
import {InstantLauncher} from "../src/InstantLauncher.sol";
import {PhosmoHook} from "../src/PhosmoHook.sol";
import {PoolMath, TICK_SPACING} from "../src/PoolMath.sol";
import {TOKEN_SUPPLY} from "../src/PhosmoToken.sol";
import {PhosmoTest} from "./utils/PhosmoTest.sol";

/// @notice A founder that is a contract, and calls the launcher again when its change comes back.
contract Reenterer {
    InstantLauncher internal immutable launcher;
    bool public reenter = true;

    constructor(InstantLauncher launcher_) {
        launcher = launcher_;
    }

    function behave() external {
        reenter = false;
    }

    function launch(InstantLauncher.LaunchParams calldata p) external payable {
        launcher.launch{value: msg.value}(p, new bytes[](0));
    }

    receive() external payable {
        if (reenter) launcher.withdrawFees(address(0));
    }
}

contract InstantLauncherTest is PhosmoTest {
    using PoolMath for IPoolManager;

    /// Monad allows contracts of 128 KB, most other EVM chains only these sizes.
    /// The launcher's creation code comes closest, because it holds the hook's and the token's.
    function test_fitsOtherChainsToo() public view {
        assertLe(address(launcher).code.length, 24_576);
        assertLe(address(hook).code.length, 24_576);
        // Its arguments count too.
        bytes memory deployment = abi.encodePacked(
            type(InstantLauncher).creationCode,
            abi.encode(
                manager,
                Launchpad.launcherConfig(owner, treasury),
                Launchpad.pairs(usdc),
                Launchpad.hookConfig(),
                bytes32(0)
            )
        );
        assertLe(deployment.length, 49_152);
    }

    // -------------------------------------------------------------------------------------------
    // What a launch does

    function test_launchesInMon() public {
        checkLaunch(MON);
    }

    function test_launchesInUsdc() public {
        checkLaunch(usdc);
    }

    function checkLaunch(address pair) internal {
        InstantLauncher.LaunchParams memory p = fullParams(pair);
        uint256 monBefore = issuer.balance;
        uint256 pairBefore = pairBalance(pair, issuer);
        address predicted = launcher.tokenAddress(issuer, p.salt, p.name, p.symbol);

        address token = launch(p);

        assertEq(token, predicted);
        assertTrue(token > pair);
        assertEq(ERC20(token).name(), "Mossy");
        assertEq(ERC20(token).totalSupply(), TOKEN_SUPPLY);

        // The founders' tokens are locked, and the pool has the rest but for a speck.
        assertEq(ERC20(token).balanceOf(address(locks)), 60_000_000e18);
        assertEq(ERC20(token).balanceOf(issuer), 0);
        assertApproxEqAbs(
            ERC20(token).balanceOf(address(manager)), TOKEN_SUPPLY - 60_000_000e18, 1e12
        );
        assertLt(ERC20(token).balanceOf(address(launcher)), 1e12);
        assertEq(ERC20(token).allowance(address(launcher), address(hook)), 0);
        assertEq(ERC20(token).allowance(address(launcher), address(locks)), 0);

        FounderLocks.Lock memory l = locks.lockOf(token, issuer);
        assertEq(l.amount, 40_000_000e18);
        assertEq(l.start, block.timestamp + 90 days);
        assertEq(l.end, block.timestamp + 150 days);
        l = locks.lockOf(token, partner);
        assertEq(l.amount, 20_000_000e18);
        assertEq(l.start, block.timestamp + 30 days);
        assertEq(l.end, l.start);

        // 6% of the supply costs 6/94 of the starting market cap, plus 0.5% of the total.
        uint256 cost = pair == MON
            ? monBefore - issuer.balance - p.launchFee
            : pairBefore - pairBalance(pair, issuer);
        uint256 expected = starting(pair) * 6 / 94 * 1_000 / 995;
        assertApproxEqRel(cost, expected, 0.007e18);

        // The launcher keeps the launch fee and nothing else.
        assertEq(address(launcher).balance, p.launchFee);
        assertEq(address(hook).balance, 0);
        assertEq(monBefore - issuer.balance, p.launchFee + (pair == MON ? cost : 0));
    }

    function test_opensAtTheStartingMarketCap() public {
        for (uint256 i; i < 2; ++i) {
            address pair = [MON, usdc][i];
            address token = launch(basicParams(pair));
            (uint160 sqrtPrice, int24 tick) = manager.priceOf(hook.poolKey(token));
            (, int24 startTick) = launcher.pairs(pair);
            assertEq(tick, startTick);
            // Tokens per pair unit, from the square root in 96-bit fixed point.
            uint256 perUnit = uint256(sqrtPrice) * sqrtPrice / (1 << 96) * 1e6 / (1 << 96);
            assertApproxEqRel(TOKEN_SUPPLY * 1e6 / perUnit, starting(pair), 0.0065e18);
            // Never cheaper than the starting market cap asks for.
            assertGe(TOKEN_SUPPLY * 1e6 / perUnit, starting(pair));
        }
    }

    /// The document promises these: 5% costs about $211 and 20% about $1,000, before the fee.
    function test_costsWhatTheDesignSays() public {
        InstantLauncher.LaunchParams memory p = basicParams(usdc);
        p.founders[0].amount = uint128(TOKEN_SUPPLY / 5);
        uint256 before = pairBalance(usdc, issuer);
        address token = launch(p);
        assertApproxEqRel(before - pairBalance(usdc, issuer), 1_005e6, 0.007e18);
        assertEq(ERC20(token).balanceOf(issuer), TOKEN_SUPPLY / 5);
    }

    function test_unlockedFoundersGetTheirTokensAtOnce() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.founders[0].amount = 5e18;
        address token = launch(p);
        assertEq(ERC20(token).balanceOf(issuer), 5e18);
        assertEq(ERC20(token).balanceOf(address(locks)), 0);
    }

    function test_aFounderCanBuyNothing() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        p.founders[1] = InstantLauncher.Founder(partner, 0, 0, 0);
        address token = launch(p);
        assertEq(locks.lockOf(token, issuer).amount, 40_000_000e18);
        assertEq(locks.lockOf(token, partner).amount, 0);
        assertEq(ERC20(token).balanceOf(partner), 0);
    }

    function test_foundersPayTheTradingFeeButNoSniperFee() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        uint256 before = issuer.balance;
        address token = launch(p);
        uint256 cost = before - issuer.balance - p.launchFee;
        assertEq(heldFees(MON), ceilDiv(cost, 5_000, MILLION));

        // The same purchase by anyone else in that block costs 100 times as much, or thereabouts.
        (int256 pair,) = trade(trader, token, true, 60_000_000e18);
        assertGt(uint256(-pair), 99 * cost);
    }

    function test_canLaunchTheSameNameAgain() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        address first = launch(p);
        p.salt = bytes32(uint256(p.salt) + 1);
        assertNotEq(launch(p), first);
    }

    function test_emitsLaunched() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        address token = launcher.tokenAddress(issuer, p.salt, p.name, p.symbol);
        bytes[] memory signed = signatures(p);
        uint256 value = valueFor(p);
        vm.expectEmit(true, true, true, false, address(launcher));
        emit InstantLauncher.Launched(
            token, issuer, MON, p.name, p.symbol, p.startTick, p.founders, 0
        );
        vm.prank(issuer);
        launcher.launch{value: value}(p, signed);
    }

    // -------------------------------------------------------------------------------------------
    // Money

    function test_sendsBackWhatIsNotUsed() public {
        InstantLauncher.LaunchParams memory p = basicParams(usdc);
        uint256 before = issuer.balance;
        vm.prank(issuer);
        launcher.launch{value: 1_000 ether}(p, new bytes[](0));
        assertEq(before - issuer.balance, p.launchFee);
    }

    function test_needsTheLaunchFee() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        vm.prank(issuer);
        vm.expectRevert(InstantLauncher.NotEnoughValue.selector);
        launcher.launch{value: p.launchFee - 1}(p, new bytes[](0));
    }

    /// The launcher holds other launches' fees in MON. A founder must not buy with them.
    function test_neverSpendsOtherLaunchesFees() public {
        vm.deal(address(launcher), 1_000_000 ether);
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.founders[0].amount = 1_000_000e18;
        vm.prank(issuer);
        vm.expectRevert(InstantLauncher.CostTooHigh.selector);
        launcher.launch{value: p.launchFee + 1 ether}(p, new bytes[](0));
    }

    function test_respectsMaxCost() public {
        for (uint256 i; i < 2; ++i) {
            InstantLauncher.LaunchParams memory p = fullParams([MON, usdc][i]);
            p.maxCost = 1e6;
            // Plenty of MON, which must not raise the limit, in USDC either.
            expectRefused(p, InstantLauncher.CostTooHigh.selector);
        }
    }

    /// Exactly what the purchase costs is enough, as `maxCost` and as the MON that is sent.
    function test_takesExactlyTheCost() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        uint256 before = issuer.balance;
        uint256 snapshot = vm.snapshotState();
        launch(p);
        uint256 cost = before - issuer.balance - p.launchFee;

        for (uint256 i; i < 2; ++i) {
            // First too little by one, then enough.
            for (uint256 j; j < 2; ++j) {
                uint256 missing = 1 - j;
                vm.revertToState(snapshot);
                p.maxCost = i == 0 ? cost - missing : type(uint256).max;
                uint256 value = p.launchFee + (i == 0 ? 2 * cost : cost - missing);
                bytes[] memory signed = signatures(p);
                vm.prank(issuer);
                if (missing != 0) vm.expectRevert(InstantLauncher.CostTooHigh.selector);
                launcher.launch{value: value}(p, signed);
            }
            assertEq(before - issuer.balance, p.launchFee + cost);
        }
    }

    function test_anyoneSendsTheFeesToTheTreasury() public {
        launch(basicParams(MON));
        launch(basicParams(usdc));
        vm.prank(trader);
        launcher.withdrawFees(MON);
        assertEq(treasury.balance, 2 * launcher.launchFee());
        assertEq(address(launcher).balance, 0);
    }

    /// What a launch in USDC costs comes from the founder, not from Phosmo's USDC here.
    function test_neverSpendsPhosmosUsdc() public {
        giveUsdc(address(launcher), 1_000e6);
        launch(fullParams(usdc));
        assertEq(pairBalance(usdc, address(launcher)), 1_000e6);
    }

    function test_nobodyCallsBackDuringALaunch() public {
        Reenterer founder = new Reenterer(launcher);
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.founders[0].wallet = address(founder);
        vm.expectRevert(SafeTransferLib.ETHTransferFailed.selector);
        founder.launch{value: p.launchFee + 1}(p);

        // It fails for no other reason.
        founder.behave();
        founder.launch{value: p.launchFee + 1}(p);
        assertEq(address(founder).balance, 1);
    }

    // -------------------------------------------------------------------------------------------
    // Phosmo's share of the trading fee

    /// 0.1% of what a buyer pays and of what a seller gets before the fee, and nothing of the sniper
    /// fee.
    function test_phosmoGetsATenthOfAPercentOfEveryTrade() public {
        for (uint256 i; i < 2; ++i) {
            address pair = [MON, usdc][i];
            uint256 unit = pair == MON ? 1 ether : 1e6;
            address token = launch(basicParams(pair));

            // 99% of this is fee, but Phosmo's part is the same.
            buyFor(trader, token, 1_000 * unit);
            assertEq(hook.claimable(token, address(launcher)), unit);
            vm.roll(block.number + hook.sniperBlocks());
            buyFor(trader, token, 1_000 * unit);
            assertEq(hook.claimable(token, address(launcher)), 2 * unit);
            // Who wants 199 out sells for 200.
            trade(trader, token, false, int256(199 * unit));
            assertEq(hook.claimable(token, address(launcher)), 22 * unit / 10);

            // On to the launcher, and from there to the treasury. Anyone can do both.
            uint256 fees = pairBalance(pair, address(launcher));
            uint256 before = pairBalance(pair, treasury);
            vm.startPrank(trader);
            hook.claim(token, address(launcher));
            assertEq(pairBalance(pair, address(launcher)), fees + 22 * unit / 10);
            launcher.withdrawFees(pair);
            vm.stopPrank();
            assertEq(pairBalance(pair, treasury) - before, fees + 22 * unit / 10);
            assertEq(pairBalance(pair, address(launcher)), 0);
        }
    }

    function test_theFoundersOwnPurchasePaysItToo() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        uint256 before = issuer.balance;
        address token = launch(p);
        uint256 cost = before - issuer.balance - p.launchFee;
        assertApproxEqAbs(hook.claimable(token, address(launcher)), cost / 1_000, 2);
    }

    /// A new rate and a new treasury. The old token keeps its rate, and pays the new treasury.
    function test_aLaunchedTokenKeepsItsShare() public {
        address old = launchAndWait(MON);
        setPlatformBps(launcher.maxPlatformBps());
        address another = makeAddr("another treasury");
        vm.prank(owner);
        launcher.setTreasury(another);
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.name = "Second";
        address young = launch(p);
        vm.roll(block.number + hook.sniperBlocks());

        assertEq(hook.feeShareOf(old, address(launcher)), 2_000);
        assertEq(hook.feeShareOf(young, address(launcher)), 3_000);
        buyFor(trader, old, 1_000 ether);
        buyFor(trader, young, 1_000 ether);
        assertEq(hook.claim(old, address(launcher)), 1 ether);
        assertEq(hook.claim(young, address(launcher)), 1.5 ether);
        assertEq(hook.claimable(old, issuer), 2 ether);
        assertEq(hook.claimable(young, issuer), 1.75 ether);

        launcher.withdrawFees(MON);
        assertEq(another.balance, 2 * launcher.launchFee() + 2.5 ether);
        assertEq(treasury.balance, 0);
    }

    /// With a rate of 0 the hook isn't given Phosmo at all: it refuses empty shares.
    function test_phosmoCanTakeNothing() public {
        setPlatformBps(0);
        address token = launchAndWait(MON);
        assertEq(hook.feeShareOf(token, address(launcher)), 0);
        buyFor(trader, token, 1_000 ether);
        assertEq(hook.claimable(token, issuer), 2.5 ether);
        vm.expectRevert(PhosmoHook.NothingToClaim.selector);
        hook.claim(token, address(launcher));
    }

    function test_platformShareHasAMaximum() public {
        uint256 most = launcher.maxPlatformBps();
        // 0.15% of a trade.
        assertEq(most * hook.tradingFee() / 10_000, 1_500);
        setPlatformBps(most);
        assertEq(launcher.platformBps(), most);
        vm.prank(owner);
        vm.expectRevert(InstantLauncher.PlatformBpsTooHigh.selector);
        launcher.setPlatformBps(uint16(most + 1));
    }

    /// A pair the owner has stopped still trades, so its fees still have to come out.
    function test_aStoppedPairStillPaysOut() public {
        address token = launchAndWait(usdc);
        vm.prank(owner);
        launcher.setPair(usdc, 0);
        buyFor(trader, token, 1_000e6);
        hook.claim(token, address(launcher));
        launcher.withdrawFees(usdc);
        assertEq(pairBalance(usdc, treasury), 1e6);
    }

    /// Then the money waits here, and nothing else stops: not a trade, a claim or a launch.
    function test_aTreasuryThatRefusesMoneyBlocksOnlyTheWithdrawal() public {
        vm.prank(owner);
        launcher.setTreasury(address(manager)); // It takes no plain MON.
        address token = launchAndWait(MON);
        buyFor(trader, token, 1_000 ether);
        assertEq(hook.claim(token, issuer), 2 ether);
        assertEq(hook.claim(token, address(launcher)), 1 ether);
        vm.expectRevert(SafeTransferLib.ETHTransferFailed.selector);
        launcher.withdrawFees(MON);

        vm.prank(owner);
        launcher.setTreasury(treasury);
        launcher.withdrawFees(MON);
        assertEq(treasury.balance, launcher.launchFee() + 1 ether);
    }

    /// Phosmo's share comes from the PoolManager. Anyone else who sends MON made a mistake.
    function test_takesMonOnlyFromThePoolManager() public {
        uint160 exact = uint160(address(manager));
        for (uint160 i; i < 3; ++i) {
            address sender = address(exact - 1 + i);
            vm.deal(sender, 1 ether);
            vm.prank(sender);
            (bool sent, bytes memory why) = address(launcher).call{value: 1}("");
            assertEq(sent, sender == address(manager));
            if (!sent) assertEq(bytes4(why), InstantLauncher.NotPoolManager.selector);
        }
    }

    /// All there ever is of a launched token here is the speck that rounding left.
    function test_withdrawingALaunchedTokenMovesOnlyDust() public {
        address token = launch(fullParams(MON));
        launcher.withdrawFees(token);
        assertLt(ERC20(token).balanceOf(treasury), 1e12);
        assertEq(ERC20(token).balanceOf(address(locks)), 60_000_000e18);
    }

    // -------------------------------------------------------------------------------------------
    // Refused terms

    function expectRefused(InstantLauncher.LaunchParams memory p, bytes4 why) internal {
        bytes[] memory signed = p.founders.length == 2 ? signatures(p) : new bytes[](0);
        vm.prank(issuer);
        vm.expectRevert(why);
        launcher.launch{value: 1_000_000 ether}(p, signed);
    }

    function test_refusesBadFounders() public {
        // The first founder is whoever launches, so nobody can name another without a signature.
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        for (uint160 i; i < 2; ++i) {
            p.founders[0].wallet = address(uint160(issuer) - 1 + 2 * i);
            expectRefused(p, InstantLauncher.InvalidFounders.selector);
        }

        p = fullParams(MON);
        p.founders[1].wallet = issuer;
        expectRefused(p, InstantLauncher.InvalidFounders.selector);

        p = fullParams(MON);
        p.founders[1].wallet = address(0);
        expectRefused(p, InstantLauncher.InvalidFounders.selector);

        p = basicParams(MON);
        p.founders = new InstantLauncher.Founder[](0);
        expectRefused(p, InstantLauncher.InvalidFounders.selector);

        p.founders = new InstantLauncher.Founder[](26);
        p.founders[0].wallet = issuer;
        expectRefused(p, InstantLauncher.TooManyFounders.selector);
    }

    function test_refusesMoreThanTheFounderCap() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        p.founders[0].amount = uint128(TOKEN_SUPPLY * 15 / 100);
        p.founders[1].amount = uint128(TOKEN_SUPPLY * 5 / 100) + 1;
        expectRefused(p, InstantLauncher.FounderCapExceeded.selector);

        p.founders[1].amount -= 1;
        launch(p);
    }

    function test_refusesBadLocks() public {
        uint32 shortest = uint32(launcher.minLock());
        uint32[2][7] memory bad = [
            [shortest - 1, 0],
            [uint32(180 days) + 1, 0],
            [shortest, uint32(90 days) + 1],
            [uint32(180 days) + 1, uint32(90 days) + 1],
            [uint32(0), 1],
            // With no tokens, any lock is an empty promise.
            [shortest, 0],
            [uint32(0), 1]
        ];
        for (uint256 i; i < bad.length; ++i) {
            InstantLauncher.LaunchParams memory p = basicParams(MON);
            p.founders[0] = InstantLauncher.Founder(issuer, i < 5 ? 1e18 : 0, bad[i][0], bad[i][1]);
            expectRefused(p, InstantLauncher.InvalidLock.selector);
        }
    }

    function test_refusesBadFeeSplits() public {
        // More than everything, and less.
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        p.poolBps += 1;
        expectRefused(p, PhosmoHook.InvalidFeeSplit.selector);
        p.poolBps -= 2;
        expectRefused(p, PhosmoHook.InvalidFeeSplit.selector);

        p = fullParams(MON);
        p.recipients[1].recipient = issuer;
        expectRefused(p, PhosmoHook.InvalidFeeSplit.selector);

        p = fullParams(MON);
        p.recipients[1].recipient = address(0);
        expectRefused(p, PhosmoHook.InvalidFeeSplit.selector);

        p = fullParams(MON);
        p.recipients[0].bps += p.recipients[2].bps;
        p.recipients[2].bps = 0;
        expectRefused(p, PhosmoHook.InvalidFeeSplit.selector);

        // The launch adds Phosmo's share itself. Naming it again would be a second one.
        p = fullParams(MON);
        p.recipients[1].recipient = address(launcher);
        expectRefused(p, PhosmoHook.InvalidFeeSplit.selector);

        // A split that leaves Phosmo out, as if there were no share.
        p = basicParams(MON);
        (p.poolBps, p.recipients[0].bps) = (5_000, 5_000);
        expectRefused(p, PhosmoHook.InvalidFeeSplit.selector);

        p = basicParams(MON);
        p.recipients = new PhosmoHook.FeeShare[](11);
        expectRefused(p, InstantLauncher.TooManyRecipients.selector);
    }

    function test_refusesMissingNamesAndPairs() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.name = "";
        expectRefused(p, InstantLauncher.InvalidName.selector);
        p = basicParams(MON);
        p.symbol = "";
        expectRefused(p, InstantLauncher.InvalidName.selector);
        p = basicParams(MON);
        p.pair = makeAddr("another token");
        expectRefused(p, InstantLauncher.PairNotAllowed.selector);
    }

    function test_refusesATokenBelowItsPair() public {
        InstantLauncher.LaunchParams memory p = basicParams(usdc);
        while (launcher.tokenAddress(issuer, p.salt, p.name, p.symbol) > usdc) {
            p.salt = bytes32(uint256(p.salt) + 1);
        }
        expectRefused(p, InstantLauncher.TokenBelowPair.selector);
    }

    function test_refusesAfterTheDeadline() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        vm.warp(p.deadline + 1);
        expectRefused(p, InstantLauncher.Expired.selector);
    }

    function test_refusesWhenPriceFeeOrShareChanged() public {
        // Up and down.
        for (uint256 i; i < 2; ++i) {
            InstantLauncher.LaunchParams memory p = basicParams(MON);
            vm.prank(owner);
            launcher.setPair(MON, [uint256(500_000 ether), 400_000 ether][i]);
            expectRefused(p, InstantLauncher.TermsChanged.selector);

            p = basicParams(MON);
            vm.prank(owner);
            launcher.setLaunchFee([uint256(120 ether), 1][i]);
            expectRefused(p, InstantLauncher.TermsChanged.selector);

            p = basicParams(MON);
            setPlatformBps([uint256(2_001), 1_999][i]);
            expectRefused(p, InstantLauncher.TermsChanged.selector);
            setPlatformBps(2_000);
        }
    }

    /// The refusals above are one step past each limit. The limits themselves are fine.
    function test_allowsEveryLimitExactly() public {
        setPlatformBps(launcher.maxPlatformBps());
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.deadline = block.timestamp;
        p.founders = new InstantLauncher.Founder[](launcher.maxFounders());
        uint256[] memory keys = new uint256[](p.founders.length);
        for (uint256 i; i < p.founders.length; ++i) {
            address wallet = issuer;
            if (i != 0) {
                (wallet, keys[i]) = makeAddrAndKey(string.concat("founder ", vm.toString(i)));
            }
            // The shortest and the longest lock.
            (uint32 lockFor, uint32 releaseOver) = i % 2 == 0
                ? (uint32(launcher.minLock()), uint32(launcher.maxRelease()))
                : (uint32(launcher.maxLock()), uint32(0));
            p.founders[i] = InstantLauncher.Founder(
                wallet, uint128(TOKEN_SUPPLY / 5 / p.founders.length), lockFor, releaseOver
            );
        }
        p.recipients = new PhosmoHook.FeeShare[](launcher.maxRecipients());
        for (uint256 i; i < p.recipients.length; ++i) {
            p.recipients[i] = PhosmoHook.FeeShare(p.founders[i].wallet, 350);
        }
        bytes[] memory signed = new bytes[](p.founders.length - 1);
        for (uint256 i; i < signed.length; ++i) {
            signed[i] = sign(p, keys[i + 1]);
        }

        vm.prank(issuer);
        address token = launcher.launch{value: valueFor(p)}(p, signed);
        assertEq(ERC20(token).balanceOf(address(locks)), TOKEN_SUPPLY / 5);
        for (uint256 i; i < p.founders.length; ++i) {
            assertEq(locks.lockOf(token, p.founders[i].wallet).amount, p.founders[i].amount);
        }
        // Phosmo comes on top of the most recipients a launch can name.
        assertEq(hook.feeShareOf(token, p.recipients[9].recipient), 350);
        assertEq(hook.feeShareOf(token, address(launcher)), 3_000);
    }

    // -------------------------------------------------------------------------------------------
    // Signatures

    function test_everyOtherFounderMustSign() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        vm.startPrank(issuer);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, new bytes[](0));
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, new bytes[](1));
        vm.stopPrank();

        // One too many.
        bytes[] memory signed = new bytes[](2);
        (signed[0], signed[1]) = (sign(p, partnerKey), sign(p, partnerKey));
        vm.prank(issuer);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, signed);

        // Signed by the wrong person.
        signed = new bytes[](1);
        signed[0] = sign(p, issuerKey);
        vm.prank(issuer);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, signed);
    }

    /// Whatever the issuer changes after the others signed, the launch fails.
    function test_aSignatureCoversEveryTerm() public {
        bytes[] memory signed = signatures(fullParams(MON));
        for (uint256 i; i < 14; ++i) {
            InstantLauncher.LaunchParams memory p = fullParams(MON);
            if (i == 0) p.name = "Other";
            if (i == 1) p.symbol = "OTHER";
            if (i == 2) p.pair = usdc;
            if (i == 2) (, p.startTick) = launcher.pairs(usdc);
            if (i == 3) p.salt = bytes32(uint256(99));
            if (i == 4) p.founders[0].amount -= 1;
            if (i == 5) p.founders[1].amount -= 1;
            if (i == 6) p.founders[0].lockFor -= 1;
            if (i == 7) p.founders[0].releaseOver -= 1;
            if (i == 8) p.founders[1].lockFor -= 1;
            if (i == 9) (p.poolBps, p.recipients[0].bps) = (4_001, 1_999);
            if (i == 10) p.recipients[2].recipient = trader;
            if (i == 11) (p.recipients[1].bps, p.recipients[2].bps) = (1_200, 800);
            if (i == 12) p.deadline += 1;
            // Phosmo's share, which the owner changed and the issuer went along with.
            if (i == 13) setPlatformBps(p.platformBps = 1_999);
            vm.prank(issuer);
            vm.expectRevert(InstantLauncher.InvalidSignature.selector);
            launcher.launch{value: 1_000_000 ether}(p, signed);
        }
        setPlatformBps(2_000);
        // Unchanged, it works, and only once.
        launch(fullParams(MON));
        InstantLauncher.LaunchParams memory again = fullParams(MON);
        vm.prank(issuer);
        vm.expectRevert();
        launcher.launch{value: 1_000_000 ether}(again, signed);
    }

    function test_aSignatureWorksOnlyForItsIssuer() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        bytes[] memory signed = signatures(p);
        p.founders[0].wallet = trader;
        vm.prank(trader);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, signed);
    }

    /// The case it is for: the terms changed, and the issuer kept the signature for the old ones.
    function test_aFounderTakesBackTheirSignatures() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        InstantLauncher.LaunchParams memory other = fullParams(MON);
        other.salt = bytes32(uint256(99));
        bytes[] memory signed = signatures(p);
        bytes[] memory signedOther = signatures(other);

        assertEq(launcher.consentNonce(partner), 0);
        vm.expectEmit(address(launcher));
        emit InstantLauncher.SignaturesWithdrawn(partner, 1);
        vm.prank(partner);
        launcher.withdrawSignatures();
        assertEq(launcher.consentNonce(partner), 1);

        // Every one given so far, for any launch.
        vm.startPrank(issuer);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, signed);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(other, signedOther);
        vm.stopPrank();

        // A second time takes back what was signed in between.
        signed = signatures(p);
        vm.prank(partner);
        launcher.withdrawSignatures();
        vm.prank(issuer);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, signed);

        // Who signs again after that agrees again.
        launch(p);
    }

    function test_nobodyTakesBackAnothersSignature() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        bytes[] memory signed = signatures(p);
        vm.prank(trader);
        launcher.withdrawSignatures();
        vm.prank(issuer);
        launcher.withdrawSignatures();
        vm.prank(issuer);
        launcher.launch{value: 1_000_000 ether}(p, signed);
    }

    /// Each founder's number is their own, so one who takes theirs back doesn't void the others'.
    function test_eachFounderHasTheirOwnNumber() public {
        (address third, uint256 thirdKey) = makeAddrAndKey("third");
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        InstantLauncher.Founder[] memory founders = new InstantLauncher.Founder[](3);
        (founders[0], founders[1]) = (p.founders[0], p.founders[1]);
        founders[2] = InstantLauncher.Founder(third, 0, 0, 0);
        p.founders = founders;

        bytes[] memory signed = new bytes[](2);
        (signed[0], signed[1]) = (sign(p, partnerKey), sign(p, thirdKey));
        vm.prank(third);
        launcher.withdrawSignatures();
        vm.prank(issuer);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, signed);

        signed[1] = sign(p, thirdKey);
        vm.prank(issuer);
        launcher.launch{value: 1_000_000 ether}(p, signed);
    }

    function test_signaturesCanBeTakenBackWhilePaused() public {
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        bytes[] memory signed = signatures(p);
        vm.prank(owner);
        launcher.setPaused(true);
        vm.prank(partner);
        launcher.withdrawSignatures();
        vm.prank(owner);
        launcher.setPaused(false);
        vm.prank(issuer);
        vm.expectRevert(InstantLauncher.InvalidSignature.selector);
        launcher.launch{value: 1_000_000 ether}(p, signed);
    }

    /// Written out here on its own, the way a wallet builds it.
    function test_consentDigestIsStandardTypedData() public {
        // A number other than 0, so that leaving it out would show.
        for (uint256 i; i < 3; ++i) {
            vm.prank(partner);
            launcher.withdrawSignatures();
        }
        InstantLauncher.LaunchParams memory p = fullParams(MON);
        bytes32 founderType =
            keccak256("Founder(address wallet,uint128 amount,uint32 lockFor,uint32 releaseOver)");
        bytes32 shareType = keccak256("FeeShare(address recipient,uint16 bps)");
        bytes memory founders;
        for (uint256 i; i < p.founders.length; ++i) {
            InstantLauncher.Founder memory f = p.founders[i];
            founders = abi.encodePacked(
                founders,
                keccak256(abi.encode(founderType, f.wallet, f.amount, f.lockFor, f.releaseOver))
            );
        }
        bytes memory shares;
        for (uint256 i; i < p.recipients.length; ++i) {
            shares = abi.encodePacked(
                shares,
                keccak256(abi.encode(shareType, p.recipients[i].recipient, p.recipients[i].bps))
            );
        }
        bytes32 structHash = keccak256(
            bytes.concat(
                abi.encode(
                    keccak256(
                        "Consent(address issuer,string name,string symbol,address pair,bytes32 salt,Founder[] founders,uint16 platformBps,uint16 poolBps,FeeShare[] recipients,uint256 deadline,uint256 nonce)FeeShare(address recipient,uint16 bps)Founder(address wallet,uint128 amount,uint32 lockFor,uint32 releaseOver)"
                    ),
                    issuer,
                    keccak256("Mossy"),
                    keccak256("MOSS"),
                    p.pair,
                    p.salt
                ),
                abi.encode(
                    keccak256(founders),
                    p.platformBps,
                    p.poolBps,
                    keccak256(shares),
                    p.deadline,
                    uint256(3)
                )
            )
        );
        bytes32 domain = keccak256(
            abi.encode(
                keccak256(
                    "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
                ),
                keccak256("Phosmo InstantLauncher"),
                keccak256("1"),
                block.chainid,
                address(launcher)
            )
        );
        assertEq(
            launcher.consentDigest(issuer, p, partner),
            keccak256(abi.encodePacked(hex"1901", domain, structHash))
        );
    }

    // -------------------------------------------------------------------------------------------
    // The owner

    function test_onlyTheOwnerSetsTerms() public {
        vm.startPrank(trader);
        vm.expectRevert(Ownable.Unauthorized.selector);
        launcher.setPair(MON, 1);
        vm.expectRevert(Ownable.Unauthorized.selector);
        launcher.setLaunchFee(1);
        vm.expectRevert(Ownable.Unauthorized.selector);
        launcher.setPlatformBps(1);
        vm.expectRevert(Ownable.Unauthorized.selector);
        launcher.setTreasury(trader);
        vm.expectRevert(Ownable.Unauthorized.selector);
        launcher.setPaused(true);
        vm.stopPrank();
    }

    function test_ownerPausesAndStopsPairs() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        vm.prank(owner);
        launcher.setPaused(true);
        expectRefused(p, InstantLauncher.Paused.selector);
        vm.prank(owner);
        launcher.setPaused(false);

        vm.prank(owner);
        launcher.setPair(MON, 0);
        expectRefused(p, InstantLauncher.PairNotAllowed.selector);
    }

    function test_ownerChangesTheTreasury() public {
        launch(basicParams(MON));
        address another = makeAddr("another treasury");
        vm.startPrank(owner);
        vm.expectRevert(InstantLauncher.InvalidConfig.selector);
        launcher.setTreasury(address(0));
        launcher.setTreasury(another);
        vm.stopPrank();
        launcher.withdrawFees(MON);
        assertEq(another.balance, launcher.launchFee());
        assertEq(treasury.balance, 0);
    }

    function test_launchFeeHasAMaximum() public {
        uint256 most = launcher.maxLaunchFee();
        vm.startPrank(owner);
        launcher.setLaunchFee(most);
        vm.expectRevert(InstantLauncher.LaunchFeeTooHigh.selector);
        launcher.setLaunchFee(most + 1);
        vm.stopPrank();
    }

    function test_refusesAConfigThatMakesNoSense() public {
        InstantLauncher.Config[11] memory bad;
        for (uint256 i; i < bad.length; ++i) {
            bad[i] = Launchpad.launcherConfig(owner, treasury);
        }
        bad[0].owner = address(0);
        bad[1].treasury = address(0);
        bad[2].founderCapBps = 10_000;
        bad[3].maxFounders = 0;
        bad[4].minLock = 0;
        bad[5].minLock = bad[5].maxLock + 1;
        bad[6].launchFee = bad[6].maxLaunchFee + 1;
        bad[7].founderCapBps = 10_001;
        bad[8].platformBps = bad[8].maxPlatformBps + 1;
        bad[9].maxPlatformBps = 10_000;
        bad[10].maxPlatformBps = 10_001;
        InstantLauncher.Pair[] memory pairs = Launchpad.pairs(usdc);
        for (uint256 i; i < bad.length; ++i) {
            bytes4 why = InstantLauncher.InvalidConfig.selector;
            if (i == 6) why = InstantLauncher.LaunchFeeTooHigh.selector;
            if (i == 8) why = InstantLauncher.PlatformBpsTooHigh.selector;
            vm.expectRevert(why);
            new InstantLauncher(manager, bad[i], pairs, Launchpad.hookConfig(), 0);
        }
    }

    /// Where the values above stop making no sense.
    function test_allowsAConfigAtItsLimits() public {
        InstantLauncher.Config memory config = Launchpad.launcherConfig(owner, treasury);
        config.founderCapBps = 9_999;
        config.maxPlatformBps = 9_999;
        config.maxFounders = 1;
        config.minLock = config.maxLock;
        config.launchFee = config.maxLaunchFee;
        // The first buy pays no more than any other: no sniper fee.
        PhosmoHook.Config memory hookConfig = Launchpad.hookConfig();
        hookConfig.firstBuyFee = hookConfig.tradingFee;
        launcher =
            Launchpad.deploy(address(this), manager, config, Launchpad.pairs(usdc), hookConfig);
        hook = launcher.hook();

        address token = launch(basicParams(MON));
        assertEq(hook.buyFee(token, trader), hookConfig.tradingFee);
    }

    function test_pausingLeavesLaunchedTokensAlone() public {
        address token = launchAndWait(MON);
        vm.startPrank(owner);
        launcher.setPaused(true);
        launcher.setPair(MON, 0);
        vm.stopPrank();
        uint256 bought = buyFor(trader, token, 100 ether);
        sell(trader, token, bought);
        hook.claim(token, issuer);
    }

    /// Any market cap the owner might set gives a price within 0.6%, never cheaper.
    function testFuzz_startPriceFollowsTheMarketCap(uint256 marketCap) public {
        marketCap = bound(marketCap, 100e6, 1e27);
        vm.prank(owner);
        launcher.setPair(MON, marketCap);
        (bool allowed, int24 startTick) = launcher.pairs(MON);
        assertTrue(allowed);
        assertEq(startTick % TICK_SPACING, 0);
        uint256 sqrtPrice = TickMath.getSqrtPriceAtTick(startTick);
        uint256 perUnit = sqrtPrice * sqrtPrice / (1 << 96) * 1e6 / (1 << 96);
        uint256 cap = TOKEN_SUPPLY * 1e6 / perUnit;
        assertApproxEqRel(cap, marketCap, 0.0065e18);
    }

    function test_onlyThePoolManagerCallsBack() public {
        // The addresses next to it, so that only the exact one passes.
        for (uint160 i; i < 2; ++i) {
            vm.prank(address(uint160(address(manager)) - 1 + 2 * i));
            vm.expectRevert(InstantLauncher.NotPoolManager.selector);
            launcher.unlockCallback("");
        }
    }

    /// Every launch opens and trades, whatever the founders and the owner pick.
    function testFuzz_launches(
        uint128 first,
        uint128 second,
        uint16 poolBps,
        uint16 platformBps,
        bool inUsdc
    ) public {
        setPlatformBps(bound(platformBps, 0, launcher.maxPlatformBps()));
        InstantLauncher.LaunchParams memory p = fullParams(inUsdc ? usdc : MON);
        p.founders[0].amount = uint128(bound(first, 1, TOKEN_SUPPLY / 10));
        p.founders[1].amount = uint128(bound(second, 1, TOKEN_SUPPLY / 10));
        uint16 rest = 10_000 - p.platformBps;
        p.poolBps = uint16(bound(poolBps, 0, rest - 2));
        p.recipients = new PhosmoHook.FeeShare[](2);
        p.recipients[0] = PhosmoHook.FeeShare(team, 1);
        p.recipients[1] = PhosmoHook.FeeShare(partner, rest - 1 - p.poolBps);
        address token = launch(p);

        uint256 bought = buyFor(trader, token, 10e6);
        assertGt(bought, 0);
        uint256 locked = uint256(p.founders[0].amount) + p.founders[1].amount;
        assertEq(ERC20(token).balanceOf(address(locks)), locked);

        // The shares come to the whole fee, and Phosmo gets its part of the 0.5% to the unit.
        uint256 shares = p.poolBps;
        PhosmoHook.FeeShare[] memory all = allRecipients(p);
        for (uint256 i; i < all.length; ++i) {
            shares += hook.feeShareOf(token, all[i].recipient);
        }
        assertEq(shares, 10_000);
        vm.roll(block.number + hook.sniperBlocks());
        uint256 before = hook.claimable(token, address(launcher));
        buyFor(trader, token, 1_000e6);
        uint256 got = hook.claimable(token, address(launcher)) - before;
        assertApproxEqAbs(got, 5e6 * uint256(p.platformBps) / 10_000, 1);
    }
}
