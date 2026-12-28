// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {IUnlockCallback} from "v4-core/interfaces/callback/IUnlockCallback.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";
import {BalanceDelta} from "v4-core/types/BalanceDelta.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";

/// @notice Pushes the price down to a tick and back up in one transaction, without owning a token:
/// v4 settles only at the end, so nothing but the fees is ever paid.
contract Dipper is IUnlockCallback {
    IPoolManager internal immutable manager;

    constructor(IPoolManager manager_) payable {
        manager = manager_;
    }

    function dip(PoolKey memory key, int24 tick) external {
        manager.unlock(abi.encode(key, tick));
    }

    function unlockCallback(bytes calldata data) external returns (bytes memory) {
        (PoolKey memory key, int24 tick) = abi.decode(data, (PoolKey, int24));
        BalanceDelta down = manager.swap(
            key, IPoolManager.SwapParams(false, -1e30, TickMath.getSqrtPriceAtTick(tick)), ""
        );
        BalanceDelta up = manager.swap(
            key,
            IPoolManager.SwapParams(true, -int256(down.amount1()), TickMath.MIN_SQRT_PRICE + 1),
            ""
        );
        manager.settle{value: uint256(-(int256(down.amount0()) + up.amount0()))}();
        return "";
    }
}
