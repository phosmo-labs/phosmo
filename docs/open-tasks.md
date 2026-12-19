# Open tasks

The one list of what is still open: decisions to make and work to do. Each line says what, when it's due (a trigger, not a date) and where the detail lives. The decision docs keep the reasoning and the how-to; this file keeps the list.

- **Adding:** a new open item goes here, not into an "Open" section of a doc.
- **Closing:** delete the line in the PR that settles it, and record the outcome in the doc it points to.
- **Issues:** when someone takes an item on, or it needs discussion between both of us, open a GitHub issue and link it from the line.

## UI

- **Screenshot regression** (Vitest browser mode). Now: the style pass settled the look. → `design/ui-components-plan.md`
- **`cn build` Vite plugin.** Only if bundle size matters. → `design/ui-components-plan.md`
- **Extract `components/ui` to `packages/ui`.** When a second consumer appears or the lint boundary leaks. It may go further one day: a general Solid UI library, usable outside Phosmo, as a package in this monorepo. So looks Phosmo doesn't use stay in code as options, like the `edge` sheet look. → `design/ui-components-plan.md`, "Already settled"
- **Later components** (search, date and time, image upload, pagination, alert dialog, scroll area, keyboard shortcuts, command palette). When their screen is built. → `design/ui-component-inventory.md`
- **Overlay tests in a real browser** (Vitest browser mode): focus trap, scroll lock, swipe to dismiss and the sheets, which jsdom can't run. Before the commit sheet ships. → `design/ui-components-plan.md`
- **Sheet driver**: ui-sdk's default, `auto`, moves a bottom sheet on a touch screen by native scrolling (`scroll-snap`); `pointer` is a spring that follows the finger. In Chrome's phone emulation `auto` stops about 20px past open and settles back only after release, while `pointer` stretches and springs back. On an iPhone both work: `auto` feels smoother and stretches as far as the finger goes, `pointer` stops. Only Drawer takes `driver`; Dialog sheets always use `auto`. Still to try on an Android phone; the switch in the Drawer demo on `/dev/ui` compares them. With `auto`, a sheet released early and gliding off the screen stays catchable for about 300 ms, so a swipe up brings it back; ui-sdk means it that way (vercel-labs/ui#2005), and `components/ui/swipe-close.tsx` closes Drawer and Dialog sheets once they leave the screen instead. Retest it on each ui-sdk upgrade while ui-sdk is in beta (steps in the file's header). Before the commit sheet ships. → `apps/web/src/components/ui/drawer.tsx`
- **ui-sdk backdrop flash**: when a sheet closes any way but a swipe, ui-sdk clears the backdrop's fade and inline opacity a frame before removing it, and Safari shows that frame at full dim (ui-sdk 0.1.0-beta.24; not reported yet). `data-closed:opacity-0` on `backdrop` in `components/ui/popup.tsx` covers it. On each ui-sdk upgrade, drop the class and close a Drawer with Cancel on an iPhone: no dark flash at the end means it can go.
- **Wallet logos**: the connect dialog needs MetaMask, Rabby and the others in `lib/web3-icons.tsx`. With the wallet connection. → `design/ui-component-inventory.md`
- **Raise past its target**: can a presale raise more than its target? Progress caps at 100% for now; if it can, show the target as a marker and let the fill run on. With the contract rules. → `apps/web/src/components/ui/progress.tsx`
- **Shapes as the default avatar look**: Avatar's `look="shapes"` (one bold shape on a disc of the address's hue) is used only for founder faces on cards for now, where it reads at 18px, dimmed and at 1x. It has real potential as the default everywhere, so a founder looks the same on a card and on their profile. Weigh it against squares, which tell lookalike addresses apart better (shapes give 41 marks times the hue; two faces look alike about 1 in 300 times). Decide when profiles or wallet screens get their avatars. → `apps/web/src/components/ui/avatar.tsx`
- **Tokens back to Figma**: the Discover review added `accent-border`, `accent-border-hover`, `card-hover`, `band-text`, `edge-plate-ring`, `edge-plate-top`, `edge-plate-line`, `plate-key`, `plate-key-hover`, `plate-key-pressed`, `shadow-plate-key`, `avatar-edge` and the `stamp-*` paints, strengthened `card-hover-border` in both themes, darkened the accent and danger hover and pressed steps, and raised the light picture glow to 7.5 %. Match them in "Phosmo / Product". → `apps/web/src/styles/tokens.css`
- **Picture glow in Firefox**: the token card's glow (`picture-glow`, a radial gradient in `color-mix()`) and its band were checked in Chrome and Safari, not yet in Firefox. Before Discover ships. → `apps/web/src/styles/utilities.css`
- **Token table rows in Safari**: each row of Discover's table is one link, stretched from the token's name. WebKit before 2026 doesn't make a relative `<tr>` the containing block of that link (bug 240961), so every row would open the last token; the rows carry `transform: translate(0)`, which does. Checked in Chrome only: click a few rows in Safari 17 and 18. Before Discover ships. → `apps/web/src/components/discover/token-table.tsx`
- **Sparklines**: a small 24h price line on each table row and on each phone card, as on pools.xyz, whose phone cards carry it at the right, above the holders. Needs each token's price history. With the indexer. → `design/discover.md`, "Cards and table"
- **Token table liquidity**: the pool's depth per token, as a column or only on the token page. Needs the pool's reserves. With the indexer. → `design/discover.md`, "The token table (v1)"
- **Picture colour at upload**: cards tint with the token's picture colour; the mock tokens set it by hand, and a token without one takes its hue from its address. Take it from the picture when it is uploaded. With the create flow. → `apps/web/src/lib/picture-color.ts`
- **Router query proxies**: `location.query` and the `useSearchParams()` params make a memo on the router's owner the first time each key is read, which Solid flags as `RUN_WITH_ANCESTOR_OWNER`; Discover, the header and search read `location.search` instead. Report it to `@solidjs/router`, and go back to `useSearchParams` once it's fixed. → `apps/web/src/lib/tokens.ts`
- **Explorer links for Address**: link a contract, wallet or transaction to the chain's explorer. With the chain config. → `apps/web/src/components/ui/address.tsx`
- **Amount parsing**: AmountInput holds a decimal string; parse it to a bigint (viem's `parseUnits` or our own) when the CommitBox submits. With the contracts package. → `design/ui-component-inventory.md`

## Fonts

- **Instrument Serif**: use it at all, and does it pair with Phosmo Sans? Try it on the hero first. → `design/typography-decision.md`

## Product

- **Seed/sprout wording**: keep it or not. Judge in real screens. → `design/app-structure.md`
- **Hero** content, and how far the Y2K-material style goes. → `design/app-structure.md`
- **Countdown explainer**: the wording of the Launching soon lane's info button is a first draft (commits wait in escrow, one price for all at launch, refunds if it misses). Check it against the contract rules. With the contracts. → `apps/web/src/components/discover/lane-slot.tsx`
- **Score page**: "How the score works" (`/score`, where a card's score links) is a first draft. It names the quick-launch score's six factors without weights, which aren't set yet: `design/score-formula.md` is the seed formula. It also says the score is final at launch; check that against founder locks, which can be extended after launch. With the quick-launch score formula. → `apps/web/src/routes/score.tsx`
- **Trending's measure**: Trending, the default chip, ranks by new holders in the last 24h, a raw count of wallets. Fresh wallets buying dust fake it cheaply, and it favours tokens that already draw a crowd. Decide what counts: only buyers above a minimum, net of holders who sold out, or weighted by amount. With the indexer. → `design/app-structure.md`
- **Linked socials**: pools.xyz has a "Linked X" chip for tokens whose creator linked an X account. Founders here are wallets, some with a name, and sign their declaration, but link no social accounts. Decide whether founders can link X or others, how that is checked, and where it shows: the token page, a signal or a chip. With the create flow. → `design/app-structure.md`
- **Networks after Monad**, and the commit currency on them (each chain's native token instead of MON). Discover then gets an "All networks" menu beside the view switch, as on pools.xyz, and each token shows its network, which pools.xyz does with a small chain logo beside the age. → `design/app-structure.md`
- **Launch type menu**: three groups, kept apart from the start: instant launches (no countdown), countdown launches (a window of up to an hour) and Phosmo launches (seeds). Not needed in v1; once more than one group is live, an "All tokens" menu beside the view switch, as on pools.xyz, picks between them, possibly instead of the planned Seeds tab. Until then, the token data and the indexer record each token's launch type, so the menu needs no migration. pools.xyz also marks the type with a small badge on each token's picture. Decide the menu with the seed pages. → `design/app-structure.md`
- **Seed designs**, parked with Seeds: the seed page mockups and the touch "How to read a card" sheet ("Combined direction" page, drafted 10 December 2026) wait for review, and the seed page's states beyond live for design. With the presale launch. → `design/discover.md`, "Touch"

## Platform

- **Tokens from the indexer**: Discover reads mock tokens behind `lib/tokens.ts`; the indexer replaces the three query bodies, and the types in `lib/token.ts` stay the contract. With the indexer. → `apps/web/src/server/tokens-mock.ts`
- **Token page URL**: cards link to `/token/<chain>-<address>`, "View all tokens" to `/tokens` and "Launch a token" to `/create`, each a 404 until its page exists. Settle the shapes with those pages. → `apps/web/src/lib/token.ts`
- **Wallet connection**: Connect wallet is a disabled placeholder and `isWalletConnected()` always says no, so Discover always shows the hero. With the wallet connection. → `apps/web/src/lib/wallet.ts`
- **Lighthouse** performance and SEO on a production build (the ui-sdk spike likely measured the dev server). → `design/ui-library-decision.md`
- **SSR on Cloudflare Workers**: test it on the deploy once the start-mode app is deployed there. → `design/ui-library-decision.md`
- **Tighten `main`'s ruleset** (`repo-default`): require the `ready` and `gitleaks` checks, with the repo admins on the bypass list so a quick fast-forward push still works. Later: forbid direct pushes and require a pull request. Now: turn on the checks, in GitHub's settings. → `.github/workflows/ci.yml`
- **CODEOWNERS** (`@notchus` and the other founder), for example to ask the other founder's approval on `contracts/` and `.github/`. When two reviewers would not slow us down. → `.github/workflows/ci.yml`

## Licensing

- **Licence check in `ready`**: `vp run licenses:check` runs only by hand for now. Add it back to `ready` (and so CI) once `contracts/` holds real Solidity files or packages are added often, so a missing SPDX header or `license` field can't slip through. → `scripts/check-licenses.ts`
- **Contributor grant**: before outside PRs are allowed, a short grant (or a CLA bot) that lets the founders relicense contributions, as the BSL and a later company need. When the repo opens to PRs. → `LICENSING.md`, "Contributions"
- **Company as Licensor**: once Phosmo is a company, make it the Licensor in `LICENSE.txt` and the copyright holder in the MIT licences. → `LICENSING.md`
