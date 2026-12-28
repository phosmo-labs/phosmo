// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {FixedPointMathLib} from "solady/utils/FixedPointMathLib.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {SafeCast} from "v4-core/libraries/SafeCast.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";

/// @dev Positions in every Phosmo pool start and end at multiples of this, about 0.6% apart.
int24 constant TICK_SPACING = 60;

/// @title Reads a v4 pool's state, and turns amounts into liquidity
/// @dev v4-core has libraries for this, but they pull in files that aren't MIT.
library PoolMath {
    using SafeCast for uint256;

    /// @dev Where the PoolManager keeps its `_pools` mapping, and where a pool keeps `liquidity`.
    uint256 internal constant POOLS_SLOT = 6;
    uint256 internal constant LIQUIDITY_OFFSET = 3;

    uint256 internal constant Q96 = 1 << 96;

    function tickOf(IPoolManager manager, PoolKey memory key) internal view returns (int24 tick) {
        (, tick) = priceOf(manager, key);
    }

    function priceOf(IPoolManager manager, PoolKey memory key)
        internal
        view
        returns (uint160 sqrtPriceX96, int24 tick)
    {
        // slot0, from the lowest bit: 160 bits of price, 24 of tick, then fees.
        uint256 slot0 = uint256(manager.extsload(_stateSlot(key)));
        // Cutting off the rest is the point.
        // forge-lint: disable-start(unsafe-typecast)
        sqrtPriceX96 = uint160(slot0);
        tick = int24(uint24(slot0 >> 160));
        // forge-lint: disable-end(unsafe-typecast)
    }

    /// @notice The liquidity in use at the current price.
    function liquidityOf(IPoolManager manager, PoolKey memory key) internal view returns (uint128) {
        bytes32 slot = bytes32(uint256(_stateSlot(key)) + LIQUIDITY_OFFSET);
        return uint128(uint256(manager.extsload(slot)));
    }

    /// @notice Whether a token's price has fallen under the start, to where nothing is left to
    /// trade against.
    function isOutOfLiquidity(IPoolManager manager, PoolKey memory key, int24 startTick)
        internal
        view
        returns (bool)
    {
        return tickOf(manager, key) > startTick && liquidityOf(manager, key) == 0;
    }

    /// @notice The most liquidity that `amount` of `currency0`, the pair token, pays for in a range
    /// above the current tick.
    function liquidityForPair(int24 tickLower, int24 tickUpper, uint256 amount)
        internal
        pure
        returns (uint128)
    {
        uint256 lower = TickMath.getSqrtPriceAtTick(tickLower);
        uint256 upper = TickMath.getSqrtPriceAtTick(tickUpper);
        uint256 product = FixedPointMathLib.fullMulDiv(lower, upper, Q96);
        return FixedPointMathLib.fullMulDiv(amount, product, upper - lower).toUint128();
    }

    /// @notice The most liquidity that `amount` of `currency1`, the launched token, pays for in a
    /// range at or below the current tick.
    function liquidityForToken(int24 tickLower, int24 tickUpper, uint256 amount)
        internal
        pure
        returns (uint128)
    {
        uint256 lower = TickMath.getSqrtPriceAtTick(tickLower);
        uint256 upper = TickMath.getSqrtPriceAtTick(tickUpper);
        return FixedPointMathLib.fullMulDiv(amount, Q96, upper - lower).toUint128();
    }

    /// @notice The tick at which `supply` launched tokens are worth `marketCap` of the pair token,
    /// rounded so that a position can end there: the token starts up to 0.6% dearer, never cheaper.
    function startTickFor(uint256 marketCap, uint256 supply) internal pure returns (int24) {
        uint256 priceX192 = FixedPointMathLib.fullMulDiv(supply, 1 << 192, marketCap);
        return roundDown(TickMath.getTickAtSqrtPrice(FixedPointMathLib.sqrt(priceX192).toUint160()));
    }

    /// @notice What `amount` launched tokens are worth in the pair token at `tick`, rounded down.
    function worthInPair(uint256 amount, int24 tick) internal pure returns (uint256) {
        uint256 sqrtPrice = TickMath.getSqrtPriceAtTick(tick);
        return FixedPointMathLib.fullMulDiv(
            FixedPointMathLib.fullMulDiv(amount, Q96, sqrtPrice), Q96, sqrtPrice
        );
    }

    /// @notice The nearest tick at or below `tick` where a position can start or end.
    function roundDown(int24 tick) internal pure returns (int24) {
        // Losing the remainder is the point.
        // forge-lint: disable-next-line(divide-before-multiply)
        int24 rounded = tick / TICK_SPACING * TICK_SPACING;
        return tick < rounded ? rounded - TICK_SPACING : rounded;
    }

    function _stateSlot(PoolKey memory key) private pure returns (bytes32) {
        return keccak256(abi.encode(keccak256(abi.encode(key)), POOLS_SLOT));
    }
}
