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

Install [Foundry](https://getfoundry.sh) 1.11 (`brew install foundry`, or `foundryup --install v1.11.0`). Nothing else is needed: the libraries are in the repo.

## Commands

Run these in `contracts/`.

```bash
FOUNDRY_PROFILE=v4 forge build
```

Compiles Uniswap's PoolManager for the tests. Once after cloning, and again after changing `lib/`.

```bash
forge test
```

Every test that needs no network, in a few seconds.

```bash
FOUNDRY_PROFILE=fork forge test --fork-url monad
```

The full life of a token on a read-only copy of Monad, with the real PoolManager, Quoter and Universal Router. `monad-testnet` runs it on the testnet. Start forks with `--fork-url`, not with `vm.createSelectFork` in a test: Foundry then runs Monad's own rules.

```bash
forge fmt
```

Formats the Solidity files. `vp fmt` leaves them alone.

CI runs all of this when something in `contracts/` changes (`.github/workflows/contracts.yml`). `vp run ready` doesn't, so that working on the app needs no Foundry.

## Libraries

`lib/` holds unchanged copies, and `lib/sources.json` says where each comes from: the repo, the release and the exact commit. From the repo root:

```bash
vp run contracts:libs --check
```

Compares every copy with its commit. CI runs it, so an edited copy can't go unnoticed.

**Updating:** change `tag` and `commit` in `sources.json`, run `vp run contracts:libs`, and read the diff. To use another file, add it to `files`; what it imports comes along.

Update only for a reason, such as a security fix, and never between an audit and the deployment. Renovate doesn't touch them. A deployed contract keeps the code it was deployed with, so an update only counts for the next deployment.

**Licences:** what `src/` imports has to be MIT, all the way down. `vp run licenses:check` follows the imports, because a library can say MIT and still pull in a file that isn't.

## Deploying

Copy `.env.example` to `.env` and fill in the two addresses. This only simulates and sends nothing:

```bash
forge script script/Deploy.s.sol --rpc-url monad-testnet --sender <deployer address>
```

To send it, a person adds `--account <name> --broadcast`. The key stays in Foundry's encrypted keystore (`cast wallet import <name> --interactive`), never in a file here or on the command line.

Tag the commit that was deployed, for example `contracts-v1`, so anyone can find the code behind an address.
