// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {VmSafe} from "forge-std/Vm.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";
import {Hooks} from "v4-core/libraries/Hooks.sol";

import {InstantLauncher} from "../src/InstantLauncher.sol";
import {PhosmoHook} from "../src/PhosmoHook.sol";

/// @title What a deployment is made of
/// @notice Every value that is fixed at deployment, in one place. They come from
/// docs/design/launch-rules.md and docs/design/contracts.md, and some are still to be tested, so
/// change them here before deploying. The tests run with the same values.
library Launchpad {
    VmSafe private constant vm = VmSafe(address(uint160(uint256(keccak256("hevm cheat code")))));

    /// The callbacks PhosmoHook takes part in, which v4 reads from the lowest 14 bits of its
    /// address. `PhosmoHook.permissions` says the same, and the constructor compares the two.
    uint160 internal constant HOOK_FLAGS = Hooks.BEFORE_INITIALIZE_FLAG
        | Hooks.BEFORE_ADD_LIQUIDITY_FLAG | Hooks.BEFORE_DONATE_FLAG | Hooks.BEFORE_SWAP_FLAG
        | Hooks.AFTER_SWAP_FLAG | Hooks.BEFORE_SWAP_RETURNS_DELTA_FLAG
        | Hooks.AFTER_SWAP_RETURNS_DELTA_FLAG;

    /// @notice The fees, for a chain that makes a block every 0.3 seconds, like Monad.
    function hookConfig() internal pure returns (PhosmoHook.Config memory) {
        return PhosmoHook.Config({
            tradingFee: 5_000, // 0.5%
            firstBuyFee: 990_000, // 99%
            sniperBlocks: 50, // about 15 seconds
            slowTicksPerBlock: 2, // 0.02%
            supportBlocks: 100, // about 30 seconds
            supportPart: 10_000, // 1% of what waits
            minSupportPart: 20 // 0.002% of the starting market cap: about 9 MON, $0.08
        });
    }

    function launcherConfig(address owner, address treasury)
        internal
        pure
        returns (InstantLauncher.Config memory)
    {
        return InstantLauncher.Config({
            owner: owner,
            treasury: treasury,
            launchFee: 115 ether, // $1 at $0.0087 per MON, 28 December 2026
            maxLaunchFee: 2_000 ether,
            // Of the trading fee: 0.1% of a trade is 20% of the 0.5% that `hookConfig` sets.
            platformBps: 2_000,
            maxPlatformBps: 3_000, // 0.15% of a trade
            founderCapBps: 2_000, // 20%
            maxFounders: 25,
            maxRecipients: 10,
            minLock: 7 days,
            maxLock: 180 days,
            maxRelease: 90 days
        });
    }

    /// @notice MON and USDC, each at a starting market cap of about $4,000.
    function pairs(address usdc) internal pure returns (InstantLauncher.Pair[] memory list) {
        list = new InstantLauncher.Pair[](2);
        list[0] = InstantLauncher.Pair({token: address(0), startMarketCap: 461_000 ether});
        list[1] = InstantLauncher.Pair({token: usdc, startMarketCap: 4_000e6});
    }

    /// @notice Deploys the launcher, which deploys the hook and the locks.
    /// @param deployer Whoever sends the transaction: the hook's address depends on it.
    function deploy(
        address deployer,
        IPoolManager poolManager,
        InstantLauncher.Config memory config,
        InstantLauncher.Pair[] memory pairs_,
        PhosmoHook.Config memory hookConfig_
    ) internal returns (InstantLauncher) {
        address launcher = vm.computeCreateAddress(deployer, vm.getNonce(deployer));
        bytes32 salt = mineHookSalt(launcher, poolManager, hookConfig_);
        return new InstantLauncher(poolManager, config, pairs_, hookConfig_, salt);
    }

    /// @notice A salt that gives the hook an address with exactly `HOOK_FLAGS`. About 16,000 tries.
    function mineHookSalt(
        address launcher,
        IPoolManager poolManager,
        PhosmoHook.Config memory hookConfig_
    ) internal pure returns (bytes32) {
        bytes32 codeHash = keccak256(
            abi.encodePacked(type(PhosmoHook).creationCode, abi.encode(poolManager, hookConfig_))
        );
        bytes memory data = abi.encodePacked(bytes1(0xff), launcher, bytes32(0), codeHash);
        for (uint256 salt;; ++salt) {
            // Writes the salt behind the first 21 bytes. A new copy for every try would, with bad
            // luck, need more memory than Monad allows.
            assembly ("memory-safe") {
                mstore(add(data, 53), salt)
            }
            uint160 hook = uint160(uint256(keccak256(data)));
            if (hook & Hooks.ALL_HOOK_MASK == HOOK_FLAGS) return bytes32(salt);
        }
        revert();
    }
}
