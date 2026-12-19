# @phosmo/web

The Phosmo web app: SolidJS 2.0 in start mode with streaming SSR, `@solidjs/router` with filesystem routes, and server functions. How the code is organised is in [AGENTS.md](AGENTS.md), written for coding agents but meant for people too.

## Local setup

The server needs a `SESSION_SECRET` of at least 32 characters (see `env.ts`). Create a git-ignored `.env` with a random one:

```bash
printf 'SESSION_SECRET=%s\n' "$(openssl rand -base64 32)" > apps/web/.env
```

Every variable the app reads is declared in `env.ts` and listed in `.env.example`.

## Scripts

Run them with `vp run <script>`, from here or from the root (`vp run @phosmo/web#<script>`).

| Script       | What it does                                                                    |
| ------------ | ------------------------------------------------------------------------------- |
| `dev`        | Dev server with SSR on port 3000 (`vp dev --port <n>` for another port)         |
| `build`      | Browser files to `dist/client`, the server to `dist/server`                     |
| `start`      | Runs the build on Bun (`bun dist/server/node.js`), which loads `.env` by itself |
| `start:node` | Runs the build on Node, loading `.env` with `--env-file-if-exists`              |
| `serve`      | Vite's preview server: a quick look, less like production than `start`          |
| `test`       | Vitest: component tests in jsdom, server tests in Node                          |
| `lint`       | Oxlint on `src` only (`vp check` already covers it)                             |

`vp run` starts scripts in a clean environment, so `PORT=4000 vp run start` still listens on 3000. Run the command itself when you need shell variables: `PORT=4000 bun dist/server/node.js`.

## Deployment

Not decided yet (step 1 tries Cloudflare Workers). The create-solid template's README had recipes for Node, Nitro, Cloudflare Workers and Netlify: it was `apps/web/TEMPLATE.md`, removed with the template's demo code, and is still in the git history (`git show baef8d8:apps/web/TEMPLATE.md`).
