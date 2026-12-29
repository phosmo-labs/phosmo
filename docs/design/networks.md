# Networks after Monad

**Status:** a comparison, checked 29 December 2026. Nothing is decided. The proposal: open on Monad first, then Base, then BNB Chain or Robinhood Chain. Solana comes last, as a product of its own.

The figures age quickly, so look them up again before deciding ("How it was checked").

## Comparison

"Trading" is the volume on the network's exchanges, "Launchpads" the fees people paid on launchpads, both over 30 days. "Auction" says whether Uniswap's current auction factory is there; where it is missing, anyone can deploy the same code, as on Monad ([launch-rules.md](launch-rules.md), "Monad support"). "USDC" means issued there by Circle.

| Network         | Trading | Launchpads | Block | Uniswap v4 | Auction | USDC | In the way                                        |
| --------------- | ------- | ---------- | ----- | ---------- | ------- | ---- | ------------------------------------------------- |
| Monad           | $1.0B   | $5,600     | 0.3 s | yes        | no      | yes  | nothing, the contracts are built for it           |
| **Base**        | $31.3B  | $0.9M      | 0.2 s | yes        | yes     | yes  | nothing found                                     |
| BNB Chain       | $22.0B  | $16.5M     | 0.5 s | yes        | no      | no   | no USDC from Circle                               |
| Robinhood Chain | $9.2B   | $3.2M      | 0.1 s | yes        | yes     | no   | the block counter                                 |
| Ethereum        | $44.1B  | $245,000   | 12 s  | yes        | yes     | yes  | slow blocks                                       |
| Elysium         | $1.0B   | $5.2M      | 0.2 s | yes        | no      | no   | the block counter; seven weeks old                |
| HyperEVM        | ~$3B    | $137       | 1 s   | yes        | no      | yes  | hardly any launches                               |
| Arbitrum        | $4.9B   | $358       | 0.3 s | yes        | yes     | yes  | the block counter; hardly any launches            |
| Polygon         | $4.3B   | $1,400     | 1.5 s | yes        | no      | yes  | hardly any launches                               |
| Avalanche       | $1.3B   | $359       | 1.2 s | yes        | yes     | yes  | hardly any launches                               |
| X Layer         | $0.8B   | $85,000    | 1 s   | yes        | yes     | yes  | small                                             |
| Arc             | $0.7B   | $61,000    | 0.5 s | yes        | yes     | yes  | small; gas is paid in USDC, not in a coin         |
| Ink             | $0.6B   | $206,000   | 1 s   | yes        | yes     | yes  | small                                             |
| OP Mainnet      | $0.5B   | $23        | 2 s   | yes        | no      | yes  | hardly any launches                               |
| Unichain        | $0.5B   | $10        | 1 s   | yes        | yes     | yes  | hardly any launches                               |
| Ronin           | $11M    | none       | 2 s   | **no**     | no      | no   | no Uniswap v4                                     |
| MegaETH         | $4M     | none       | 1 s   | yes        | no      | no   | almost no trading                                 |
| Tempo           | $4M     | none       | 0.5 s | yes        | no      | no   | almost no trading                                 |
| Soneium         | $3M     | none       | 2 s   | yes        | no      | no   | almost no trading                                 |
| Solana          | $38.6B  | $36.0M     |       | not EVM    |         | yes  | other technology: new contracts, wallets, indexer |
| Sui             | $0.6B   | $1,700     |       | not EVM    |         | yes  | the same as Solana, for far less activity         |

HyperEVM's figure leaves out the order books of Hyperliquid's own exchange, which are not on the EVM. With them it is $11.8B.

Also looked up, by trading and launchpad fees only, and left out of the table because launchpads earn next to nothing there:

- **EVM, with Uniswap v4:** Celo ($73M of trading), World Chain ($6M), Zora (under $1M).
- **EVM, not on Uniswap's v4 list:** Sei ($191M), Plasma ($96M), Sonic ($33M), Berachain ($23M), Linea ($17M), Abstract ($1M).
- **Other technology:** Tron ($2.2B, but only $6,100 in launchpad fees; it runs a variant of the EVM, without Uniswap v4), Starknet ($0.7B), TON ($112M), Aptos ($76M).

## How they rank

1. **Base** fits best. Its trading has been steady, between $21B and $33B in each month of the second half of 2026, launchpads there earn about 150 times what they do on Monad, and nothing found speaks against running the contracts there with new settings.
2. **BNB Chain or Robinhood Chain**, whichever looks better by then.
   - BNB Chain has the most launchpad fees of all EVM networks, but nearly all on one platform, and a part of them are taxes that tokens charge on their own trades.
   - Robinhood Chain opened in July 2026 and is falling: $54B of trading in September, $8B in December so far. It also needs the block counter fixed.
3. **Ethereum** suits auctions better than instant launches. The contracts and USDC are no obstacle, but its blocks are (below). Gas is low today, about $0.10 for a launch, but it swings: at 5 gwei the same launch costs about $12, on top of our $1.
4. **Watch:** Elysium, whose launchpad fees had fallen sharply by the last week, and HyperEVM, which has the traders but no launches.
5. **Not now:** the rest of the EVM list. MegaETH's trading fell from $97M in March to $4M, Soneium's from $186M in June 2025 to $3M, Ronin's from $97M to $11M.
6. **Solana**, last. It is the largest launchpad market of all, though its trading has fallen from $121B in December 2025 to about $39B in the last 30 days. Nothing of our contracts can be reused.
7. **Sui**: the same work as Solana for a market that shrank from $7.9B in June 2025 to $0.6B.

## What the contracts need

- **The block counter.** On networks built with Arbitrum's technology, a contract that reads `block.number` gets the count of the network below. On Robinhood Chain and Arbitrum that is Ethereum's: the sniper fee's 50 blocks would last about 10 minutes, and every buy within 12 seconds would pay the same fee. On Elysium it is HyperEVM's, with a block a second. The network's own count comes from `ArbSys(100).arbBlockNumber()`. `PhosmoHook` counts blocks for the sniper fee, the slow price and `addSupport`, so a fix changes the hook and belongs before the audit.
- **Block times.** The counts are set per deployment. For the same 15 seconds, the sniper fee needs 75 blocks on Base, 33 on BNB Chain and 15 on HyperEVM. On Ethereum 15 seconds are one or two blocks, so it would have to run for minutes to fall in steps. The slow price's rise and the wait between two `addSupport` calls are counted in blocks too.
- **Contract size.** Most networks allow 24,576 bytes per contract and 49,152 for deploying one. The launcher's deployment takes 48,144, so there is almost no room for more. Of the networks above, only Monad, Robinhood Chain and MegaETH allowed larger contracts.
- **Uniswap v4.** Its licence allows anyone to deploy it only from 15 June 2027, or earlier if Uniswap says so. Until then Ronin has to wait for Uniswap.
- **Pair tokens.** Allow the native token and Circle's USDC only. Where Circle issues none, start with the native token: what goes by "USDC" there is another contract. Robinhood Chain's main stablecoin is USDG.

## How it was checked

- **Trading and launchpad fees:** DefiLlama's API, by network, over 30 days. It misses platforms it doesn't track, so a small figure is a hint, not a proof.
- **Uniswap v4 and the auction factory:** Uniswap's [v4](https://developers.uniswap.org/docs/protocols/v4/deployments) and [auction](https://developers.uniswap.org/docs/liquidity/liquidity-launchpad/deployments) lists, and a look at the factory's address on every EVM network above.
- **USDC:** [Circle's list](https://developers.circle.com/stablecoins/usdc-contract-addresses).
- **Block times, `block.number` and size limits:** measured with read-only calls to each network's public RPC. `eth_call` without a recipient runs its data as a deployment, so a few bytes return `block.number` or try out a contract size. Arbitrum's docs [describe the counter](https://docs.arbitrum.io/build-decentralized-apps/arbitrum-vs-ethereum/block-numbers-and-time).

**Not verified:** our contracts themselves on any network but Monad. Each needs the fork tests there before anything is deployed.
