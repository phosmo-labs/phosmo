// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";
import {FixedPointMathLib} from "solady/utils/FixedPointMathLib.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";

import {PoolMath, TICK_SPACING} from "../src/PoolMath.sol";

/// @dev The hook's tests use these functions on whole pools, where a small mistake can hide.
contract PoolMathTest is Test {
    uint256 internal constant Q96 = 1 << 96;
    int24 internal constant FURTHEST = 300_000;

    /// The most liquidity the amount pays for: this much is affordable, one more isn't.
    function testFuzz_liquidityForToken(int24 a, int24 b, uint256 amount) public pure {
        (int24 lower, int24 upper) = _range(a, b);
        amount = bound(amount, 1e6, 1e27);
        uint256 liquidity = PoolMath.liquidityForToken(lower, upper, amount);
        assertLe(_tokensFor(lower, upper, liquidity), amount);
        assertGt(_tokensFor(lower, upper, liquidity + 1), amount);
    }

    function testFuzz_liquidityForPair(int24 a, int24 b, uint256 amount) public pure {
        (int24 lower, int24 upper) = _range(a, b);
        amount = bound(amount, 1e6, 1e27);
        uint256 liquidity = PoolMath.liquidityForPair(lower, upper, amount);
        // Two divisions round here, so allow a trillionth.
        assertLe(_pairFor(lower, upper, liquidity), amount);
        assertGe(_pairFor(lower, upper, liquidity + liquidity / 1e12 + 1e6), amount);
    }

    /// The token starts at the wanted market cap or up to one tick spacing (0.6%) above it.
    function testFuzz_startTickFor(uint256 marketCap) public pure {
        uint256 supply = 1e27;
        marketCap = bound(marketCap, 1e9, 1e30);
        int24 tick = PoolMath.startTickFor(marketCap, supply);
        assertEq(tick % TICK_SPACING, 0);
        assertGe(_marketCapAt(tick, supply), marketCap - marketCap / 1e6 - 1);
        assertLe(_marketCapAt(tick + TICK_SPACING, supply), marketCap + marketCap / 1e6 + 1);
    }

    function test_roundsDown() public pure {
        assertEq(PoolMath.roundDown(0), 0);
        assertEq(PoolMath.roundDown(59), 0);
        assertEq(PoolMath.roundDown(60), 60);
        assertEq(PoolMath.roundDown(-1), -60);
        assertEq(PoolMath.roundDown(-60), -60);
        assertEq(PoolMath.roundDown(-61), -120);
    }

    function _range(int24 a, int24 b) private pure returns (int24 lower, int24 upper) {
        lower = int24(bound(a, -FURTHEST, FURTHEST - 1));
        upper = int24(bound(b, lower + 1, FURTHEST));
    }

    function _tokensFor(int24 lower, int24 upper, uint256 liquidity)
        private
        pure
        returns (uint256)
    {
        uint256 width = uint256(TickMath.getSqrtPriceAtTick(upper))
            - uint256(TickMath.getSqrtPriceAtTick(lower));
        return FixedPointMathLib.fullMulDivUp(liquidity, width, Q96);
    }

    function _pairFor(int24 lower, int24 upper, uint256 liquidity) private pure returns (uint256) {
        uint256 low = TickMath.getSqrtPriceAtTick(lower);
        uint256 high = TickMath.getSqrtPriceAtTick(upper);
        return FixedPointMathLib.fullMulDiv(liquidity * Q96, high - low, high) / low;
    }

    function _marketCapAt(int24 tick, uint256 supply) private pure returns (uint256) {
        uint256 sqrtPrice = TickMath.getSqrtPriceAtTick(tick);
        return FixedPointMathLib.fullMulDiv(
            FixedPointMathLib.fullMulDiv(supply, Q96, sqrtPrice), Q96, sqrtPrice
        );
    }
}
