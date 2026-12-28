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
        if (reenter) launcher.withdrawFees();
    }
}

contract InstantLauncherTest is PhosmoTest {
    using PoolMath for IPoolManager;

    /// Monad allows contracts of 128 KB, most other EVM chains only these sizes.
    function test_fitsOtherChainsToo() public view {
        assertLe(address(launcher).code.length, 24_576);
        assertLe(address(hook).code.length, 24_576);
        // With its arguments, a deployment is a little longer than its code.
        assertLe(type(InstantLauncher).creationCode.length, 49_152 - 2_048);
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
        launcher.withdrawFees();
        assertEq(treasury.balance, 2 * launcher.launchFee());
        assertEq(address(launcher).balance, 0);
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
        uint32[2][7] memory bad = [
            [uint32(7 days) - 1, 0],
            [uint32(180 days) + 1, 0],
            [uint32(7 days), uint32(90 days) + 1],
            [uint32(180 days) + 1, uint32(90 days) + 1],
            [uint32(0), 1],
            // With no tokens, any lock is an empty promise.
            [uint32(7 days), 0],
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

    function test_refusesWhenPriceOrFeeChanged() public {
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
        }
    }

    /// The refusals above are one step past each limit. The limits themselves are fine.
    function test_allowsEveryLimitExactly() public {
        InstantLauncher.LaunchParams memory p = basicParams(MON);
        p.deadline = block.timestamp;
        p.founders = new InstantLauncher.Founder[](launcher.maxFounders());
        uint256[] memory keys = new uint256[](p.founders.length);
        for (uint256 i; i < p.founders.length; ++i) {
            address wallet = issuer;
            if (i != 0) {
                (wallet, keys[i]) = makeAddrAndKey(string.concat("founder ", vm.toString(i)));
            }
            (uint32 lockFor, uint32 releaseOver) =
                i % 2 == 0 ? (uint32(7 days), uint32(90 days)) : (uint32(180 days), uint32(0));
            p.founders[i] = InstantLauncher.Founder(
                wallet, uint128(TOKEN_SUPPLY / 5 / p.founders.length), lockFor, releaseOver
            );
        }
        p.recipients = new PhosmoHook.FeeShare[](launcher.maxRecipients());
        for (uint256 i; i < p.recipients.length; ++i) {
            p.recipients[i] = PhosmoHook.FeeShare(p.founders[i].wallet, 500);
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
        for (uint256 i; i < 13; ++i) {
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
            if (i == 9) (p.poolBps, p.recipients[0].bps) = (5_001, 2_499);
            if (i == 10) p.recipients[2].recipient = trader;
            if (i == 11) (p.recipients[1].bps, p.recipients[2].bps) = (1_500, 1_000);
            if (i == 12) p.deadline += 1;
            vm.prank(issuer);
            vm.expectRevert(InstantLauncher.InvalidSignature.selector);
            launcher.launch{value: 1_000_000 ether}(p, signed);
        }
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

    /// Written out here on its own, the way a wallet builds it.
    function test_consentDigestIsStandardTypedData() public view {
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
                        "Consent(address issuer,string name,string symbol,address pair,bytes32 salt,Founder[] founders,uint16 poolBps,FeeShare[] recipients,uint256 deadline)FeeShare(address recipient,uint16 bps)Founder(address wallet,uint128 amount,uint32 lockFor,uint32 releaseOver)"
                    ),
                    issuer,
                    keccak256("Mossy"),
                    keccak256("MOSS"),
                    p.pair,
                    p.salt
                ),
                abi.encode(keccak256(founders), p.poolBps, keccak256(shares), p.deadline)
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
            launcher.consentDigest(issuer, p),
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
        launcher.withdrawFees();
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
        InstantLauncher.Config[8] memory bad;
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
        InstantLauncher.Pair[] memory pairs = Launchpad.pairs(usdc);
        for (uint256 i; i < bad.length; ++i) {
            vm.expectRevert(
                i == 6
                    ? InstantLauncher.LaunchFeeTooHigh.selector
                    : InstantLauncher.InvalidConfig.selector
            );
            new InstantLauncher(manager, bad[i], pairs, Launchpad.hookConfig(), 0);
        }
    }

    /// Where the values above stop making no sense.
    function test_allowsAConfigAtItsLimits() public {
        InstantLauncher.Config memory config = Launchpad.launcherConfig(owner, treasury);
        config.founderCapBps = 9_999;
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

    /// Every launch opens and trades, whatever the founders pick.
    function testFuzz_launches(uint128 first, uint128 second, uint16 poolBps, bool inUsdc) public {
        InstantLauncher.LaunchParams memory p = fullParams(inUsdc ? usdc : MON);
        p.founders[0].amount = uint128(bound(first, 1, TOKEN_SUPPLY / 10));
        p.founders[1].amount = uint128(bound(second, 1, TOKEN_SUPPLY / 10));
        p.poolBps = uint16(bound(poolBps, 0, 9_998));
        p.recipients = new PhosmoHook.FeeShare[](2);
        p.recipients[0] = PhosmoHook.FeeShare(team, 1);
        p.recipients[1] = PhosmoHook.FeeShare(partner, 9_999 - p.poolBps);
        address token = launch(p);

        uint256 bought = buyFor(trader, token, 10e6);
        assertGt(bought, 0);
        uint256 locked = uint256(p.founders[0].amount) + p.founders[1].amount;
        assertEq(ERC20(token).balanceOf(address(locks)), locked);
    }
}
