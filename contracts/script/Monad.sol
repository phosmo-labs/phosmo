// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

/// @title The contracts we use on Monad
/// @dev From docs/design/launch-rules.md, "Monad support".
library Monad {
    struct Addresses {
        address poolManager;
        address quoter;
        address universalRouter;
        address usdc;
    }

    uint256 internal constant MAINNET = 143;
    uint256 internal constant TESTNET = 10143;
    address internal constant PERMIT2 = 0x000000000022D473030F116dDEE9F6B43aC78BA3;

    function mainnet() internal pure returns (Addresses memory) {
        return Addresses({
            poolManager: 0x188d586Ddcf52439676Ca21A244753fA19F9Ea8e,
            quoter: 0xa222Dd357A9076d1091Ed6Aa2e16C9742dD26891,
            universalRouter: 0xFdf682F51FE81Aa4898F0AE2163d8A55c127fbC7,
            usdc: 0x754704Bc059F8C67012fEd69BC8A327a5aafb603
        });
    }

    function testnet() internal pure returns (Addresses memory) {
        return Addresses({
            poolManager: 0x451D64ab3b650040d2aE1886602b97ed6eDc643d,
            quoter: 0x869834d127b230283fe63E0d0A9bEB67216a94C7,
            universalRouter: 0x1b7bFCd2870329B987191910D85c22C7287f3c22,
            usdc: 0x534b2f3A21130d7a60830c2Df862319e593943A3
        });
    }
}
