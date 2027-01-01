# Launch rules (v1)

**Status:** the rules below were decided 22 December 2026, and the one on opening the pool 26 December 2026. The starting values are proposals to test on testnet; the contracts and the score formula take their numbers from here.

## Decided

- **Two launch types: instant launch and auction launch** (named 28 December 2026), "Instant" and "Auction" in menus and badges. An instant launch trades from its first block. An auction launch sells tokens in an auction first, and the pool opens when it ends. "Countdown" was the auction's first name; it now means only the clock that shows the time left, because people may wait for a countdown to reach zero and miss the bidding.
- **Instant launches come first, auctions later** (decided 28 December 2026). Phosmo opens with instant launches only. The auction launch is switched on later, because it is the more complicated one, and then with one fixed length of 1 hour. Its contract enforces that, not only the app. The choice of length below opens up after that.
- **Until auctions open, the app neither offers nor promotes them** (`VITE_FEATURE_AUCTIONS=false`, built January 2027). Discover's lane shows Top tokens, the page of open auctions, the launch type menu and what the score page and portfolio copy say of auctions are gone, an instant launch's tip doesn't mention auctions, and a wallet's page leaves out zero auction totals. Create and How it works name auctions as coming later. Facts about a token that already had or runs an auction stay intact: its badge, bonus, chart, wallet history, bids and claims in the portfolio, and the auction's own page by its link.
- **How the auction works.** Tokens are sold bit by bit over the window, and the price follows demand, so an early bid usually pays less. A bid is a budget, with an optional highest price, and can't be withdrawn. The founder can set a minimum raise. At launch the raised funds and matching tokens open the pool at the auction's final price, which is the token's launch price. If the minimum is missed, every bid can be claimed back. It replaces the first model, where everyone who committed bought at one price. The engine is Uniswap's Continuous Clearing Auction contracts, which are audited and MIT licensed.
- **An auction runs 15 minutes at least and 4 hours at most** (decided 27 December 2026; an hour at most before that). The founder picks the length, once the fixed hour above is over.
- **Anyone can open the pool, and there is no refund for a late launch.** Once the auction has ended with its minimum reached, anyone can trigger the launch on our contract. It has no deadline, and a failed attempt can be repeated, so no founder can hold a launch back. Refunds exist only for a missed minimum. The risk we accept: a bug that always blocks the opening would lock the raise, since there is no other way out, so this path needs the heaviest tests and an audit. Rejected: an emergency refund shared out by tokens bought, which pays early bidders too much and late ones too little, and exact refunds, for which our contract would have to hold every bid itself.
- **The sniper fee goes into the locked pool, not to the founders.** Right after launch, buying costs a high extra fee that falls to the normal trading fee over **50 blocks**. Paid to the founders, it would come back to a founder who snipes their own token from an undeclared wallet.
  - It counts blocks, not seconds: every trade in a block pays the same, and several of Monad's blocks share one timestamp. Monad makes a block every 0.30 s (measured 22 December 2026 over 100,000 blocks), so 50 blocks are about 15 s. The number is set per chain, since block times differ, and checked again before mainnet.
- **The trading fee is 0.5%.** Phosmo's 0.1% (next point) comes out of it. The launch's split shares out the other 0.4%, by default half to the founders' recipients and half back into the locked pool (LP support).
- **Phosmo takes 0.1% of every trade** (decided 29 December 2026; how it is built: [contracts.md](contracts.md), "Phosmo's share"). As a part of the 0.5% it makes no trade more expensive. Phosmo takes nothing from the sniper fee.
  - **Flat, and frozen for each token at launch.** For new launches we can change it, but never above 0.15%, a maximum fixed in the contract. Rejected: a rate that follows the market cap or the volume. It is harder to explain, invites people to game it and needs changes in the hook, so more to audit. Also rejected: 0.15% from the start, since every bit of it is taken from the founders and the pool.
- **Launching costs a flat $1, paid in MON** (decided 28 December 2026), also for a token that pairs with USDC. It goes to Phosmo. An auction launch costs the same, naming co-founders costs nothing extra, and Phosmo takes no part of what an auction raises (decided 29 December 2026).
- **Tips are welcome, never expected** (decided 29 December 2026). A "Support Phosmo" link stands in two places: in the footer, and on the screen that says a token has launched. Both lead to a short section on the Fees page with Phosmo's address.
  - It never stands in the steps before a launch is signed, where it would look like a hidden fee, nor beside a trade, a bid or a refund. No pop-up, and no amount filled in.
  - A tip never counts toward a score or a place in a list, and the section says so.

## What the auction contract does

Read in its source on 22 December 2026; the screens follow it.

- The price can rise or hold, never fall. A new bid's highest price must be above it.
- A bid is spent evenly over the time left. Once the price passes its highest price it stops buying, and what is left can be taken back, but only after the minimum raise is reached.
- If the minimum is missed, every bid is refunded in full once the auction ends. A refund has no deadline, and it always goes to the wallet that bid, whoever triggers it (`exitBid`, read again at v2.1.0 on 28 December 2026).
- After a successful auction it has no full refund, which is why a late launch has none (see "Decided").
- A protocol fee can take a part of the raise, but only if the factory that made the auction names a fee controller. Uniswap's current factories name none, so today they take nothing. See "Monad support".
- Only the address set as the funds recipient can collect the raise, and only the tokens recipient can collect unsold tokens. Both can be a contract of ours.

## Monad support

Checked 26 December 2026 against the sources below, the auction source at v2.1.0 and both networks' public RPCs. **Uniswap v4 with hooks works on Monad. The current auction contracts aren't deployed there yet, but anyone can deploy them unchanged.**

### Contracts

| Contract               | Monad mainnet (143)                          | Monad testnet (10143)                        |
| ---------------------- | -------------------------------------------- | -------------------------------------------- |
| v4 PoolManager         | `0x188d586ddcf52439676ca21a244753fa19f9ea8e` | `0x451D64ab3b650040d2aE1886602b97ed6eDc643d` |
| v4 PositionManager     | `0x5b7ec4a94ff9bedb700fb82ab09d5846972f4016` | `0x3Bb14E3D0Cd50aBe3EdACa06d06c29C78676C31A` |
| v4 StateView           | `0x77395f3b2e73ae90843717371294fa97cc419d64` | `0xB639209539c61BaF67AC04876315786F8D0b153c` |
| v4 Quoter              | `0xa222dd357a9076d1091ed6aa2e16c9742dd26891` | `0x869834d127b230283fe63E0d0A9bEB67216a94C7` |
| Universal Router 2.1.1 | `0xfdf682f51fe81aa4898f0ae2163d8a55c127fbc7` | `0x1b7bFCd2870329B987191910D85c22C7287f3c22` |
| Permit2                | `0x000000000022D473030F116dDEE9F6B43aC78BA3` | the same                                     |
| USDC, issued by Circle | `0x754704Bc059F8C67012fEd69BC8A327a5aafb603` | `0x534b2f3A21130d7a60830c2Df862319e593943A3` |
| Auction factory v2.1.0 | not deployed                                 | not deployed                                 |

- **Uniswap v4.** Every address above has code. The mainnet PoolManager's code is the same as Ethereum's, apart from its own address inside it. The testnet contracts are run by Monad, not Uniswap: their PoolManager is a different build and has no owner, so its behaviour is close to mainnet's but not proven equal.
- **Auction.** Uniswap's current factory has one address on every chain, `0x000000001F26a0044BaA66024e7b6599c61963F8`, and Monad isn't on its list. Sending the original deployment data to the standard CREATE2 deployer, which both networks have, puts the same code at the same address; no permission is needed. Mainnet does have the old v1.0.0 candidate (`0x0000ccaDF55C911a2FbC0BB9d2942Aa77c6FAa1D`), but Uniswap says not to use any version before 2.0.0. Uniswap's own contract that turns an auction into a pool (`LBPStrategy`) isn't listed for Monad either.
- **USDC.** Allow only the address above for each network. It has 6 decimals. Bridged or renamed versions are other contracts.

### From the auction to the pool

- **Our contract can receive the raise and open the pool.** Set it as the funds and tokens recipient. It calls `sweepCurrency()`, reads the final price and opens the pool in one transaction. If a step fails, everything reverts, the raise stays in the auction and the call can be repeated.
- **Anyone can trigger it, if our contract allows that.** Nobody but the recipient can call `sweepCurrency()` itself, so the open function belongs on our contract. Our hook must refuse everyone else in `beforeInitialize`; otherwise a stranger could open the pool first at a wrong price.
- **The minimum raise must be above zero.** With zero, an auction without bids counts as successful, and with nothing raised there is no liquidity to put in the pool.
- **Claiming doesn't wait for the pool.** From the claim block, set when the auction is created, buyers can take their tokens even if the pool isn't open.

### Protocol fee

The factory passes a fee controller to each auction, and neither can change it later. The v2.0.0 and v2.1.0 factories on Ethereum have none (the zero address), and the same factory on Monad would have none too, so those auctions pay no fee. A later Uniswap factory may name one. Its owner could then set the rate at any time, up to 100%, also for auctions already running, and the fee would come off the raise when it is collected. Two rules follow: launch only from a factory whose `protocolFeeController()` is zero, and never deploy one that names an address without code, because the raise could then not be collected at all.

This is the auction's fee only. The v4 PoolManager has its own on trades, which Uniswap can switch on; on mainnet no controller is set today.

### Unsold tokens and failed launches

- **Minimum missed:** every token put up for auction goes to the tokens recipient, once it calls `sweepUnsoldTokens()`. Bids are refunded in full; anyone can trigger a refund, and it goes to the bidder.
- **Minimum reached:** only the unsold tokens go there.
- **Tokens kept for the pool** never enter the auction, so our contract decides about them. Some are usually left over when the price rose during the auction, because the pool opens at the final price.

### How it was tested

The full path was simulated on both networks' live state with `eth_simulateV1`, a read-only call; no transaction was sent. It deployed the v2.1.0 factory at its usual address, ran an auction in MON with two bids over 20 blocks, let an outsider trigger our test contract, and opened a v4 pool with a hook. These held too: outsiders couldn't collect the raise or open the pool themselves, a missed minimum refunded both bids in full, a 10% controller took 10%, a controller without code blocked the raise, and tokens could be claimed before the pool was open.

**Not verified:** a real deployment, and its gas cost; an auction in USDC; whether Uniswap plans to deploy the auction on Monad itself; what its interface or router will support there.

### Sources

- Uniswap: [v4 deployments](https://developers.uniswap.org/docs/protocols/v4/deployments), [auction deployments](https://developers.uniswap.org/docs/liquidity/liquidity-launchpad/deployments), [auction source and audits](https://github.com/Uniswap/continuous-clearing-auction/tree/v2.1.0), [fee controller and LBPStrategy source](https://github.com/Uniswap/liquidity-launcher)
- Monad: [hook guide with the testnet addresses](https://docs.monad.xyz/guides/uniswap-v4-hooks/customize-and-publish), [protocol list](https://github.com/monad-crypto/protocols), [tokens](https://docs.monad.xyz/developer-essentials/network-information/tokens-and-bridges), [differences from Ethereum](https://docs.monad.xyz/developer-essentials/differences)
- Circle: [USDC contract addresses](https://developers.circle.com/stablecoins/usdc-contract-addresses)

## Starting values, not decided

| Rule                                | Value to test                   |
| ----------------------------------- | ------------------------------- |
| Sniper fee in the first block       | 99%, falling evenly             |
| Founders' combined share            | 20% at most                     |
| Supply with an auction              | 50% auctioned, 50% for the pool |
| Starting market cap, instant launch | about $4,000                    |

The auction's screen already shows the founders' cap (`FOUNDERS_CAP` in `apps/web/src/lib/token.ts`), so when it changes here, change it there too.

How it works and Fees show most of these values, the launch fee and the lock's lengths. The ones no other page needs are in `apps/web/src/lib/launch-rules.ts`.

### Score

How the score is put together was decided 27 December 2026; the numbers are values to test. They live in `apps/web/src/lib/score-factors.ts`, so when one changes here, change it there too.

| Part              | Most points |
| ----------------- | ----------- |
| Founder locks     | 45          |
| Founder share     | 30          |
| LP support        | 15          |
| Founders declared | 10          |
| Auction bonus     | 10 on top   |

- **The same four factors for every launch, and they reach 100.** An instant launch and an auction launch are two kinds of launch, not a worse and a better one. The first weights gave 25 of the 100 points to things only an auction has, so an instant launch needed everything else in full to be just Strong.
- **An auction adds a bonus:** 5 points for having one, and up to 5 for bids spread across many people. It still rewards the auction, but it can only lift a launch that is nearly there, not hide a weak one. The spread counts for no more than 5 because one person can bid from several wallets. The total stops at 100.
- **Founders who hold tokens with no lock, or one under 7 days, cap the score at 49,** with the bonus or without it.
- A founder can lengthen a lock after launch, and the score then rises, so it isn't final at launch.
- **A lock can be as short as a day, but a token counts as locked from 7 days** (changed 30 December 2026; until then nothing shorter was allowed). Founders pick what suits them, and the token page shows it. The limit of 49 and the "founders locked" sign and list ask for 7 days from every founder who holds tokens, or a lock that ends the next day would buy the same trust.
- **How a lock turns into points:** 15 for having one, growing day by day until the 7th, and up to 30 more for its length, all of them from 180 days. The days it is released over count half, so 90 days and then 60 of release count as 120. The shortest lock among the founders who hold tokens counts, since that founder can sell first. Under 1% of the supply the points shrink with the share, because locking a crumb proves little.
- **How a share turns into points:** all 30 up to 2% of the supply, then evenly less, down to none at the founders' cap of 20%.
- **Founders without any tokens** get no points for locks, as there is nothing to lock, and all for the share. The limit of 49 doesn't apply to them. With the defaults that is 52; buying 2% with the default lock is 87. The token's page then says that there is nothing to lock, rather than "not locked", and where only some founders hold tokens it speaks of their locks alone.
- **LP support grows with every part of the fee the pool gets.** The default, half of what Phosmo's share leaves (0.2% of a trade, or 40% of the whole fee), has 12 of the 15 points; from there they grow slower, and all 15 need everything the founders could earn (0.4%). So 0, 0.1, 0.2, 0.3 and 0.4% of a trade have 0, 6, 12, 14 and 15 points. Giving up earnings shows, but a founder who earns still reaches 97: earning in the open is fine. Founders can't share out Phosmo's part, so it doesn't count against them.
- **Not scored:** a missing picture, which everyone sees anyway, and a name that other tokens have too, which a founder can't prevent.
