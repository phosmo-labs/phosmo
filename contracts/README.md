# Phosmo contracts

The instant launch: one transaction creates a token, locks its whole supply in a Uniswap v4 pool, and buys and locks the founders' share. How it works and why is in [docs/design/contracts.md](../docs/design/contracts.md); the rules behind it are in [launch-rules.md](../docs/design/launch-rules.md).

**Not audited and not deployed.**

| Folder    | What                                                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/`    | The contracts                                                                                                        |
| `script/` | The deployment. Every value that is fixed when we deploy is in `Launchpad.sol`, Monad's addresses are in `Monad.sol` |
| `test/`   | Unit, fuzz, attack and invariant tests, and in `fork/` tests against Monad itself                                    |
| `lib/`    | Copies of the libraries we use. Never edit them, see "Libraries"                                                     |

## Setup

1. Set up the repo as in the [main README](../README.md#setup): `vp install`.
2. Install [Foundry](https://getfoundry.sh) 1.11 or later: `brew install foundry`, or its own installer and then `foundryup --install v1.11.0`. `.foundry-version` has the version CI uses.
3. Run `vp run contracts:ready`. The first run needs a network, because Foundry downloads the Solidity compiler.

The libraries are in the repo, so there is nothing else to install and no `forge install` to run.

## Commands

From anywhere in the repo:

| Command                                        | What it does                                                                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `vp run contracts:ready`                       | Everything a change has to pass: format, warnings and all tests that need no network. About 15 seconds                        |
| `vp run contracts:fork`                        | The full life of a token on read-only copies of Monad and its testnet, with the real PoolManager, Quoter and Universal Router |
| `vp run contracts:mutate src/FounderLocks.sol` | Breaks a contract on purpose, one small change at a time, and lists the changes no test noticed. Takes minutes                |
| `vp run contracts:libs --check`                | Compares `lib/` with the commits it came from                                                                                 |

Foundry itself, in this folder:

| Command                                         | What it does                                                |
| ----------------------------------------------- | ----------------------------------------------------------- |
| `forge test --match-test <name> -vvvv`          | One test, with every call it makes                          |
| `forge fmt`                                     | Formats the Solidity files. The pre-commit hook does it too |
| `forge coverage --no-match-contract Invariants` | Which lines the tests reach                                 |
| `forge test --gas-report`                       | What each call costs                                        |

CI runs `ready`, `fork` and `libs --check` when something in `contracts/` changes (`.github/workflows/contracts.yml`). `vp run ready` leaves them out, so that working on the app needs no Foundry.

### Good to know

- **"PoolManager isn't built yet":** the tests need Uniswap's PoolManager, which has a build of its own. `vp run contracts:ready` makes it. By hand: `FOUNDRY_PROFILE=v4 forge build`.
- **Local tests follow Monad's rules** for gas and limits (`network = "monad"` in `foundry.toml`).
- **Fork tests need `--fork-url`,** which `vp run contracts:fork` passes. The public endpoints are slow at times; `vp run contracts:fork monad` runs one network, and any other URL works too.
- **Survivors of `contracts:mutate`** aren't all gaps. `amount == 0` turned into `amount <= 0` changes nothing for a number that can't be negative. Look for the ones that would matter.

## Libraries

`lib/` holds unchanged copies, and `lib/sources.json` says where each comes from: the repo, the release and its exact commit. CI checks that the release's tag still points to that commit and that every copy matches it, so neither an edited copy nor unreleased code can go unnoticed. `solmate` has a `submodule` instead of a `tag`: its commit has to be the one that `v4-core`'s release uses.

**Updating:** change `tag` and `commit` in `sources.json`, run `vp run contracts:libs`, and read the diff. If the two don't belong together, the script stops and names the tag's commit. To use another file, add it to `files`; what it imports comes along.

Update only for a reason, such as a security fix, and never between an audit and the deployment. Renovate lists new releases on its dashboard, an issue in this repo, and opens a PR only once someone ticks one there. That PR changes just `sources.json`: run `vp run contracts:libs` on its branch and commit the copies. A deployed contract keeps the code it was deployed with, so an update only counts for the next deployment.

**Licences:** what `src/` imports has to be MIT, all the way down. `vp run licenses:check` follows the imports, because a library can say MIT and still pull in a file that isn't.

## Deploying

Copy `.env.example` to `.env` and fill in the two addresses. This only simulates and sends nothing:

```bash
forge script script/Deploy.s.sol --rpc-url monad-testnet --sender <deployer address>
```

To send it, a person adds `--account <name> --broadcast`. The key stays in Foundry's encrypted keystore (`cast wallet import <name> --interactive`), never in a file here or on the command line.

**On testnet,** MON comes only from faucets, a little at a time. Deploying needs about 2.5 MON in the wallet. The launch fee (115 MON) would be far more than that, so the owner lowers it with `setLaunchFee` right after, and the starting market cap with `setPair`, so that small trades move the price and the LP support pays in small amounts.

Tag the commit that was deployed, for example `contracts-v1`, so anyone can find the code behind an address.
