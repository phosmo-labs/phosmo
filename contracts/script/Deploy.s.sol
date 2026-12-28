// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Script} from "forge-std/Script.sol";
import {console} from "forge-std/console.sol";
import {IPoolManager} from "v4-core/interfaces/IPoolManager.sol";

import {InstantLauncher} from "../src/InstantLauncher.sol";
import {Launchpad} from "./Launchpad.sol";
import {Monad} from "./Monad.sol";

/// @notice Deploys the instant launch contracts. README.md has the command. Without `--broadcast`
/// it only simulates.
contract Deploy is Script {
    error UnknownChain();

    function run() external returns (InstantLauncher launcher) {
        Monad.Addresses memory chain;
        if (block.chainid == Monad.MAINNET) chain = Monad.mainnet();
        else if (block.chainid == Monad.TESTNET) chain = Monad.testnet();
        else revert UnknownChain();

        vm.startBroadcast();
        // The sender the command chose, which `startBroadcast` makes the origin.
        (, address deployer,) = vm.readCallers();
        launcher = Launchpad.deploy(
            deployer,
            IPoolManager(chain.poolManager),
            Launchpad.launcherConfig(
                vm.envAddress("PHOSMO_OWNER"), vm.envAddress("PHOSMO_TREASURY")
            ),
            Launchpad.pairs(chain.usdc),
            Launchpad.hookConfig()
        );
        vm.stopBroadcast();

        console.log("InstantLauncher", address(launcher));
        console.log("PhosmoHook     ", address(launcher.hook()));
        console.log("FounderLocks   ", address(launcher.locks()));
    }
}
