# Phosmo

Transparent, non-custodial launchpad for community tokens on Monad and EVM chains. Fair raises, locked liquidity, full refunds if a seed misses its minimum.

## Setup

You need [Vite+](https://viteplus.dev) (`vp`). It brings the pinned Bun (package manager) and Node 26.14.0 (dev tooling, from `.node-version`).

```bash
vp install
```

`vp install` also installs the pre-commit hook, which runs `vp check --fix` on staged files. For the web app's local `.env`, see [apps/web/README.md](apps/web/README.md).

## Commands

| Command                                    | What it does                                                                |
| ------------------------------------------ | --------------------------------------------------------------------------- |
| `vp run dev`                               | Web app dev server on http://localhost:3000                                 |
| `vp check`                                 | Format, lint and type-check the whole repo                                  |
| `vp test`                                  | Every app's tests                                                           |
| `vp run ready`                             | Everything CI should pass: skills in sync, check, all tests, all builds     |
| `vp run skills:sync`                       | Refresh the Solid agent skills in `.claude/skills/` from installed packages |
| `vp outdated -r`                           | Outdated packages across all workspaces                                     |
| `vp add -E pkg@x.y.z --filter @phosmo/web` | Add a package to one workspace at an exact version (`-w` for the root)      |

## Layout

| Path            | What                                                               |
| --------------- | ------------------------------------------------------------------ |
| `apps/web/`     | SolidJS 2.0 web app, start mode with streaming SSR                 |
| `contracts/`    | Planned: Foundry contracts (Solady), own toolchain and MIT licence |
| `packages/abi/` | Planned: generated ABIs and addresses per chain                    |
| `indexer/`      | Planned: Envio HyperIndex                                          |

## Decisions worth knowing

- **One toolchain:** Vite+ runs dev, build, test, lint (Oxlint), format (Oxfmt), type checks and tasks. All lint and format settings live in the root `vite.config.ts`.
- **Bun, with Node where Vite+ needs it:** Bun installs packages, runs the repo scripts in `scripts/` and runs the production server. Vite+ always runs its dev tooling on Node, so Node is pinned too.
- **Exact versions:** `package.json` pins exact versions and `bunfig.toml` keeps new ones exact, with a two-day minimum release age. Updates are deliberate.
- **`contracts/` at the top level:** it is not a deployed app, has its own toolchain and licence, and reaches the web app only through `packages/abi`.
- **Agent docs:** `AGENTS.md` files hold the instructions for coding agents (`CLAUDE.md` imports them). The Solid 2.0 skills in `.claude/skills/` are generated from the installed packages, so they match the pinned versions.

## Licence

- Everything outside `contracts/`, including the web app: [GNU AGPL v3 or later](LICENSE.txt) (`AGPL-3.0-or-later`).
- `contracts/`: [MIT](contracts/LICENSE.txt).
- The Phosmo name, logo and visual identity are not covered by either licence: see [TRADEMARKS.md](TRADEMARKS.md).
