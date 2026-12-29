// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {ERC20} from "solady/tokens/ERC20.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {Currency} from "v4-core/types/Currency.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";

import {Monad} from "../../script/Monad.sol";
import {InstantLauncher} from "../../src/InstantLauncher.sol";
import {PhosmoHook} from "../../src/PhosmoHook.sol";
import {PhosmoTest} from "../utils/PhosmoTest.sol";

interface IUniversalRouter {
    function execute(bytes calldata commands, bytes[] calldata inputs, uint256 deadline)
        external
        payable;
}

interface IPermit2 {
    function approve(address token, address spender, uint160 amount, uint48 expiration) external;
}

interface IQuoter {
    struct QuoteExactSingleParams {
        PoolKey poolKey;
        bool zeroForOne;
        uint128 exactAmount;
        bytes hookData;
    }

    function quoteExactInputSingle(QuoteExactSingleParams memory params)
        external
        returns (uint256 amountOut, uint256 gasEstimate);

    function quoteExactOutputSingle(QuoteExactSingleParams memory params)
        external
        returns (uint256 amountIn, uint256 gasEstimate);
}

/// @notice Launches on a copy of a live network and trades through Uniswap's own router, as the
/// app will. It only reads from the network; nothing is sent. README.md has the commands: the
/// network is the one Foundry was started with, so that it runs Monad's own EVM.
contract MonadForkTest is PhosmoTest {
    struct SingleParams {
        PoolKey poolKey;
        bool zeroForOne;
        uint128 amount;
        uint128 limit;
        uint256 minHopPriceX36;
        bytes hookData;
    }

    // v4-periphery's Actions, and the Universal Router's command for a v4 swap.
    uint8 internal constant SWAP_EXACT_IN_SINGLE = 0x06;
    uint8 internal constant SWAP_EXACT_OUT_SINGLE = 0x08;
    uint8 internal constant SETTLE_ALL = 0x0c;
    uint8 internal constant TAKE_ALL = 0x0f;
    bytes internal constant V4_SWAP = hex"10";

    IUniversalRouter internal universalRouter;
    IQuoter internal quoter;

    function setUp() public override {
        Monad.Addresses memory chain =
            block.chainid == Monad.TESTNET ? Monad.testnet() : Monad.mainnet();
        manager = IPoolManager(chain.poolManager);
        universalRouter = IUniversalRouter(chain.universalRouter);
        quoter = IQuoter(chain.quoter);
        usdc = chain.usdc;
        deployPhosmo();
    }

    /// @dev Writes the balance where Circle's contract keeps it. `deal` would search for the slot,
    /// one slow network read at a time.
    function giveUsdc(address who, uint256 amount) internal override {
        vm.store(usdc, keccak256(abi.encode(who, uint256(9))), bytes32(amount));
        assertEq(ERC20(usdc).balanceOf(who), amount);
    }

    /// Everything a token goes through, with the real PoolManager, router, quoter and USDC.
    function checkLife(address pair) internal {
        uint256 fees = heldFees(pair);
        assertEq(fees, 0, "a new hook holds nothing");
        address token = launch(fullParams(pair));
        for (uint256 i; i < 2; ++i) {
            vm.startPrank(trader);
            address erc20 = [usdc, token][i];
            ERC20(erc20).approve(Monad.PERMIT2, type(uint256).max);
            IPermit2(Monad.PERMIT2)
                .approve(erc20, address(universalRouter), type(uint160).max, type(uint48).max);
            vm.stopPrank();
        }

        // In the launch block, 99% of a buy is fee.
        uint256 spend = starting(pair) / 100;
        uint256 sniped = checkSwap(token, true, true, spend);
        vm.roll(block.number + 50);
        uint256 bought = checkSwap(token, true, true, spend);
        assertGt(bought, 95 * sniped);
        assertEq(heldFees(pair), feesOn(token));

        // The other three ways to trade.
        checkSwap(token, true, false, bought);
        checkSwap(token, false, true, bought);
        checkSwap(token, false, false, spend / 4);

        // Push the price up and leave it there, then lock the pool's share.
        checkSwap(token, true, true, starting(pair) / 5);
        // Only as far as needed: Foundry reads a block hash from the network for every block.
        vm.roll(hook.poolOf(token).openBlock + hook.supportBlocks());
        uint256 part = nextPart(token);
        assertGt(part, spend * 98 / 10_000);
        assertApproxEqAbs(hook.addSupport(token), part, 2);

        uint256 before = pairBalance(pair, team);
        assertEq(hook.claim(token, team), pairBalance(pair, team) - before);
        assertEq(hook.claim(token, issuer) > 0, true);
        assertEq(hook.claim(token, partner) > 0, true);
        checkPhosmosShare(token, pair);
        // Only what still waits to become support is left, but for a rounding.
        assertApproxEqAbs(heldFees(pair), hook.poolOf(token).pendingSupport, 4e6);

        vm.warp(block.timestamp + 30 days);
        assertEq(locks.claim(token, partner), 20_000_000e18);
        checkSwap(token, false, true, ERC20(token).balanceOf(trader));
    }

    /// The real PoolManager pays the launcher, which passes it on.
    function checkPhosmosShare(address token, address pair) internal {
        uint256 kept = pairBalance(pair, address(launcher));
        assertEq(kept, pair == MON ? launcher.launchFee() : 0);
        uint256 share = hook.claim(token, address(launcher));
        assertGt(share, 0);
        uint256 before = pairBalance(pair, treasury);
        launcher.withdrawFees(pair);
        assertEq(pairBalance(pair, treasury) - before, kept + share);
        assertEq(pairBalance(pair, address(launcher)), 0);
    }

    function feesOn(address token) internal view returns (uint256) {
        PhosmoHook.Pool memory pool = hook.poolOf(token);
        return uint256(pool.pendingSupport) + pool.recipientFees;
    }

    /// Asks Uniswap's quoter, trades through its router with that as the limit, and checks that
    /// the trader paid and got exactly what was quoted.
    /// @return quoted The amount that wasn't fixed.
    function checkSwap(address token, bool buy, bool fixesIn, uint256 amount)
        internal
        returns (uint256 quoted)
    {
        PoolKey memory key = hook.poolKey(token);
        quoted = quote(IQuoter.QuoteExactSingleParams(key, buy, uint128(amount), ""), fixesIn);
        SingleParams memory swap = SingleParams(key, buy, uint128(amount), uint128(quoted), 0, "");
        (uint256 paid, uint256 got) = fixesIn ? (amount, quoted) : (quoted, amount);

        address pair = Currency.unwrap(key.currency0);
        uint256 pairBefore = pairBalance(pair, trader);
        uint256 tokensBefore = ERC20(token).balanceOf(trader);
        swapThroughRouter(swap, fixesIn, paid, got);
        if (buy) {
            assertEq(pairBefore - pairBalance(pair, trader), paid);
            assertEq(ERC20(token).balanceOf(trader) - tokensBefore, got);
        } else {
            assertEq(tokensBefore - ERC20(token).balanceOf(trader), paid);
            assertEq(pairBalance(pair, trader) - pairBefore, got);
        }
    }

    function quote(IQuoter.QuoteExactSingleParams memory ask, bool fixesIn)
        internal
        returns (uint256 amount)
    {
        if (fixesIn) (amount,) = quoter.quoteExactInputSingle(ask);
        else (amount,) = quoter.quoteExactOutputSingle(ask);
    }

    /// @dev One v4 swap, then pay all that is owed and take all that is due.
    function swapThroughRouter(SingleParams memory swap, bool fixesIn, uint256 paid, uint256 got)
        internal
    {
        (Currency input, Currency output) = (swap.poolKey.currency0, swap.poolKey.currency1);
        if (!swap.zeroForOne) (input, output) = (output, input);
        bytes[] memory params = new bytes[](3);
        params[0] = abi.encode(swap);
        params[1] = abi.encode(input, paid);
        params[2] = abi.encode(output, got);
        uint8 action = fixesIn ? SWAP_EXACT_IN_SINGLE : SWAP_EXACT_OUT_SINGLE;
        bytes[] memory inputs = new bytes[](1);
        inputs[0] = abi.encode(abi.encodePacked(action, SETTLE_ALL, TAKE_ALL), params);
        vm.prank(trader);
        universalRouter.execute{value: input.isAddressZero() ? paid : 0}(
            V4_SWAP, inputs, block.timestamp
        );
    }

    function test_tokenInMon() public {
        checkLife(MON);
    }

    function test_tokenInUsdc() public {
        checkLife(usdc);
    }

    function test_usdcIsWhatWeExpect() public view {
        assertEq(ERC20(usdc).symbol(), "USDC");
        assertEq(ERC20(usdc).decimals(), 6);
    }
}
