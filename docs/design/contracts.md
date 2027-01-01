# Contracts (v1, instant launch)

**Status:** approved and built 28 December 2026 in `contracts/`, tested but not audited and not deployed. The rules it builds on are in [launch-rules.md](launch-rules.md), the commands in [contracts/README.md](../../contracts/README.md). The auction launch is not built yet, only prepared for.

## The contracts

| Contract          | What it does                                                                                                                  | Admin                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `PhosmoToken`     | ERC-20, 18 decimals, 1B minted once in the constructor. No owner, mint, tax, pause or blocklist. One per launch.              | none                     |
| `InstantLauncher` | Entry point. `launch()` creates the token, opens the pool, buys the founders' share and locks it, in one transaction.         | owner, new launches only |
| `PhosmoHook`      | The v4 hook of every Phosmo pool. It also holds the locked liquidity, charges the fees and keeps the record of who gets them. | none                     |
| `FounderLocks`    | Holds the founders' locked tokens and releases them over time.                                                                | none                     |

The `InstantLauncher` deploys the hook and `FounderLocks` in its own constructor, so the three can't be wired up wrongly.

Holding the liquidity in the hook, rather than in a separate locker, keeps it small: v4 skips a hook's callbacks for its own calls, so the hook can refuse everyone else without exceptions.

## Who can call what

| Call                                             | Who                                                                                                                   |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `InstantLauncher.launch`                         | anyone, unless paused                                                                                                 |
| `InstantLauncher.withdrawSignatures`             | any co-founder, for their own signatures on launches still to come, also while paused                                 |
| `InstantLauncher.setPair`                        | the owner. Sets a pair token's starting market cap for new launches; 0 stops the pair                                 |
| `InstantLauncher.setPaused`                      | the owner. Stops new launches, or allows them again                                                                   |
| `InstantLauncher.setLaunchFee`, `setPlatformBps` | the owner. The launch fee and Phosmo's share of the trading fee, for new launches only and each up to a fixed maximum |
| `InstantLauncher.setTreasury`                    | the owner. The address Phosmo's money goes to                                                                         |
| `InstantLauncher.withdrawFees(pair)`             | anyone; it sends the launcher's MON or USDC, always to the treasury                                                   |
| `PhosmoHook.open`, `FounderLocks.lock`           | only the launcher that deployed them                                                                                  |
| `PhosmoHook.claim(token, recipient)`             | anyone; it always pays the recipient                                                                                  |
| `PhosmoHook.addSupport(token)`                   | anyone, every 100 blocks; it moves 1% of the pool's waiting fees into locked liquidity                                |
| `FounderLocks.claim(token, founder)`             | anyone; it always pays the founder                                                                                    |
| `FounderLocks.extend`                            | only that founder                                                                                                     |
| Swapping in the pool                             | anyone, through any v4 router                                                                                         |
| Adding liquidity, donating, opening the pool     | nobody else: the hook refuses it                                                                                      |

The owner can't touch a token, a pool, a fee split or a lock that exists. No contract is upgradeable.

## One launch

1. The founder's app picks a salt that gives the token an address above the pair token's. The token is then always the pool's second currency, so there is one direction to write and test. The salt is mixed with the sender, so nobody can take the address first.
2. `launch()` takes the launch fee and checks the terms: founders, locks, fee split, and that the starting price, the launch fee and Phosmo's share are still the ones the founder saw.
3. It creates the token and opens the pool at the starting price. The whole supply goes in as one position.
4. It buys the founders' tokens from the pool and sends them to `FounderLocks`, or to the wallet of a founder without a lock. Money left over goes back to the sender.

If a step fails, nothing happened, and the launch fee isn't charged. A launch takes 1.1 to 1.5 million gas in the tests.

### The position

It holds only tokens and runs from the starting price up to the highest price v4 allows, so tokens never run out and founders put in no money for it. Buyers' money becomes the other side.

With a starting market cap of $4,000, buying 5% of the supply costs about $211 and lifts the market cap to $4,432; 20% costs $1,000 and lifts it to $6,250. Fees come on top.

**The lock is the missing code.** v4 lets only a position's owner take it out. The owner is the hook, which has no function that removes liquidity, no admin and no upgrade.

## Launch fee

Launching costs a flat $1, paid in MON whatever the pair token is, and about 115 MON today. It is separate from Phosmo's share of the trading fee, below.

The contract knows only an amount in MON, so the owner updates it as MON's price moves, up to a maximum fixed in the constructor. The fee stays in the launcher until someone sends it to the treasury, so a treasury that can't be paid never blocks a launch.

## Trading and sniper fees

**The hook takes every fee in the pair token**, on buys and on sells, and the pool's own v4 fee is 0. With v4's built-in fee, sells would pay in the launched token: founders would be paid in their own token and have to sell it, and the sniper part could not be told apart from the trading fee.

- **Trading fee:** 0.5% of what the buyer pays or the seller receives, rounded up.
- **Sniper fee:** only on buys. In the launch block a buy pays 99% in total, and this falls in equal steps to 0.5% at block 50. It is the same fee whether the trader fixes the amount in or the amount out.
- **Split:** the 0.5% follows the launch's frozen split. By default 0.1% goes to Phosmo, 0.2% to the founders' recipients and 0.2% to the pool. Everything above 0.5% goes to the pool.
- **Paying out:** a swap only writes down the amounts, so a recipient that can't be paid never blocks a trade. Recipients then claim.

Two kinds of trade revert:

- One that fixes its pair-token amount but can only be filled in part, because it would pay the fee on the part that didn't trade.
- A sell into a pool with nothing left to buy tokens with. It would get nothing and push the price to its lowest point for free.

### Phosmo's share

Phosmo gets 0.1% of every trade, out of the 0.5% ([launch-rules.md](launch-rules.md)), and nothing of the sniper fee. The founders' own purchase at launch pays it too.

- **One more recipient, and no change to the hook.** The launcher adds itself to the launch's recipients with 20% of the trading fee. For the hook it is a recipient like any other.
- **The founders share out the other 80%.** The pool's part, the recipients' and Phosmo's are all parts of the whole fee and have to come to 100%, or the launch reverts. The contract scales nothing, so there is nothing to round, and what founders enter and sign is exactly what gets frozen. The pool can take all of the 80% or none of it. Naming the launcher as a recipient reverts, because that would be a second share.
- **The owner sets the share for new launches,** from 0 up to 30% of the fee, which is 0.15% of a trade. That maximum is fixed in the constructor. `launch()` reverts if the share changed since the founder saw it. A launched token's share never changes.
- **Co-founders sign it.** They sign every term that can't change later, and this is one, unlike the starting price and the launch fee. With it, what they sign adds up to the whole fee, so nobody has to wonder where a fifth of it went. The price: if the owner changes the share while signatures are being collected, everyone signs again. That should be rare, because the share doesn't follow MON's price as the other two do.
- **The hook pays the launcher, not the treasury.** A token's recipients never change, so naming the treasury would tie every token to the address it has that day. The money takes two steps, and anyone can call both: `claim(token, launcher)` on the hook, then `withdrawFees(pair)` on the launcher, which pays the treasury of that moment. A treasury that can't be paid stops only the second step, never a trade, a claim or a launch.
- **The launcher takes MON only from the PoolManager,** which pays out the hook's claims. MON that anyone else sends by mistake bounces.

### How the pool's share gets into the pool

Fees come in as MON or USDC only, so they can't be added at both sides of the price. `addSupport` places them as a second kind of locked position: a bid that spreads from the starting price up to just under the current price. It makes selling cheaper all the way down, and it can't be taken out either.

Placed all at once and at the live price, it could be abused: pump the price, call `addSupport`, sell into the fresh bid. Two rules limit that:

- **The slow price.** The bid reaches only up to a price that the hook keeps itself. It follows a fall at once, but rises by at most 0.02% per block, about 17 minutes on Monad to double. Until it is more than a step of 0.6% above the start, nothing can be placed.
- **Small parts.** Each call places 1% of what waits, at most once every 100 blocks, about 30 seconds. The first is possible 100 blocks after the launch. A part is at least 0.002% of the starting market cap, about 9 MON, so that a small amount doesn't take hundreds of calls.

Meanwhile the money waits in the hook, where nothing but `addSupport` can use it. If the slow price allows it, half of a large amount is placed after about 35 minutes, and 70% after an hour.

**What a pump can still earn.** Within one block it never pays, and neither does buying back somebody else's sale in its block. A pump held for longer can, once a lot of money is waiting and nobody else sells in the meantime: at some point the pumped price is the price. The most it earned in a simulation, in MON, after its costs, for an attacker who calls `addSupport` every 100 blocks. Locked liquidity is never at stake.

| Waiting | Held for               | A stranger, all at once | In parts | The token's issuer, all at once | In parts |
| ------- | ---------------------- | ----------------------- | -------- | ------------------------------- | -------- |
| 5,000   | 1,000 blocks (5 min)   | loses                   | loses    | 453                             | 24       |
| 5,000   | 10,000 blocks (50 min) | loses                   | loses    | 3,150                           | 999      |
| 50,000  | 1,000 blocks           | 3,370                   | loses    | 4,035                           | 236      |
| 50,000  | 10,000 blocks          | 23,826                  | 5,086    | 31,073                          | 9,602    |
| 200,000 | 1,000 blocks           | 12,134                  | 384      | 13,123                          | 839      |
| 200,000 | 10,000 blocks          | 110,713                 | 28,626   | 118,443                         | 35,809   |

"Issuer" is the worst case: someone who gets the whole 0.5% themselves, so that trading costs them nothing. That takes a launch without Phosmo's share: with it, an issuer pays 0.1% on each trade and earns less than this. The simulation and the tests keep the harder case, because the owner can set the share to 0. Both may already hold tokens before the pump.

**Pushing the price down.** Anyone can sell down to the starting price and buy back in one transaction, without owning a token, for the fees on both trades. It earns nothing, but the slow price starts again from the bottom. In parts, that puts at most 1% of the money in the lowest step instead of all of it. The slow price still has to follow a fall within a block. If it saw only the first price of each block, buying back somebody else's sale and holding the price for five minutes would earn 5,800 to 12,000 MON in the same simulation, instead of 211 to 645.

**Why these values** (decided 28 December 2026). At a rise of 0.1% per block, the first proposal, a pump could earn far more. Parts came in after a security scan, because the first version placed everything at once and counted on a service that calls often. The price of both is that support follows a real climb later.

**Something still has to call `addSupport`** for every token, from the first launch on and as long as money waits (`docs/open-tasks.md`). The longer nobody calls, the more waits, and the more a pump can earn. A call takes 130,000 to 200,000 gas.

**More steps, more gas.** Many bids that end at different prices make a large sale cost more: about 12,500 gas for each step of 0.6% it crosses. Selling a token from ten times its starting price all the way down took 4.9 million gas in a test.

## Founders

- 1 to 25 founders, the sender first. Each has a wallet, an exact number of tokens (may be 0) and a lock.
- Together at most 20% of the supply. This covers the launch only: nobody can stop a founder from buying more on the market.
- The sender pays for everyone's tokens. This buy pays the 0.5% but not the sniper fee.
- Every co-founder signs the launch's terms (EIP-712), and the contract checks it, so nobody can be named as a founder without agreeing.
- **A co-founder can take a signature back** with `withdrawSignatures`, until the launch. Changing the terms alone doesn't void an old signature: the contract never hears of a change, so whoever kept it could launch on the old terms until its deadline. What they sign holds a number of their own (`consentNonce`), and the call raises it, which voids everything they signed so far, for any launch. One number for all, rather than one signature at a time, since a founder may not know what was kept. It costs a small network fee, and a launch that lands first still counts.
- **Locks:** nothing until a start date, then evenly until an end date. Start 1 to 180 days after launch, release over 0 to 90 days, or no lock. `extend` can move either date later, never earlier, so at no moment is more released than before. It reaches at most 5 years ahead, so a typo can't lock tokens for good.

## Values

Set in the constructor and fixed for that deployment. They are all in `contracts/script/Launchpad.sol`, so changing one before we deploy is one line there, and the tests run with the same values:

| Value                                                  | Now                                            |
| ------------------------------------------------------ | ---------------------------------------------- |
| Buy fee in the launch block                            | 99%                                            |
| Blocks until the normal fee                            | 50 on Monad                                    |
| Trading fee                                            | 0.5%                                           |
| Phosmo's share of the trading fee                      | 20%, which is 0.1% of a trade                  |
| Highest share the owner can set                        | 30%, which is 0.15% of a trade                 |
| Highest launch fee the owner can set                   | 2,000 MON, about $17 today                     |
| Founders' combined share                               | 20%                                            |
| Rise of the slow price per block                       | 0.02% on Monad                                 |
| Part of the waiting fees per `addSupport`              | 1%, at least 0.002% of the starting market cap |
| Blocks between two parts                               | 100 on Monad                                   |
| Founders per launch                                    | 25                                             |
| Fee recipients per launch, besides the pool and Phosmo | 10                                             |
| Pool's share of the trading fee                        | 0% to all that Phosmo leaves                   |

The **starting market cap** is different. The contract knows only a price in MON or USDC, and $4,000 is about 461,000 MON today. So the owner can update the starting market cap per pair token, for new launches only. The launch fee and Phosmo's share work the same way, but only up to the maximum above.

## Left ready for the auction launch

- `PhosmoHook.open` takes a starting price and a list of positions, so an auction's money and tokens can open a pool at its final price without a change to the hook.
- The auction launch gets its own `AuctionLauncher`, which deploys its own hook and `FounderLocks` from the same code. Both obey only the launcher that deployed them, so no contract needs an admin who can add launchers. It adds itself as a recipient for Phosmo's share, as the `InstantLauncher` does.
- Auctions therefore start later without touching the instant launch: they are off until the `AuctionLauncher` is deployed.

## Licences and dependencies

`contracts/lib/` holds unchanged copies of the files we use from Solady, `forge-std` and Uniswap's `v4-core`, each with its licence and the release it came from. A script checks that the release's tag still points to the commit we wrote down, and compares every copy with it, so neither an edited copy nor unreleased code can go unnoticed. CI runs it. `solmate`, which only the tests need, isn't pinned to a release: its commit has to be the one that `v4-core`'s release uses.

**Updating** is a decision, not a routine: only for a reason such as a security fix, never between an audit and the deployment. Renovate only lists new releases, and opens a PR when someone asks for it. The README has the steps.

**Copies, not git submodules.** Git refuses to remove a worktree with a checked-out submodule unless it is forced, and we work in worktrees all the time. Copies also need no extra step after cloning, and everything that goes into a contract can be read in this repo. The price is updating by hand, which contracts need rarely. Rejected too:

- **npm packages**: the `forge-std` there isn't the official one.
- **Soldeer**, Foundry's package manager: for most popular libraries its own team uploads the packages, not the authors. Worth another look if the authors publish there themselves, or if we ever need many more libraries.
- **`git subtree`**: it needs merge commits, and it looks up the last version in commit messages, which our squash merges rewrite. It also copies whole repos, and doesn't notice an edited copy.

**Licences:**

- **What we import from `v4-core` is MIT**, checked file by file with everything it pulls in: `IPoolManager`, `IHooks`, `IUnlockCallback`, `Hooks`, `SafeCast`, `TickMath` and four files of the `types/` folder. `vp run licenses:check` follows the imports and fails on any file that isn't MIT.
- **Not imported:** `StateLibrary` and `TransientStateLibrary`. They say MIT but import BUSL files, so the few reads we need are our own code.
- **`PoolManager` is BUSL** and uses one AGPL file. The local tests load it as a compiled file and never import it. Both licences allow the copy and this use, and none of it ends up in our contracts.

## Tests

- **Unit and fuzz:** launch terms, every kind of swap (buy and sell, fixed in and fixed out) in MON and in USDC, the fee at each block, the split, Phosmo's share and its way to the treasury, support, locks and extending.
- **Attacks:** a pump within a block, a dump, and buying back somebody else's sale never pay. A held pump gains no more than the rise of the slow price on the parts placed meanwhile, also for an issuer who trades for free. A dip without tokens misplaces one part at most.
- **Invariants,** over random trades, claims and support on three tokens: locked liquidity never falls; the hook always holds what it owes; the supply stays 1B; a lock never releases more than before; every token can always be sold; a launched token's share for Phosmo stays, whatever the owner sets; Phosmo gets the launch fees and its share, and nothing else.
- **Fork, on Monad mainnet and testnet:** the life of a token in MON and in USDC, from launch to claims and Phosmo's share in the treasury, with trades through the Universal Router that match the Quoter to the last unit. Read-only copies; nothing is sent.

The local tests use Uniswap's PoolManager built from its source, the fork tests the deployed one. Both follow Monad's own rules for gas and limits.

To test the tests, `vp run contracts:mutate` breaks a contract on purpose, one change at a time, and lists what no test noticed.

## Known limits

- **Uniswap's own app** sends trades to a pool with this kind of hook only after a review by Uniswap. A hook that changes v4's built-in fee needs one too. Our app calls the router directly and doesn't depend on it.
- **USDC can freeze an address,** as everywhere. If it froze the PoolManager, or a recipient, the USDC there couldn't move. Tokens in MON don't have this risk.
- **Nothing here replaces an audit.**
