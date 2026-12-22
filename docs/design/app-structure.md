# Phosmo — App structure

**Status:** decided 20 November 2026, updated 21 November and 14 December (Discover v1, built for tokens after quick launch became v1). Whiteboard: "Phosmo app map". Wireframes (Figma, "Phosmo — Wireframes") cover Discover and the seed page at desktop 1440 and mobile 390, plus the mobile commit sheet. They are rough greyscale layouts, not visual design (the score bar tint is the one exception). Both founders are happy with the layout; visual design comes later.

## Form

- One responsive web app. Desktop and mobile get equal design attention (not mobile-first).
- Dark and light mode. English first, German maybe later.
- Browsing works without a wallet. A wallet is needed only to commit, create or claim.
- Navigation: Discover, Create, Portfolio, Profile.

## Networks (EVM first)

- **No global network switch.** The network is part of each action, not an app-wide setting.
- **Discover:** shows all networks by default. Each card has a small chain badge, and a "Network: All ▾" filter sits next to the status chips; it only narrows the list.
- **Seed page:** shows its chain next to the state. If the wallet is on another network, the commit button becomes "Switch to <chain>", which asks the wallet to switch; then it turns back into Commit.
- **Create:** a "Deploy on" step where the founder picks the chain.
- **Portfolio:** all networks, grouped or filterable by chain.
- **Wallet menu:** shows the wallet's current network as information only.
- **Sign-in:** one off-chain signature works across all EVM networks (same address everywhere). Don't tie the session to the chain it was signed on. Caveat for later: smart-contract wallets (e.g. Safe) can have different addresses per chain.
- **At launch (Monad only):** chain filter and badges hidden behind a feature flag until a second network is live.
- Chain colours appear only in chain badges and the filter, never as app themes.

## Pages

- **Discover (home), v1:** one list of launched tokens, no tabs. Seeds join later as a Seeds tab beside Tokens (below). Launches come in three types, kept apart in the data from the start: instant (no countdown), countdown (up to an hour) and Phosmo launches (seeds); v1 shows them in one list, and a menu between them can follow (`open-tasks.md`, "Launch type menu"). No boosted or featured slots. From the top: the hero, a lane, the tokens.
  - **Lane:** "Launching soon", the tokens in their countdown, soonest first. Each card shows the time left as a clock, the score so far, what is committed and by how many, and a bar of the time gone; an info button explains countdowns. With countdowns off (`VITE_FEATURE_COUNTDOWNS`) or none running, it shows "Top tokens" by 24h volume instead. Arrows page through it on a wide screen; on a phone it swipes.
  - **Tokens:** chips Trending (most new holders in the last 24h, the default), New (latest launch first), Top (largest market cap), Strong score (75 or more, highest first) and Founders locked (as Trending), one at a time. Each chip is its own list with its own order; each has a tip saying what it lists. Touch has no hover, so there a line under the chips says what the pressed chip lists; once the table re-sorts it, the line names the sort and says a second tap on the chip resets it. An info icon inside the pressed chip was considered: a small target that shifts the row. A switch between cards and a table (a list on a phone), where a column can re-sort the chip's list (`discover.md`, "Cards and table"). A card shows the picture (or the ticker's first letter), name, ticker, the score as a coloured dot and number, market cap, 24h change, holders, the founders, signals (founders locked, countdown, LP support) and age, tinted by the picture's colour. The chip, search, view and the table's sort live in the URL, so a link or Back shows the same list. 12 cards, then "View all tokens". Each chip has its own empty state.
  - **Hero:** shown only when no wallet is connected; with a wallet connected the page goes straight to the tokens. Kept compact, not a full-screen hero. Can be dynamic. Candidate style: the Y2K-material look, as a brand moment. Its role can grow if Phosmo expands beyond launching.
- **Token page (`/token/<chain>-<address>`), v1:** one token, from its countdown on, at one address that never changes. An id without an address, or an address where nothing launched, gets "No token at this address" with a 404 status. Built so far: the launched state. Countdown and refund follow once they are redrawn as an auction (`open-tasks.md`).
  - **Order:** name, state and links; score, market cap, price, volume, liquidity and holders; then the chart, the score with a sentence and the points for each factor, founders, activity and holders, where the trading fee goes, about, contracts. Below 1024px the score sits beside the name instead, and the volume is left out.
  - **From 1024px** two columns: the sections as cards on the left, and the trade box with "Your position" on the right, in view while the page scrolls. **Below that** one column: the sections after the score close behind one line each (Founders starts open), and Buy and Sell sit in a bar at the bottom that opens the trade box as a sheet.
  - **Back link:** above the header, to the list the token was opened from, with its filters, view, search and scroll. It says "Back" when a click goes back in history. In a new tab it leads to that list, and from another site or a pasted link to plain Discover; there it says "Discover", since "Back" would promise the page they came from. The token's own address never carries the list.
  - **Header:** open on the page, not a card: the picture, the name with the state beside it and the ticker under it, the links on the right, the figures in one row below. The token's colour stays in one small place, a tag with the founders and the signals, tinted like the founders band on its Discover card. Tried and dropped: a glow behind the picture (a stray smudge without an edge), the whole Discover card enlarged (a box that held only the title), a coloured band across the page (heavy), and no colour at all (nothing left of the card). It is kept low so the chart starts high.
  - **Activity and holders:** from 1024px one card with a tab each, and a table in each: wallet, action, amounts and time; wallet, share, tokens and value. Below that, two sections with a two-line list. Holders opens with a bar of how the supply splits between the locked pool, the founders, the next largest wallets and everyone else. A wallet has the same face everywhere on the page, and a founder is marked in both lists.
  - **Trade box:** the amount and what it would give work without a wallet; only its button needs one. The checked tab's word is green for Buy and red for Sell; its background stays as everywhere else, since tinted tabs looked heavy. In the phone's bar Sell's word is red too, on the usual outline button, and Buy keeps the primary blue.
  - **Launch price:** the price the pool opened at, after a countdown the auction's final price. "Launched at" on the chart and "Launch price" in the figures show it, so each token has its own.
  - **Chart:** market cap or price, over 1H, 24H, 7D or All. It starts when trading opens and leaves out how the price moved in the countdown's auction (decided 22 December 2026). The axis starts at zero when the value at least doubled or halved in the range, and otherwise fits the line, so a quiet day isn't a flat one. Arrow keys read it point by point.
- **Seeds tab (later, with the presale launch):** seed cards show raise bar, time left, score, founder count and chain, under status chips; sort by new backers in the last 24h (default, counts backers rather than MON amount) or newest created. Public stats strip. Their look, decided before the pivot (direction D, raise bar E): `discover.md`.
- **Seed page (core):** raise bar, commit box, score with full breakdown, MON split, vesting, founders, contracts, activity. States: upcoming, live, launched, failed, refund-only. Keeps the same URL after launch.
- **Create:** quick or presale launch, chain choice, stepped options, live score preview, fee and founder activation inline.
- **Portfolio:** commitments, claimable now, refunds, vesting.
- **Profile (`/@handle`):** profile score, past seeds, X link, tips given. A handle is optional but encouraged; it can be set at any time once a wallet is connected.
- **Static and system pages:** how it works, score method, fees, risk and terms, settings, geo-block page, shutdown placeholder.
- **Header:** logo (leads to Discover), search in the middle (from 896px; below that a search icon opens the field), then Launch and Connect, one word each so the right side balances the logo. It is the only nav, on a phone too: no page links and no bottom tab bar (dropped 2026-12-19), as Portfolio and Profile join the wallet's menu once a wallet can connect. On a phone (below 480px) Launch is its rocket alone, leaving the logo room; Connect keeps its word, and below 360px the logo shrinks to its fin. It stays in place while the page scrolls rather than hiding on scroll down. One primary per view: the header's Launch is tinted and the wallet neutral, so neither competes with a page's own primary; on Discover the hero's Launch is the primary, and the header's shows only once that one has scrolled under the bar (never on Create itself). The bar is the page's colour, so the window's scrollbar track runs flush beside it, and its bottom border fades in only once the page scrolls under it (a scroll-driven animation, no script); its search field is a step taller than the buttons and shows focus with a blue border, without the other fields' halo. Search covers name, ticker and @handle and filters Discover as you type; from another page Enter opens Discover with the search. "/" focuses it, and Escape clears it, then leaves it. No language switch while the app is English only. The footer links the main pages and the static pages, then Settings and a theme switch (System, Light, Dark).

## Decisions

- **Score look:** one continuous bar that fills to the score level, tinted by level. Replaces the earlier 5-segment pill bar, which felt busy in lists. Wireframe tints: Weak dark red, Fair amber, Strong green, chosen to differ in brightness as well as hue.
  - **In lists (cards):** bar only, no word, plus a small info icon. Hovering (desktop) or tapping (mobile) the icon opens a tooltip with the number (e.g. 82 / 100), the word (Weak, Fair, Strong) and the top factors.
  - **On the seed page:** bar plus word, and every factor listed, with lock-up first.
  - **Token cards (v1):** a dot in the level's colour and the number, where a bar won't fit; screen readers hear "Score 84 of 100, Strong".
- **Group flow:** the seed starts as an off-chain draft. The founder shares an invite link, and co-founders connect and sign a free acceptance. The deploy transaction submits all signatures at once. Seed pages show a few founders, then "and N more".
- **Signing:** one free sign-in signature, needed only for off-chain edits (handle, profile, seed page text). Commit, claim and quick launch are transactions, so they need no login.
- **Founder updates:** on-chain parameters lock at go-live. Text, links and images stay editable with a public edit history. Dated update posts may come later.
- **Search and moderation:** search by name, ticker and handle, plus a report button feeding a moderation queue. Alerts come later as a Pro feature.
- **Responsive layout (wireframe draft):** desktop uses a 4-column card grid and a seed page with a pinned commit box in a right column. Mobile uses a single column, collapsible seed-page sections, and a sticky commit bar along the bottom that opens a commit sheet. The desktop seed page is somewhat long; the exact layout is expected to be adjusted during development.

## Still open

Open items are tracked in `docs/open-tasks.md`.
