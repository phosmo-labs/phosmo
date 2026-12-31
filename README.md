# Phosmo

Transparent, non-custodial launchpad for community tokens on Monad and EVM chains. Fair raises, locked liquidity, full refunds if a seed misses its minimum.

## Setup

You need [Vite+](https://viteplus.dev) (`vp`). It brings the pinned Bun (package manager) and Node (dev tooling, version in `.node-version`).

```bash
vp install
```

`vp install` also installs the pre-commit hook, which runs `vp check --fix` on staged files, and `forge fmt` on staged Solidity files. For the web app's local `.env`, see [apps/web/README.md](apps/web/README.md).

### Smart contracts

Only for work in `contracts/`: install [Foundry](https://getfoundry.sh) 1.11 or later (`brew install foundry`), then run `vp run contracts:ready`. The app needs none of it. More in [contracts/README.md](contracts/README.md).

### Windows

The agent skills live in `.claude/skills/`. `.agents/skills` is a symlink to that folder, for coding agents that read skills from `.agents/`. Git on Windows checks symlinks out as plain files unless you turn them on, so set this up before you clone:

1. Turn on Developer Mode (Settings > System > For developers), so Windows lets you create symlinks without admin rights.
2. Turn on symlinks in Git, either for every repo or for this one only:
   - Every repo: `git config --global core.symlinks true`, then clone as usual.
   - This repo only, if you want symlinks to stay off everywhere else: `git clone -c core.symlinks=true https://github.com/phosmo-labs/phosmo.git`. In a clone you already have, run `git config core.symlinks true` inside it.

If you cloned before turning symlinks on, `.agents/skills` is a small text file that holds the path `../.claude/skills` instead of a link to the folder. After the steps above, run `git checkout -- .agents` in the repo to replace it with the real link. Claude Code reads `.claude/skills/` directly, so it works either way.

**Line endings.** We recommend turning `core.autocrlf` off for this repo. The repo uses LF (see `.editorconfig`), and Git for Windows often has the setting on, which checks files out with CRLF.

- When you clone: add `-c core.autocrlf=false` to `git clone`.
- In a clone you already have: commit or stash your changes first, because the last command overwrites tracked files. Then run these inside the repo:

  ```bash
  git config core.autocrlf false
  git rm --cached -r -q .
  git checkout HEAD -- .
  ```

## Commands

| Command                                    | What it does                                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------------- |
| `vp run dev`                               | Web app dev server on http://localhost:3000                                     |
| `vp check`                                 | Format, lint and type-check the whole repo                                      |
| `vp test`                                  | Every app's tests                                                               |
| `vp run ready`                             | Everything CI should pass: check, all tests, all builds                         |
| `vp run licenses:check`                    | Licence fields, SPDX headers and contract imports all match `LICENSING.md`      |
| `vp run contracts:ready`                   | Everything a change to the contracts has to pass. Needs Foundry                 |
| `vp run contracts:fork`                    | The contracts' tests on copies of Monad and its testnet                         |
| `vp run contracts:libs --check`            | `contracts/lib` matches its sources (without `--check`: writes it)              |
| `vp run skills:sync`                       | Refresh the package agent skills in `.claude/skills/` from installed packages   |
| `vp run fallow:report`                     | Fallow findings for this branch and the whole repo, in `.fallow/report.md`      |
| `vp outdated -r`                           | Outdated packages across all workspaces                                         |
| `vp add -E pkg@x.y.z --filter @phosmo/web` | Add a package to one workspace at an exact version (no `--filter` for the root) |

## Layout

| Path              | What                                                                |
| ----------------- | ------------------------------------------------------------------- |
| `apps/web/`       | SolidJS 2.0 web app, start mode with streaming SSR                  |
| `contracts/`      | [Instant launch contracts](contracts/README.md), own toolchain, MIT |
| `packages/score/` | Seed score formula, MIT                                             |
| `packages/abi/`   | Planned: generated ABIs and addresses per chain                     |
| `indexer/`        | Planned: Envio HyperIndex                                           |

## Decisions worth knowing

- **One toolchain:** Vite+ runs dev, build, test, lint (Oxlint), format (Oxfmt), type checks and tasks. All lint and format settings live in the root `vite.config.ts`.
- **Bun, with Node where Vite+ needs it:** Bun installs packages, runs the repo scripts in `scripts/` and runs the production server. Vite+ always runs its dev tooling on Node, so Node is pinned too.
- **Exact versions:** `package.json` pins exact versions and `bunfig.toml` keeps new ones exact, with a two-day minimum release age. Updates are deliberate.
- **Weekly updates:** [Renovate](https://docs.renovatebot.com/) (`renovate.json`) opens grouped patch and minor updates every Thursday morning (Berlin time), for versions at least two days old. Dev tooling, Vite+, Tailwind, CI and the lockfile refresh merge themselves once CI passes. App dependencies, pre-1.0 packages and packages that ship an agent skill wait for a review. Majors and new releases of the contract libraries come only when ticked on the Dependency Dashboard issue; security fixes come any day.
- **Skills can lag:** `vp run ready` doesn't check the synced skills, so a dependency update can land before its skill is synced. Run `vp run skills:sync` after merging one of the `skills` PRs.
- **`contracts/` at the top level:** it is not a deployed app, has its own toolchain and licence, and reaches the web app only through `packages/abi`.
- **Agent docs:** `AGENTS.md` files hold the instructions for coding agents (`CLAUDE.md` imports them). The package skills in `.claude/skills/` (Solid 2.0, ui-sdk, Modern Web Guidance, Fallow) are generated from the installed packages, so they match the pinned versions once synced. `.agents/skills` links to the same folder for other agents (see [Windows](#windows) if the link shows up as a file).

## Modern Web Guidance

Agents look up HTML, CSS and browser-API patterns with Google's [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) before writing them. Every agent gets the same pinned version through the repo, with nothing to install per person:

- **The tool:** `modern-web-guidance` is a root dev dependency. Its guides ship inside the package, so it runs offline: `vp exec modern-web-guidance search "light dismiss dialog"`, then `vp exec modern-web-guidance retrieve <id>`. Its README installs it with npx, which this repo blocks; don't use those steps.
- **The skill:** `vp run skills:sync` copies its `SKILL.md` into `.claude/skills/modern-web-guidance/`, rewriting the npx commands to `vp exec`. The sync fails if an upgrade changes the text it rewrites; adjust the rewrite in `scripts/sync-skills.ts`.
- **Browser support:** `.mwgrc` sets the Baseline target to `newly`, so guides drop fallbacks for Newly available features. When to use such a feature at all is the policy in `apps/web/AGENTS.md`: Widely available first, newer features as the exception.
- **Experimental features:** Origin Trial and volatile features stay gated, and the agent asks before using one. A deliberate project-wide opt-in is `vp exec modern-web-guidance set-allow-origin-trials` (or `set-allow-volatile-features`), committed as a change to `.mwgrc`.
- **Upgrading:** Renovate opens the update. After merging it, run `vp run skills:sync` and commit the result.
- **Telemetry:** the CLI reports usage, including search queries, to Google unless `DISABLE_TELEMETRY=1` is set. `.claude/settings.json` sets it for Claude Code; set it in your shell profile for other agents.

## Fallow

[Fallow](https://fallow.tools/) finds dead code, unused dependencies, duplication, complexity hotspots and import cycles. It reports; it doesn't block:

- **When:** `vp run fallow:report` before opening a PR. It prints the findings this branch introduced, for the PR description, and writes the full report, including the whole repo's backlog, to `.fallow/report.md` (git-ignored). It exits 0 whatever it finds, and `vp run ready` doesn't run it.
- **Findings are notes.** Fix one when it belongs to the change; the rest stay listed in the PR, for whoever picks them up.
- **Config:** `.fallowrc.jsonc`. It declares the entry points fallow can't see (the Solid plugin's generated entries and the file routes) and the exclusions, each with its reason. In the branch section, fallow flags every new exclusion as `weakened-test`, so reviewers see them.
- **Running it by hand:** `vp exec fallow` (everything), `vp exec fallow dead-code`, `vp exec fallow architecture`, `vp exec fallow duplication`, `vp exec fallow health`. Agents use the synced `fallow` skill.
- **Upgrading:** Renovate opens the update weekly, though fallow releases several times a week. After merging it, run `vp run skills:sync` and commit the result.
- **Telemetry** is off unless you turn it on. The CLI's daily release check is turned off in the report script; for manual runs, set `FALLOW_UPDATE_CHECK=off` in your shell profile if you want it off too.

## Licence

The app is source-available under the [Business Source License 1.1](LICENSE.txt), and each commit becomes AGPL v3 or later two years after it was published; the contracts, ABIs, score formula and claims portal are MIT. [LICENSING.md](LICENSING.md) lists what applies where, and [TRADEMARKS.md](TRADEMARKS.md) covers the Phosmo name and logo.
