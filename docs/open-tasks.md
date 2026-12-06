# Open tasks

The one list of what is still open: decisions to make and work to do. Each line says what, when it's due (a trigger, not a date) and where the detail lives. The decision docs keep the reasoning and the how-to; this file keeps the list.

- **Adding:** a new open item goes here, not into an "Open" section of a doc.
- **Closing:** delete the line in the PR that settles it, and record the outcome in the doc it points to.
- **Issues:** when someone takes an item on, or it needs discussion between both of us, open a GitHub issue and link it from the line.

## UI

- **Style pass**: one look review across all components (button weight, press feedback, disabled look, …). Now: every component group is on `/dev/ui`. → `design/style-pass.md`
- **Final radius** (8, 9 or 10 px). When Button, Input and Card exist on `/dev/ui`. → `design/ui-components-plan.md`
- **Screenshot regression** (Vitest browser mode). Once the look is settled. → `design/ui-components-plan.md`
- **`cn build` Vite plugin.** Only if bundle size matters. → `design/ui-components-plan.md`
- **Extract `components/ui` to `packages/ui`.** When a second consumer appears or the lint boundary leaks. It may go further one day: a general Solid UI library, usable outside Phosmo, as a package in this monorepo. So looks Phosmo doesn't use stay in code as options, like the `edge` sheet look. → `design/ui-components-plan.md`, "Already settled"
- **Later components** (search, date and time, image upload, hover card, pagination, alert dialog, scroll area, keyboard shortcuts, command palette). When their screen is built. → `design/ui-component-inventory.md`
- **Overlay tests in a real browser** (Vitest browser mode): focus trap, scroll lock, swipe to dismiss and the sheets, which jsdom can't run. Before the commit sheet ships. → `design/ui-components-plan.md`
- **Sheet driver**: ui-sdk's default, `auto`, moves a bottom sheet on a touch screen by native scrolling (`scroll-snap`); `pointer` is a spring that follows the finger. In Chrome's phone emulation `auto` stops about 20px past open and settles back only after release, while `pointer` stretches and springs back. On an iPhone both work: `auto` feels smoother and stretches as far as the finger goes, `pointer` stops. Only Drawer takes `driver`; Dialog sheets always use `auto`. Still to try on an Android phone; the switch in the Drawer demo on `/dev/ui` compares them. `auto` has a ui-sdk bug: a sheet released early and gliding off the screen stays open for about 300 ms, so a swipe up brings it back (vercel-labs/ui#2005). `components/ui/swipe-close-fix.tsx` works around it for Drawer and Dialog. On each ui-sdk upgrade, check the issue; once it's fixed, remove the file and its test, undo the lines marked `swipe-close-fix` in `dialog.tsx` and `drawer.tsx`, and swipe a Drawer down gently on a phone and up at once: it must stay closed. Before the commit sheet ships. → `apps/web/src/components/ui/drawer.tsx`
- **ui-sdk backdrop flash**: when a sheet closes any way but a swipe, ui-sdk clears the backdrop's fade and inline opacity a frame before removing it, and Safari shows that frame at full dim (ui-sdk 0.1.0-beta.24; not reported yet). `data-closed:opacity-0` on `backdrop` in `components/ui/popup.tsx` covers it. On each ui-sdk upgrade, drop the class and close a Drawer with Cancel on an iPhone: no dark flash at the end means it can go.
- **Wallet logos**: the connect dialog needs MetaMask, Rabby and the others in `lib/web3-icons.tsx`. With the wallet connection. → `design/ui-component-inventory.md`
- **Raise past its target**: can a presale raise more than its target? Progress caps at 100% for now; if it can, show the target as a marker and let the fill run on. With the contract rules. → `apps/web/src/components/ui/progress.tsx`
- **Score levels**: where Weak, Fair and Strong start. ScoreBar uses below 40 and below 70 as placeholders. With the score method page. → `apps/web/src/components/ui/score-bar.tsx`
- **Time ago in activity rows** ("2m ago"): a small formatter next to `formatDuration`, ticking like Countdown. With the seed page's activity. → `apps/web/src/lib/format.ts`
- **Explorer links for Address**: link a contract, wallet or transaction to the chain's explorer. With the chain config. → `apps/web/src/components/ui/address.tsx`
- **Amount parsing**: AmountInput holds a decimal string; parse it to a bigint (viem's `parseUnits` or our own) when the CommitBox submits. With the contracts package. → `design/ui-component-inventory.md`

## Fonts

- **Instrument Sans stylistic sets**: evaluate `ss03`, `ss04`, `ss05`, `ss08`, `ss09`, `ss10`, `ss12` on real screens (tickers, headings, numerals, `$`), using the official file. → `design/typography-decision.md`, "Instrument Sans alternates"
- **Instrument Sans in dense tables** at 12–13 px: if it feels wide, use the `wdth` axis. With the Table component. → `design/typography-decision.md`
- **Commit Mono alternates**: decide `cv05`, `cv06`, `cv09`, `cv10`, `ss04`. With the Address component. → `design/typography-decision.md`, "Commit Mono features"
- **Commit Mono vs JetBrains Mono** on a real seed page (12–13 px, dark, muted text). When the seed page exists. → `design/typography-decision.md`
- **Font optimisation pass**: strip both fonts to what's used. After the alternates above are chosen. → `design/typography-decision.md`, "Optimisation pass"
- **Instrument Serif**: use it at all? Try it on the hero first. → `design/typography-decision.md`

## Product

- **Seed/sprout wording**: keep it or not. Judge in real screens. → `design/app-structure.md`
- **Hero** content, and how far the Y2K-material style goes. → `design/app-structure.md`
- **Networks after Monad**, and the commit currency on them (each chain's native token instead of MON). → `design/app-structure.md`

## Platform

- **Lighthouse** performance and SEO on a production build (the ui-sdk spike likely measured the dev server). → `design/ui-library-decision.md`
- **SSR on Cloudflare Workers**: test it on the deploy once the start-mode app is deployed there. → `design/ui-library-decision.md`
