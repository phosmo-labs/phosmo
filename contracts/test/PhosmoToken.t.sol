// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";

import {Monad} from "../script/Monad.sol";
import {PhosmoToken, TOKEN_SUPPLY} from "../src/PhosmoToken.sol";

contract PhosmoTokenTest is Test {
    PhosmoToken internal token = new PhosmoToken("Mossy", "MOSS");

    function test_mintsTheWholeSupplyOnce() public view {
        assertEq(token.totalSupply(), 1_000_000_000 * 10 ** 18);
        assertEq(token.totalSupply(), TOKEN_SUPPLY);
        assertEq(token.balanceOf(address(this)), TOKEN_SUPPLY);
        assertEq(token.name(), "Mossy");
        assertEq(token.symbol(), "MOSS");
        assertEq(token.decimals(), 18);
    }

    function test_permit2NeedsAnApproval() public {
        address spender = Monad.PERMIT2;
        assertEq(token.allowance(address(this), spender), 0);

        vm.prank(spender);
        vm.expectRevert();
        token.transferFrom(address(this), spender, 1);

        // And it can be set and taken back like any other.
        token.approve(spender, 5);
        assertEq(token.allowance(address(this), spender), 5);
        token.approve(spender, 0);
        assertEq(token.allowance(address(this), spender), 0);
    }

    function testFuzz_transfersTakeNoFee(address to, uint256 amount) public {
        vm.assume(to != address(this));
        amount = bound(amount, 0, TOKEN_SUPPLY);
        assertTrue(token.transfer(to, amount));
        assertEq(token.balanceOf(to), amount);
        assertEq(token.balanceOf(address(this)), TOKEN_SUPPLY - amount);
    }
}
