# contracts

The instant launch: a token, its locked Uniswap v4 pool and the founders' locks. [README.md](README.md) has the setup and every command, [docs/design/contracts.md](../docs/design/contracts.md) says how it works and why. Read the design before changing `src/`, and change it in the same commit when the behaviour changes.

## Commands

- `vp run contracts:ready` after every change. It has to pass; `vp run ready` doesn't cover the contracts.
- `vp run contracts:fork` after changing anything that touches the pool, the fees or a swap.
- `vp run contracts:mutate src/<File>.sol` after changing a contract or its tests: it breaks the code and lists what no test noticed. It takes minutes, so run it in the background.
- One test, with a trace: `forge test --match-test <name> -vvvv`, in this folder.

## Look it up

Solidity, Foundry and v4 examples from memory or the web are often for another version. In this order:

- **v4-core and Solady:** the source in `lib/`. It is what we compile. Much advice online doesn't fit it: there is no `settle(currency)`, no `BaseHook`, and the swap parameters are `IPoolManager.SwapParams`.
- **Foundry:** `forge <command> --help`, then https://www.getfoundry.sh/llms.txt, whose pages are Markdown at `https://www.getfoundry.sh/<page>.md`.
- **Monad:** https://docs.monad.xyz/ai/current-facts.md and https://docs.monad.xyz/llms.txt. Gas, limits and block times differ from Ethereum's.

## Which way is up

- The pair token (MON is `address(0)`, or USDC) is always `currency0`, the launched token always `currency1`. The launcher refuses a token address below the pair's.
- The pool's price is tokens per pair token. **When a token gets dearer, its tick falls.** A comment that says "price" means the token's price.
- A buy is `zeroForOne`. A negative `amountSpecified` fixes what goes in, a positive one what comes out. So there are four kinds of trade, and the fee is charged in `beforeSwap` for two of them and in `afterSwap` for the others.
- Positions start and end at multiples of `TICK_SPACING`.
- Fees are in millionths (5,000 is 0.5%), shares in ten-thousandths of the whole trading fee: Phosmo's 2,000 are 0.1% of a trade. MON has 18 decimals, USDC 6.
- In a hook, `sender` is the router, never the trader.

## What must stay true

Ask the user before a change that touches one of these.

- **Locked means locked.** `PhosmoHook._lockLiquidity` is the only call to `modifyLiquidity`, and its amount can't be negative. No function takes liquidity out.
- **No admin over what exists.** The owner decides about new launches only, and where Phosmo's own money goes. Nothing is upgradeable.
- **The hook holds at least what it owes.** Round every fee and share so that this stays true.
- **Support trusts only the slow price, and comes in small parts.** The slow price follows a fall at once, also within a block, and a rise only block by block. One call places 1% of what waits, once every 100 blocks. Each rule covers what the other can't: `test/Attacks.t.sol` shows what happens otherwise. Remember that an issuer may get every trading fee back, so trading can be free.
- **A swap pays nobody.** It writes the amounts down, and `claim` pays later, so a recipient that refuses money can't stop a trade.
- **Never count with a balance.** Anyone can force MON or tokens onto a contract. Use the amounts the calls return.
- **Values that may still change** go into `script/Launchpad.sol`, never into `src/`. The tests use the same ones.

Some changes come in pairs:

- a hook permission: `PhosmoHook.permissions` and `HOOK_FLAGS` in `Launchpad.sol`;
- a launch term that founders agree to: `LaunchParams`, the type strings and `consentDigest`.

## Before you call a change done

- Who can call it, and with which token or pool? What if they call it twice, or in the launch block?
- Can someone move the price first, in the same transaction, and gain from it?
- Does it hold for all four kinds of trade, in MON and in USDC?
- What if the other side reverts, calls back in, or is a contract without a `receive`?

## Licences

- Every file starts with `// SPDX-License-Identifier: MIT`, and everything `src/` imports is MIT, all the way down. `StateLibrary` and `TransientStateLibrary` say MIT but import files that aren't; `PoolMath` does their work.
- Never edit `lib/`, and never use `forge install`. To add or update a file: README.md, "Libraries".

## Style

- Named imports, custom errors, `_` before internal functions. Comments say why, in plain words.
- "Stack too deep": split the function. We don't switch on `via_ir`, so that the code that runs stays close to the source.
- A lint warning is fixed, or explained in a comment right above `// forge-lint: disable-next-line(<rule>)`. Turn a rule off in `foundry.toml` only if it can never be right here.

## Tests

- Start from `test/utils/PhosmoTest.sol`. It deploys everything with the real values and has the short ways to launch and trade: `launch(basicParams(MON))`, `launchAndWait`, `buyFor`, `sell`, `trade`.
- Take a value from the contract (`hook.slowTicksPerBlock()`) instead of writing it into the test.
- An error inside a hook arrives wrapped: use `expectHookRevert`.
- Fees go by blocks (`vm.roll`), locks by time (`vm.warp`). After either, read the time with `vm.getBlockTimestamp()`.
- **In a fork test, `vm.roll` only a few blocks ahead.** Foundry asks the network about every block it skips. Set USDC balances with `giveUsdc`, not `deal`.
- A fuzz or invariant failure is a finding. Understand it before you touch a bound.

## Never

- Send a transaction, deploy, or handle a private key, on any network, testnets too. A hook blocks it. Simulate, then give the user the command. A local `anvil` node is fine.
