# Phosmo

Transparent, non-custodial launchpad for community tokens on Monad and EVM chains. The repo is public: secrets live only in git-ignored `.env` files, with every key listed in the matching `.env.example`.

## Layout

- `apps/web/`: SolidJS 2.0 app, start mode with streaming SSR. Read `apps/web/AGENTS.md` before working there.
- `docs/`: design decisions in `docs/design/`, and `docs/open-tasks.md`, the one list of open decisions and work. A new open item goes there, not into a doc.
- `packages/score/`: the seed score formula (`@phosmo/score`), a pure TypeScript package. See `docs/design/score-formula.md`.
- `contracts/`: the instant launch's Solidity contracts (Foundry, Solady, Uniswap v4), with their own toolchain. Read `contracts/AGENTS.md` before working there.
- Planned, not set up yet: `packages/abi/` (generated ABIs and addresses per chain, the only way the web app consumes contracts), `indexer/` (Envio HyperIndex).

## Toolchain

- Run everything through `vp`. Bun is the package manager underneath (`vp install`, `vp add`); the dev tooling runs on the Node version in `.node-version`; the production server runs on Bun (`start`), with `start:node` as the Node fallback.
- Agents never send a transaction, deploy or handle a private key. `.claude/hooks/no-transactions.sh` stops the Foundry commands that would.
- Repo scripts in `scripts/` run on Bun (`bun scripts/<name>.ts`, exposed through `vp run <name>`), not `vpx`: write them with Bun APIs (`Bun.file`, `Bun.write`, `Bun.Glob`). The root `tsconfig.json` covers only root files and carries the Bun types. `run.cache` is on for scripts too, and a cache hit replays output without running the script: a script that writes or deletes files becomes a `run.tasks` entry with `cache: false` in the root `vite.config.ts`.
- Lint, format and type-check settings live only in the root `vite.config.ts`. Put package-specific rules in its `lint.overrides` / `fmt.overrides`: `vp check` ignores `lint` and `fmt` blocks in package configs.
- The formatter sorts imports (`fmt.sortImports`). It moves a comment that touches an import along with that import: leave a blank line between a file's header comment and its first import.
- `vp test` at the root runs each app's own Vitest config through `test.projects`.
- Add a package to the workspace that uses it, at an exact version: `vp add -E <pkg>@<version> --filter @phosmo/web` (`-D` for dev-only). Root-only tooling: run `vp add` at the root with no `--filter` (Bun has no `-w`). `bunfig.toml` enforces exact saves and a two-day minimum release age.
- `vp run` starts cached scripts and tasks in a clean environment, so shell variables such as `PORT` or `SESSION_SECRET` do not reach them (Bun still reads `.env` files on its own). Run the command directly when it needs them. Uncached ones, `dev` among them, get the full environment.
- Done means `vp run ready` passes: `vp check`, the licence check, every test and every build. It leaves out the contracts, which need Foundry: after a change there, `vp run contracts:ready` has to pass too.
- Renovate (`renovate.json`) updates dependencies weekly, so synced skills in `.claude/skills/` can lag: each names its package version in a comment under the frontmatter. If that differs from the installed version, trust the package, and run `vp run skills:sync` as its own commit, never on a Renovate branch.
- CI (`.github/workflows/ci.yml`) runs `vp run ready` on every pull request and on pushes to `main`, plus a gitleaks scan of the history. `contracts.yml` tests the contracts when they change; it isn't a required check. Fallow is not part of either.

## Fallow

Fallow reports dead code, duplication, complexity and import cycles. Its findings are notes for the PR, not a gate: they never block work, and `vp run ready` does not run it.

- Before opening a PR, run `vp run fallow:report` (for a stacked PR, `vp run fallow:report -- --base <base branch>`). Put its output, the findings for this branch, in the PR description under **Fallow**, in a sentence or a short list. `.fallow/report.md` holds the full report, with the whole repo's backlog.
- Don't fix findings unless the user asks, or the finding is in code this change wrote and the fix is small and in scope. List the rest; don't run `fallow fix` on your own.
- A false positive goes into `.fallowrc.jsonc` with a comment saying why, or gets an inline `// fallow-ignore-next-line <type> -- <reason>`. A new entry point (a file only a plugin or the router loads) goes into its `framework` entry. Then check with `vp exec fallow project info --entry-points`.
- The `fallow` skill has the commands. Run it as `vp exec fallow …`, with `--format json --quiet` when you parse the output.

## Licences

- `LICENSING.md` is the one map of what licence applies where; update it when a folder or package is added. The app and everything else is `BUSL-1.1` (each commit turns AGPL-3.0-or-later after two years). `contracts/`, `packages/score`, `packages/abi` and the claims portal are MIT, each with its own `LICENSE.txt`.
- Every `package.json` has a `license` field matching that map, and every Solidity file outside `contracts/lib/` starts with `// SPDX-License-Identifier: MIT`. `vp run licenses:check`, part of `vp run ready`, checks both, and that everything `contracts/src` imports is MIT.
- MIT code stays MIT-clean: it imports only MIT-compatible code (Solady is MIT) and nothing from the BSL folders. The BSL app may import the MIT packages.
- The Phosmo name, logo and identity are proprietary (`TRADEMARKS.md`): brand files added to the repo stay outside every licence and get listed in `LICENSING.md`.
- The repo takes no outside contributions yet. Opening it to PRs needs a contributor grant first (see `docs/open-tasks.md`).

## Commits

Conventional Commits: `type: lowercase description` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`). PR titles capitalise the description.

Branches are named the same way, `type/kebab-description` (`feat/token-page-wallet`). Rename a generated `claude/…` branch before its first push: renaming it later closes its PR.

Format with `vp fmt` before each commit, not after every edit.

PRs land as one squash commit with a freshly written summary, not the branch's commit list or the PR description. `main` stays linear: never merge a branch into it locally and push. Load the `commit-and-merge` skill before writing a commit message or merging a PR.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Imports

Import `defineConfig` from `vite-plus` in `vite.config.ts`. Import test APIs (`describe`, `it`/`test`, `expect`, `vi`, hooks) from `vite-plus/test`, not from `vitest` or `@jest/globals`. A single `vite-plus` install provides them; `vp test` resolves its bundled Vitest 5 even if `vitest` is not in `package.json`, so run `tsc` and `vp lint` to catch leftover `vitest` imports that npm hoisting masks.

- Keep test configuration in the `test` block of `vite.config.ts` and remove `vitest.config.*` — Vitest loads `vitest.config.*` before `vite.config.ts` and ignores `test` settings in `vite.config.ts` while it exists.
- Custom matchers (`expect.extend`): declare methods directly on `interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown>` inside `declare module 'vite-plus/test'` with `import 'vite-plus/test'`. Keeping `declare module 'vitest'` requires a direct `vitest` dependency pinned to Vite+'s exact bundled version. Return `R` for synchronous matchers and `Promise<void>` for asynchronous matchers. Avoid legacy `Assertion<T>` declarations that return the received type, `unknown` or `any`. Keep generic defaults identical or `tsc` reports `TS2428`.
- Register jest-dom matchers with `import '@testing-library/jest-dom/vitest'` in a file listed in `test.setupFiles` or in each test file that uses them. The root entry targets Jest. For type checking, include the TypeScript setup file in `tsconfig.json` or add `@testing-library/jest-dom/vitest` to `compilerOptions.types`. The `types` entry loads declarations only. With jest-dom `<8` or `TS2428`/`TS2320` in `node_modules` `.d.ts` files, set `skipLibCheck: true` and verify matcher types in `.ts` files with `@ts-expect-error` probes. For global test types without a direct `vitest` dependency, use `"vite-plus/test/globals"` in `tsconfig.json` `types` instead of `"vitest/globals"`.
- Migrating from Jest? Follow `node_modules/vite-plus/docs/guide/migrate-jest.md`: `vp migrate` does not convert Jest tests or config. Move `jest.config.*` into `test` in `vite.config.ts` (merge `setupFiles` + `setupFilesAfterEnv` into `test.setupFiles`), convert `jest.*` to `vi` from `vite-plus/test`, rewrite `moduleNameMapper` aliases/extension regexes (anchor with `^.*` and absolute paths), remove `'jest'` from `tsconfig` `types`, and uninstall `jest`, `ts-jest`/`babel-jest`, `@types/jest`, and `jest-environment-*`.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
