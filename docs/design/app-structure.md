# Phosmo — App structure

**Status:** decided 20 November 2026, updated 21 November and 9 December (Discover built from the wireframes). Whiteboard: "Phosmo app map". Wireframes (Figma, "Phosmo — Wireframes") cover Discover and the seed page at desktop 1440 and mobile 390, plus the mobile commit sheet. They are rough greyscale layouts, not visual design (the score bar tint is the one exception). Both founders are happy with the layout; visual design comes later.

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

- **Discover (home):** Presale and Quick tabs on the same page, as underline tabs. The status filter (All, Live, Upcoming, Launched, Failed) is a row of pill chips as the wireframe draws them, one at a time, the selected one a grey pill with a stronger border (Toggle's `chip` look); on a phone it scrolls sideways. Live includes a seed that closed with its minimum met and waits on finalize; Failed covers a missed minimum and a failed launch, and the card says which. Seed cards show raise bar, time left, score, founder count and chain. Public stats strip, for everyone. No boosted or featured slots. Quick shows an empty state until quick launches exist. The filter, search and page count live in the URL, so a link or Back shows the same list; "Load more" adds 12 at a time.
  - Sort options: new backers in the last 24h (default, counts backers rather than MON amount) and newest created.
  - **Raise bar:** runs from 0 to the minimum, the line between launch and refund, and turns green there; a raise that failed is grey. What comes past the minimum shows in the percent beside it ("140% of min", in green), or "Max reached". No tick: on a bar running to the max, the minimum sat in a different place on every card.
  - **Hero:** shown only when no wallet is connected; with a wallet connected the page goes straight to the seeds. Kept compact, not a full-screen hero. Can be dynamic. Candidate style: the Y2K-material look, as a brand moment. Its role can grow if Phosmo expands beyond launching.
- **Seed page (core):** raise bar, commit box, score with full breakdown, MON split, vesting, founders, contracts, activity. States: upcoming, live, launched, failed, refund-only. Keeps the same URL after launch.
- **Create:** quick or presale launch, chain choice, stepped options, live score preview, fee and founder activation inline.
- **Portfolio:** commitments, claimable now, refunds, vesting.
- **Profile (`/@handle`):** profile score, past seeds, X link, tips given. A handle is optional but encouraged; it can be set at any time once a wallet is connected.
- **Static and system pages:** how it works, score method, fees, risk and terms, settings, geo-block page, shutdown placeholder.
- **Header:** logo, the four pages, search, a theme button (System, Light, Dark) and Connect wallet. Search covers name, ticker and @handle and filters Discover as you type; from another page Enter opens Discover with the search; on a phone a search icon opens the field. No language switch while the app is English only. The footer links the static pages, Settings and Theme.

## Decisions

- **Score look:** one continuous bar that fills to the score level, tinted by level. Replaces the earlier 5-segment pill bar, which felt busy in lists. Wireframe tints: Weak dark red, Fair amber, Strong green, chosen to differ in brightness as well as hue.
  - **In lists (cards):** bar only, no word, plus a small info icon. Hovering (desktop) or tapping (mobile) the icon opens a tooltip with the word and number ("Strong · 82 / 100"), then the three terms that cost the most points, each named by its term ("−10 Founder MON: 60% at launch"), and a pointer to every factor on the seed page.
  - **On the seed page:** bar plus word, and every factor listed, with lock-up first.
- **Group flow:** the seed starts as an off-chain draft. The founder shares an invite link, and co-founders connect and sign a free acceptance. The deploy transaction submits all signatures at once. Seed pages show a few founders, then "and N more".
- **Signing:** one free sign-in signature, needed only for off-chain edits (handle, profile, seed page text). Commit, claim and quick launch are transactions, so they need no login.
- **Founder updates:** on-chain parameters lock at go-live. Text, links and images stay editable with a public edit history. Dated update posts may come later.
- **Search and moderation:** search by name, ticker and handle, plus a report button feeding a moderation queue. Alerts come later as a Pro feature.
- **Responsive layout (wireframe draft):** desktop uses a 4-column card grid and a seed page with a pinned commit box in a right column. Mobile uses a single column, collapsible seed-page sections, and a sticky commit bar above the bottom tab bar that opens a commit sheet. The desktop seed page is somewhat long; the exact layout is expected to be adjusted during development.

## Still open

Open items are tracked in `docs/open-tasks.md`.
