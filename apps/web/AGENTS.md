# apps/web

SolidJS 2.0 in start mode: streaming SSR, server functions and filesystem routes, built by `@solidjs/vite-plugin`.

## Solid 2.0

Write every Solid API from the skills and the installed typings: remembered Solid is mostly 1.x or React, and 2.0 differs from both.

- `solid-2.0`: read before writing or reviewing any component, signal, store, effect or async code.
- `solid-2.0-cheatsheet`: exact signatures, and every removed 1.x API with its replacement.
- `reactivity-diagnostics`: maps a `[CODE]` from the console or a test to its repair. Fix the cause; a silenced diagnostic (`untrack`, a cast, a suppression) is still a bug.
- `server-components`: `"use server"` functions that return markup, and their slots.
- `agent-loops`: prove reactive code is quiet with `@solidjs/diagnostics` evidence; the dev server serves it at `/__solid/diagnostics`.
- Beyond the skills, check the typings under `apps/web/node_modules/<pkg>` (the skills' `node_modules/...` paths resolve there), then https://v2.solidjs.com/llms.txt. Still unclear: ask before using the API.
- For Solid and ui-sdk, the installed docs win over `ctx7`, Context7 and web search, which may describe another version: the synced skills, then `apps/web/node_modules/<pkg>` (`@ui-sdk/solid/docs/llms.txt` first for ui-sdk).
- **A bug that may be ui-sdk's: update ui-sdk before anything else.** Before you reproduce, diagnose or work around something a ui-sdk component does (a sheet, a popup, focus, dismissal, the top layer), run `vp outdated --filter @phosmo/web "@ui-sdk/*"`. If a newer release is out, update both packages to it (`vp add -E @ui-sdk/core@<version> @ui-sdk/solid@<version> --filter @phosmo/web`, then `vp run skills:sync`) and retest the bug on it first. ui-sdk is in beta and ships every few days, and Renovate checks only weekly.
- The Solid skills, `ui-sdk` and `modern-web-guidance` in `.claude/skills/` are generated from the installed packages (`scripts/sync-skills.ts` lists them). After upgrading one of those packages, run `vp run skills:sync`.
- After a ui-sdk upgrade, while ui-sdk is in beta, retest swipe-to-close and snap-back on an iPhone: steps in the headers of `src/components/ui/swipe-close.tsx` and `src/components/ui/snap-back.ts`.

## Browser support

The target is Baseline Newly available: `.mwgrc` at the repo root sets `"baseline": "newly"`, and the build targets `esnext`. That is how far the app may go, not how far it should go by default.

- **Baseline Widely available is the rule.** Reach for it first, even when a newer feature would also work.
- **Newly available is the exception.** Use such a feature only when it clearly beats the widely available way: it removes JavaScript, a dependency or a workaround, or it fixes accessibility or a real UX problem. It then needs no fallback or polyfill. Name the feature and the reason in your summary.
- **Limited availability** (not yet in every major engine): only when the user asks for it, or as progressive enhancement the page works fine without. Feature-detect it (`@supports`, `"x" in obj`) and add no polyfill.
- **Origin Trial and volatile features** are gated in `.mwgrc`. Never unlock them, edit `.mwgrc` or run its `set-*` commands; if one would help, say so and let the user decide.
- **Look it up, don't remember it.** Before writing HTML, CSS or client-side JS for a UI pattern or browser API, run the `modern-web-guidance` skill: `vp exec modern-web-guidance search "<2–5 word query>"`, then `retrieve` the matching guide. Its guides show how and give each feature's Baseline status; this policy decides whether to use it.
- **Phosmo's skills come first.** Its guides use plain HTML: for a component that `components/ui` wraps, ui-sdk owns behaviour (focus, dismissal, ARIA) and `phosmo-ui` owns styling. Take from a guide what fits inside them, and don't replace a ui-sdk part with a native element unless the user asks.

## Structure

- Routes are files in `src/routes/` (nested convention of `filesystem-routing`), handed to `@solidjs/router` in `src/router.ts`. `[id]` is a param, `[[id]]` optional, `[...rest]` a splat, `(group)/` adds no URL segment, `name.tsx` beside a `name/` folder is that folder's layout.
- A route module exports `default` (the page), `route` (`preload`, run as navigation starts) and/or `GET`/`POST`/... (an API route, served by `createAPIHandler` in `src/middleware.ts`).
- Imports: `~/` is `src/` (`paths` in `tsconfig.json`, read by Vite through `resolve.tsconfigPaths`). Use `~/…` across folders and `./…` only within one folder.
- A page's title and description go in `<PageMeta>` (`src/components/app/page-meta.tsx`), never in `Title` and `Meta` of its own: it fills the tags of a shared link's preview too. A page with no picture of its own shows the site's. How previews and a token's drawn picture work: `docs/design/link-previews.md`.
- Build links from the typed `paths` exported by `src/router.ts`.
- `src/Document.tsx` is the HTML shell, `src/App.tsx` the root layout.
- Server work goes in `"use server"` functions, wrapped in `query()` for reads and `formAction()` for form writes (both `@solidjs/router`); other mutations use `action()` from `solid-js` (see the `solid-2.0` skill). A module that must never reach the browser starts with `import "server-only"`, so the build fails if client code imports it.
- A server function that changes data checks who is signed in itself, from the session: anyone can call it directly, so hiding the form or the button is only cosmetic.
- Anyone can call any server function with any arguments, and their types aren't checked: cut or refuse a text before matching it against a list, as `checkedFilter` in `src/lib/tokens.ts` does. One slow call holds up every visitor.
- A page loads only what `src/server/security-headers.ts` allows, today our own origin and `data:` pictures, and no other site can frame it. Code that needs another origin (an RPC endpoint, the pictures' host) adds it there; the browser console names what was blocked.
- Declare every environment variable in `env.ts`: `server` keys are validated when the server boots, `VITE_` `client` keys are baked into the bundle at build time and are public.
- `file-routes.d.ts` and `solid-env.d.ts` are generated on every dev run and build: commit them, edit neither.
- UI: read the `phosmo-ui` skill before building or styling a component or page, and the `ui-sdk` skill for component behaviour. Wrappers live in `src/components/ui/`, tokens and theme in `src/styles/`, the dev-only workbench at `/dev/ui`.
- The wallet: `src/lib/wallet.ts` is the one place to ask about it and to connect. It loads `wallet-client.ts` (wagmi, viem) on demand, in the browser: never import that file, `@wagmi/core` or viem's clients statically from a page. Networks live in `src/lib/chains.ts`. Tests use the mock wallet in `src/lib/test-wallet.ts`.
- `src/server/session.ts` is signed cookie sessions (`SESSION_SECRET`), kept from the create-solid template for sign-in; nothing reads it yet.

## Tests

`vp test` runs the jsdom and server tests. A server test that needs a whole page or route starts the real server with `startSite` (`src/server/test-site.ts`). What jsdom can't do (focus traps, scroll lock, touch, paint) is tested in a real Chromium, which `vp test` and `vp run ready` skip. Install it once: `vp exec --filter @phosmo/web playwright install chromium --only-shell`.

### In a browser

`vp run @phosmo/web#test:browser` takes about 10 seconds; run it after changing an overlay in `src/components/ui/` or upgrading ui-sdk. The file name picks the screen:

- `*.browser.test.tsx`: desktop, 1280×800, mouse and keyboard.
- `*.phone.browser.test.tsx`: 390×844 with touch, where overlays become bottom sheets.

Writing and running them:

- Use the helpers in `src/components/ui/browser-testing.tsx` for input: they send real touches, wheel turns and key presses through Chrome's debugger, while `fireEvent` only fakes the event. Checks every overlay shares are in `browser-suites.tsx`.
- `vitest-browser-setup.ts` has none of `vitest-setup.ts`'s stubs; keep it that way, or the test checks the stub.
- To run one file, from `apps/web`: `BROWSER_TESTS=1 vp test --project phone drawer`. `--project` matches nothing from the repo root.
- Chromium is not Safari. Only an iPhone shows Safari's own glide and rubber band, its toolbars and its paint bugs, and whether a ui-sdk workaround can go. The header of each workaround file has the steps.

### Screenshots

`core.screenshot.browser.test.tsx` draws the core components in dark and light. No images are committed: macOS and Linux draw text differently, so both sides of a comparison come from one machine, and any real difference then counts.

1. On the commit to compare with, before your change: `vp run @phosmo/web#screenshots:save`. It writes to the git-ignored `.vitest/references/`.
2. After the change: `vp run @phosmo/web#screenshots:compare`. A failure prints the paths of the reference, actual and diff images. Look at them; if the change is wanted, there is nothing to update.

CI does the same for a pull request against its base, in the `screenshots` job, and uploads the images when they differ. A visible change, wanted or not, and a new scene don't fail it: a comment on the pull request lists them, and later runs edit that comment. Look at the images before merging. The job is red only when a scene breaks. Keep scenes free of live dates, random data and animation.

### State shared between files

In the jsdom and server projects, test files share a worker and its jsdom (`isolate: false`), so module state, globals (stubbed ones and fake timers too), `localStorage`, `<html>` attributes and nodes outside the rendered container carry into the next file.

A test that fails in the full run but passes alone (`vp test <file>`) points to such a leak:

1. Reproduce it in one worker: `vp test --maxWorkers=1`. If that passes, run `vp test --maxWorkers=1 --sequence.shuffle` a few times; `--sequence.seed=<printed seed>` repeats an order.
2. Confirm it: the same command plus `--isolate` passes.
3. Find the leftover, which the assertion output often shows, and undo it where it is created: in that test file's `afterEach`, or in `vitest-setup.ts` when a library creates it. Keep `isolate: false`.

## Done

`vp check` and `vp test` pass (and `test:browser` after an overlay change), and the changed pages render with no Solid `[CODE]` warning in the browser console.
