# Open tasks

The one list of what is still open: decisions to make and work to do. Each line says what, when it's due (a trigger, not a date) and where the detail lives. The decision docs keep the reasoning and the how-to; this file keeps the list.

- **Adding:** a new open item goes here, not into an "Open" section of a doc.
- **Closing:** delete the line in the PR that settles it, and record the outcome in the doc it points to.
- **Issues:** when someone takes an item on, or it needs discussion between both of us, open a GitHub issue and link it from the line.

## UI

- **Screenshot regression** (Vitest browser mode). Now: the style pass settled the look. → `design/ui-components-plan.md`
- **`cn build` Vite plugin.** Only if bundle size matters. → `design/ui-components-plan.md`
- **Extract `components/ui` to `packages/ui`.** When a second consumer appears or the lint boundary leaks. It may go further one day: a general Solid UI library, usable outside Phosmo, as a package in this monorepo. So looks Phosmo doesn't use stay in code as options, like the `edge` sheet look. → `design/ui-components-plan.md`, "Already settled"
- **Later components** (search, date and time, image upload, hover card, pagination, alert dialog, scroll area, keyboard shortcuts, command palette). When their screen is built. → `design/ui-component-inventory.md`
- **Overlay tests in a real browser** (Vitest browser mode): focus trap, scroll lock, swipe to dismiss and the sheets, which jsdom can't run. Before the commit sheet ships. → `design/ui-components-plan.md`
- **Sheet driver**: ui-sdk's default, `auto`, moves a bottom sheet on a touch screen by native scrolling (`scroll-snap`); `pointer` is a spring that follows the finger. In Chrome's phone emulation `auto` stops about 20px past open and settles back only after release, while `pointer` stretches and springs back. On an iPhone both work: `auto` feels smoother and stretches as far as the finger goes, `pointer` stops. Only Drawer takes `driver`; Dialog sheets always use `auto`. Still to try on an Android phone; the switch in the Drawer demo on `/dev/ui` compares them. With `auto`, a sheet released early and gliding off the screen stays catchable for about 300 ms, so a swipe up brings it back; ui-sdk means it that way (vercel-labs/ui#2005), and `components/ui/swipe-close.tsx` closes Drawer and Dialog sheets once they leave the screen instead. Retest it on each ui-sdk upgrade while ui-sdk is in beta (steps in the file's header). Before the commit sheet ships. → `apps/web/src/components/ui/drawer.tsx`
- **ui-sdk backdrop flash**: when a sheet closes any way but a swipe, ui-sdk clears the backdrop's fade and inline opacity a frame before removing it, and Safari shows that frame at full dim (ui-sdk 0.1.0-beta.24; not reported yet). `data-closed:opacity-0` on `backdrop` in `components/ui/popup.tsx` covers it. On each ui-sdk upgrade, drop the class and close a Drawer with Cancel on an iPhone: no dark flash at the end means it can go.
- **Wallet logos**: the connect dialog needs MetaMask, Rabby and the others in `lib/web3-icons.tsx`. With the wallet connection. → `design/ui-component-inventory.md`
- **Logo**: the header shows a placeholder wordmark. When the brand files are ready. → `apps/web/src/components/app/logo.tsx`
- **Selected chip in Figma**: Discover's selected status chip has its top border a step lighter in dark, a new token `border-lit`; add it to the "Phosmo / Product" library. With the next design sync. → `apps/web/src/styles/tokens.css`
- **Network filter counts**: the wireframe's network menu shows how many seeds each network has. When the multi-network flag turns on. → `apps/web/src/components/discover/seed-filters.tsx`
- **Explorer links for Address**: link a contract, wallet or transaction to the chain's explorer. With the chain config. → `apps/web/src/components/ui/address.tsx`
- **Amount parsing**: AmountInput holds a decimal string; parse it to a bigint (viem's `parseUnits` or our own) when the CommitBox submits. With the contracts package. → `design/ui-component-inventory.md`

## Fonts

- **Phosmo Sans in dense tables** at 12–13 px: if it feels wide, a narrower `wdth` needs a build from the official release, which renders small text differently (the Fontsource file pins the width). With the Table component. → `design/typography-decision.md`, "Phosmo Sans"
- **Instrument Serif**: use it at all, and does it pair with Phosmo Sans? Try it on the hero first. → `design/typography-decision.md`

## Product

- **Seed/sprout wording**: keep it or not. Judge in real screens. → `design/app-structure.md`
- **Browse page** behind Discover's "View all seeds": like Discover with the cards laid out differently, and where the header search may lead. A future idea, not designed. → `design/discover.md`, "View all seeds"
- **Review the seed page mockups and the touch card legend** ("Combined direction" page, drafted 10 December 2026 for a live seed with a wallet connected): the desktop columns, the mobile accordion and commit bar, and the "How to read a card" sheet. Next design review. → `design/discover.md`, "Touch"
- **Seed page states** beyond live: upcoming, launched, failed, refund-only, no wallet and wrong network. After the live mockups are reviewed. → `design/app-structure.md`, "Seed page"
- **Score factors that hardly grade**: the concept sends at least half the MON to the pool, where MON split already scores full, so that factor never loses a point; founder and treasury share loses points only once a treasury lifts the total past 15%. A card's score tip mostly names vesting, founder MON and founder buying. Decide whether the two should grade within the bounds. With the founders' formula questions. → `design/score-formula.md`
- **Networks after Monad**, and the commit currency on them (each chain's native token instead of MON). → `design/app-structure.md`

## Platform

- **Seeds from the indexer**: Discover reads mock seeds and fixed platform numbers behind `lib/seeds.ts`; the indexer replaces the two query bodies, and the types in `lib/seed.ts` stay the contract. With the indexer. → `apps/web/src/server/seeds-mock.ts`
- **Seed page URL**: cards link to `/seed/<chain>-<address>`, a 404 until the page exists. Settle the shape with the seed page. → `apps/web/src/lib/seed.ts`
- **Wallet connection**: Connect wallet is a disabled placeholder and `isWalletConnected()` always says no, so Discover always shows the hero. With the wallet connection. → `apps/web/src/lib/wallet.ts`

- **Lighthouse** performance and SEO on a production build (the ui-sdk spike likely measured the dev server). → `design/ui-library-decision.md`
- **SSR on Cloudflare Workers**: test it on the deploy once the start-mode app is deployed there. → `design/ui-library-decision.md`
- **Tighten `main`'s ruleset** (`repo-default`): require the `ready` and `gitleaks` checks, with the repo admins on the bypass list so a quick fast-forward push still works. Later: forbid direct pushes and require a pull request. Now: turn on the checks, in GitHub's settings. → `.github/workflows/ci.yml`
- **CODEOWNERS** (`@notchus` and the other founder), for example to ask the other founder's approval on `contracts/` and `.github/`. When two reviewers would not slow us down. → `.github/workflows/ci.yml`
