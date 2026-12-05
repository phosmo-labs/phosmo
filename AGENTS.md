# Phosmo

Transparent, non-custodial launchpad for community tokens on Monad and EVM chains. The repo is public: secrets live only in git-ignored `.env` files, with every key listed in the matching `.env.example`.

## Layout

- `apps/web/`: SolidJS 2.0 app, start mode with streaming SSR. Read `apps/web/AGENTS.md` before working there.
- `docs/`: design decisions in `docs/design/`, and `docs/open-tasks.md`, the one list of open decisions and work. A new open item goes there, not into a doc.
- Planned, not set up yet: `contracts/` (Foundry and Solady, own toolchain; top level because it is not a deployed app; holds only its `LICENSE.txt` so far), `packages/abi/` (generated ABIs and addresses per chain, the only way the web app consumes contracts), `indexer/` (Envio HyperIndex).

## Toolchain

- Run everything through `vp`. Bun is the package manager underneath (`vp install`, `vp add`); the dev tooling runs on Node 26.14.0 from `.node-version`; the production server runs on Bun (`start`), with `start:node` as the Node fallback.
- Repo scripts in `scripts/` run on Bun (`bun scripts/<name>.ts`, exposed through `vp run <name>`), not `vpx`: write them with Bun APIs (`Bun.file`, `Bun.write`, `Bun.Glob`). The root `tsconfig.json` covers only root files and carries the Bun types. `run.cache` is on for scripts too, and a cache hit replays output without running the script: a script that writes or deletes files becomes a `run.tasks` entry with `cache: false` in the root `vite.config.ts`.
- Lint, format and type-check settings live only in the root `vite.config.ts`. Put package-specific rules in its `lint.overrides` / `fmt.overrides`: `vp check` ignores `lint` and `fmt` blocks in package configs.
- The formatter sorts imports (`fmt.sortImports`). It moves a comment that touches an import along with that import: leave a blank line between a file's header comment and its first import.
- `vp test` at the root runs each app's own Vitest config through `test.projects`.
- Add a package to the workspace that uses it, at an exact version: `vp add -E <pkg>@<version> --filter @phosmo/web` (`-D` for dev-only). Root-only tooling: run `vp add` at the root with no `--filter` (Bun has no `-w`). `bunfig.toml` enforces exact saves and a two-day minimum release age.
- `vp run` starts scripts in a clean environment, so shell variables such as `PORT` or `SESSION_SECRET` do not reach them (Bun still reads `.env` files on its own). Run the command directly when it needs them.
- Done means `vp run ready` passes: skills in sync, `vp check`, every test and every build.

## Licences

- Everything outside `contracts/` is `AGPL-3.0-or-later`; `contracts/` is MIT, and every Solidity file there starts with `// SPDX-License-Identifier: MIT`.
- `contracts/` stays MIT-clean: it imports only MIT-compatible code (Solady is MIT) and nothing from the rest of the repo.
- The Phosmo name, logo and identity are proprietary (`TRADEMARKS.md`): brand files added to the repo stay outside both licences.

## Commits

Conventional Commits: `type: lowercase description` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`). PR titles capitalise the description.

Format with `vp fmt` before each commit, not after every edit.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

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
