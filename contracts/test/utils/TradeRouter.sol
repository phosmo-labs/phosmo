// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {IUnlockCallback} from "v4-core/interfaces/callback/IUnlockCallback.sol";
import {TickMath} from "v4-core/libraries/TickMath.sol";
import {BalanceDelta} from "v4-core/types/BalanceDelta.sol";
import {Currency} from "v4-core/types/Currency.sol";
import {PoolKey} from "v4-core/types/PoolKey.sol";

/// @notice The least a v4 router does: swap, pay what is owed, pass on what is received. Unused
/// MON goes back to the trader.
contract TradeRouter is IUnlockCallback {
    IPoolManager internal immutable manager;

    constructor(IPoolManager manager_) {
        manager = manager_;
    }

    /// @param amount As v4 has it: negative fixes what goes in, positive what comes out.
    function trade(PoolKey memory key, bool buy, int256 amount)
        external
        payable
        returns (BalanceDelta)
    {
        return trade(
            key, buy, amount, buy ? TickMath.MIN_SQRT_PRICE + 1 : TickMath.MAX_SQRT_PRICE - 1
        );
    }

    function trade(PoolKey memory key, bool buy, int256 amount, uint160 limit)
        public
        payable
        returns (BalanceDelta delta)
    {
        IPoolManager.SwapParams memory params = IPoolManager.SwapParams(buy, amount, limit);
        delta = abi.decode(manager.unlock(abi.encode(key, params, msg.sender)), (BalanceDelta));
        if (address(this).balance != 0) SafeTransferLib.safeTransferAllETH(msg.sender);
    }

    function unlockCallback(bytes calldata data) external returns (bytes memory) {
        (PoolKey memory key, IPoolManager.SwapParams memory params, address trader) =
            abi.decode(data, (PoolKey, IPoolManager.SwapParams, address));
        BalanceDelta delta = manager.swap(key, params, "");
        _settle(key.currency0, delta.amount0(), trader);
        _settle(key.currency1, delta.amount1(), trader);
        return abi.encode(delta);
    }

    function _settle(Currency currency, int128 amount, address trader) internal {
        if (amount > 0) {
            manager.take(currency, trader, uint128(amount));
        } else if (amount < 0) {
            uint256 owed = uint128(-amount);
            if (currency.isAddressZero()) {
                manager.settle{value: owed}();
            } else {
                manager.sync(currency);
                SafeTransferLib.safeTransferFrom(
                    Currency.unwrap(currency), trader, address(manager), owed
                );
                manager.settle();
            }
        }
    }

    receive() external payable {}
}
