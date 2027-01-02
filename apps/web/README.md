# @phosmo/web

The Phosmo web app: SolidJS 2.0 in start mode with streaming SSR, `@solidjs/router` with filesystem routes, and server functions. How the code is organised is in [AGENTS.md](AGENTS.md), written for coding agents but meant for people too.

## Local setup

The server needs a `SESSION_SECRET` of at least 32 characters (see `env.ts`). Create a git-ignored `.env` with a random one:

```bash
printf 'SESSION_SECRET=%s\n' "$(openssl rand -base64 32)" > apps/web/.env
```

Every variable the app reads is declared in `env.ts` and listed in `.env.example`.

To see a shared link's preview, add `VITE_SITE_ORIGIN=http://localhost:3000` and look at the `og:` tags in the page's source, or open a token's picture itself: `/preview/monad/<address>`.

## Mock tokens

Until the contracts and the indexer exist, Discover and the token pages show made-up tokens from `src/server/tokens-mock.ts` (23 written by hand, and 90 generated ones that fill the pages of `/tokens`), the wallet pages what those tokens' founders launched, the portfolio a made-up wallet from `src/server/portfolio-mock.ts`, and Create made-up prices and balances from `src/server/launch-mock.ts`. Start the dev server (`vp run dev`) and open them on http://localhost:3000.

**Every page but the portfolio works without a wallet,** and shows a visitor the same as anyone else. On a token's page, a wallet only changes the box on the right (on a phone, the bar at the bottom), which then shows what that wallet has or bid. The portfolio (`/portfolio`, also in the wallet's menu) asks to connect one.

To see those states, connect any browser wallet, on any network and with any balance. The made-up bids belong to whichever wallet is connected. Connecting only shares the address: nothing is signed, and the Buy, Bid and Claim buttons send nothing and say so.

### Launched

Open any token from Discover's list. Search for Puddle to see one whose founder took no tokens.

Some of them share a name, with each other or with a well-known token. Search for one of these to see which get a hint (an icon after the name, and a box under the Buy button on their page), and which don't (`docs/design/name-checks.md`):

| Search   | With the hint        | Without, and why                                 |
| -------- | -------------------- | ------------------------------------------------ |
| usdc     | USD Coin, in amber   |                                                  |
| $btc     | Orange Cat, in amber |                                                  |
| cake     |                      | Cake Cat: its ticker is a word anyone can use    |
| Fernling | FERNLING, Fern Ling  | Fernling: it came first and is the largest       |
| Hoot     | H00t                 | Hoot: the same                                   |
| Glowworm |                      | Glowworm: Glow Worm came first, but stayed small |
| CMET     |                      | Comet Pals: it shares only its ticker with Comet |

USD Coin and Orange Cat aren't on Discover. A search finds them, and the list of all tokens (`/tokens`) has them once you press "Show" under its title.

### In an auction

Open them from "Open auctions" on Discover. Their clocks start again with every page load, so they never run out for good.

| Token            | With a wallet connected                                   |
| ---------------- | --------------------------------------------------------- |
| Tidepool, Cinder | No bid yet: the form                                      |
| Bramble          | A bid that is still buying                                |
| Larkspur         | A bid that stopped buying; what is left can be taken back |
| Saltmarsh        | A bid that stopped, before the minimum raise is reached   |

### After a missed minimum: refunds

Discover doesn't list these. `/auctions?order=ended` has Rockrose and Mudlark, which ended in the last 24 hours, and the portfolio links to Rockrose under "To claim"; open Sandpiper by address:

| Token     | Address                                                   | Without a wallet | With a wallet connected     |
| --------- | --------------------------------------------------------- | ---------------- | --------------------------- |
| Rockrose  | `/token/monad/0x3d192191d3c0212500c20ff8cdc01efcaf27eb3f` | Asks to connect  | 25 MON to claim back        |
| Sandpiper | `/token/monad/0xdda125d5db7c799d0012c044e92715a65f47df43` | Asks to connect  | 40 USDC, already claimed    |
| Mudlark   | `/token/monad/0x9087107b8ade68d91e40980e55aaac12953a9b61` | Asks to connect  | No bid, so nothing to claim |

To watch an auction turn into its refund page, leave Tidepool open until its clock runs out, after about 13 minutes: it is below its minimum raise.

### Wallet pages

Every name and face on a token's page leads to its wallet's page. These show the states:

| Wallet                                               | What it launched                                   |
| ---------------------------------------------------- | -------------------------------------------------- |
| `/wallet/0x51cc49a2eea0301f23476377cbf2d196137be974` | Five tokens, in every state                        |
| `/wallet/0x72e1c0c1544f644df66e8f104e2b96763d6acd9f` | Fernling and Juniper, the portfolio's two launches |
| `/wallet/0x48f0329175782a9d292fddf0b387a198c1d551af` | Three tokens with a name someone else had first    |
| `/wallet/0xb0eb2cccd8dc25695821dc47fa220d00ec181b52` | Nothing: sol.eth only trades                       |

Profile in the wallet's menu opens the page of the wallet you connected, which launched nothing here, though the portfolio shows made-up launches to whoever connects.

### Launching a token

`/create` works without a wallet until its last step, and never sends anything. The mock wallet has 41,250 MON and 360 USDC, so 10% of the supply is more than it can pay. A co-founder's link opens only in the browser that made it: switch the wallet to the co-founder's account to sign there.

What comes after the wallet can only be played. Add one of these to the address, then launch:

| Address                        | What happens                                   |
| ------------------------------ | ---------------------------------------------- |
| `/create?launch=live`          | The launch goes through                        |
| `/create?launch=failed`        | The transaction lands, but no token came of it |
| `/create?launch=rejected`      | Declined in the wallet                         |
| `/create?launch=terms-changed` | The starting price moved in the meantime       |

To see the launch type with a choice to make, open `/create?types=both`: neither type is picked, and an auction can be picked but not launched.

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
