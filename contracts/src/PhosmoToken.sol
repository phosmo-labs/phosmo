// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {ERC20} from "solady/tokens/ERC20.sol";

/// @dev Every launch's supply: 1 billion tokens with 18 decimals.
uint256 constant TOKEN_SUPPLY = 1_000_000_000e18;

/// @title A token launched on Phosmo
/// @notice A plain ERC-20 with a fixed supply. It has no owner, and nobody can mint, tax, pause or
/// block anything after the constructor has run.
contract PhosmoToken is ERC20 {
    string private _name;
    string private _symbol;

    /// @dev The launcher that creates the token receives the whole supply and places it.
    constructor(string memory name_, string memory symbol_) {
        _name = name_;
        _symbol = symbol_;
        _mint(msg.sender, TOKEN_SUPPLY);
    }

    function name() public view override returns (string memory) {
        return _name;
    }

    function symbol() public view override returns (string memory) {
        return _symbol;
    }

    /// @dev Solady lets Permit2 spend every holder's tokens by default. A holder approves it
    /// here like any other spender, so an allowance always means what the holder set.
    function _givePermit2InfiniteAllowance() internal pure override returns (bool) {
        return false;
    }
}
