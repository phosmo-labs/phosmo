# Launch rules (v1)

**Status:** the three rules below were decided 22 December 2026. The starting values are proposals to test on testnet; the contracts and the score formula take their numbers from here.

## Decided

- **A countdown is an auction.** Tokens are sold bit by bit over the window, and the price follows demand, so an early bid usually pays less. A bid is a budget, with an optional highest price, and can't be withdrawn. The founder can set a minimum raise. At launch the raised funds and matching tokens open the pool at the auction's final price, which is the token's launch price. If the minimum is missed or the launch doesn't happen in time, every bid can be claimed back. It replaces the first model, where everyone who committed bought at one price. The engine is Uniswap's Continuous Clearing Auction contracts, which are audited and MIT licensed.
- **The sniper fee goes into the locked pool, not to the founders.** Right after launch, buying costs a high extra fee that falls to the normal trading fee over **50 blocks**. Paid to the founders, it would come back to a founder who snipes their own token from an undeclared wallet.
  - It counts blocks, not seconds: every trade in a block pays the same, and several of Monad's blocks share one timestamp. Monad makes a block every 0.30 s (measured 22 December 2026 over 100,000 blocks), so 50 blocks are about 15 s. The number is set per chain, since block times differ, and checked again before mainnet.
- **The trading fee is 0.5%.** By default half goes to the founders' recipients and half back into the locked pool (LP support).

## What the auction contract does

Read in its source on 22 December 2026; the screens follow it.

- The price can rise or hold, never fall. A new bid's highest price must be above it.
- A bid is spent evenly over the time left. Once the price passes its highest price it stops buying, and what is left can be taken back, but only after the minimum raise is reached.
- If the minimum is missed, every bid is refunded in full once the countdown ends.
- After a successful auction it has no full refund, so refunding a late launch needs our own contract. Still open, see `open-tasks.md`.
- A protocol fee, set by Uniswap and read when the raise is paid out, can take a part of it.

## Starting values, not decided

| Rule                                | Value to test                   |
| ----------------------------------- | ------------------------------- |
| Sniper fee in the first block       | 99%, falling evenly             |
| Founders' combined share            | 20% at most                     |
| Supply with a countdown             | 50% auctioned, 50% for the pool |
| Launch deadline before refunds open | 30 minutes after the countdown  |
| Starting market cap, no countdown   | about $4,000                    |

Score weights to test: founder locks 35, founder share 25, countdown 15, LP support 10, bid spread 10, founders declared 5. A launch without a countdown can reach 75 at most, just Strong. Founders who hold tokens with no lock cap the score at 49. A founder can lengthen a lock after launch, and the score then rises, so it isn't final at launch.
