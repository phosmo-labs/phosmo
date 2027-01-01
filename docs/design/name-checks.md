# Name checks: tokens that pass for another one

**Status:** built on mock data, 31 December 2026. The indexer takes the rules over. This is a first version and will change: "Changing it" says where each part lives, "Later" what is planned.

Anyone can launch a token under any name, so a buyer can take one token for another. The app compares names and says what it finds where someone picks the wrong token: in a search, at the button that buys and, for a well-known name, in the picture of a shared link. Launching stays open to every name.

## At a glance

|                         | A well-known name                                    | A similar name                                                      |
| ----------------------- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| When                    | It has the name or ticker of a token on our list     | A token on Phosmo had the name first and is at least twice as large |
| How sure                | A fact: nothing launched on Phosmo can be that token | An observation: two honest tokens can share a name                  |
| It says                 | "This isn't Circle's USDC", with the real address    | "Another token has a similar name. Did you mean Fernling?"          |
| Colour                  | Amber                                                | Grey                                                                |
| In a search             | Icon after the name                                  | Icon after the name                                                 |
| Under Buy or Bid        | Box                                                  | Box                                                                 |
| Discover                | **Left out**                                         | Listed, without an icon                                             |
| The list of all tokens  | **Hidden at first**, then with its icon              | Listed, without an icon                                             |
| A shared link's picture | "This isn't Circle's USDC", under the ticker         | Nothing                                                             |
| Create, before launch   | Amber box: what the name will come to                | How many tokens have the name                                       |
| Code                    | `known-tokens.ts`                                    | `similarToken` in `same-name.ts`                                    |

If both fit, only the well-known one shows.

Four things hold for every check, today's and later ones:

- **The mark is on the token someone may take for another, never on the other one.** No mark, count or link there: a link from the likely original would send people to its copies.
- **It says only what is certain.** "Isn't" for a fact, "similar" for an observation. Never "fake" or "scam": a name alone doesn't show what someone intends.
- **It blocks nothing.** The token can be launched, found, bought and sold. Leaving it out of Discover, and hiding it in the list of all tokens until someone asks, is the most that happens. Create and the terms page say so.
- **It never changes the score,** which describes how a launch is set up.

## How it works in the code

All paths are under `apps/web/src/`.

1. `nameKeys` in `lib/same-name.ts` turns a name or ticker into what it is compared by. Everything below uses it.
2. `knownMatch` in `lib/known-tokens.ts` looks both up in the list. What it finds is the token's `known` field.
3. `similarToken` in `lib/same-name.ts` looks through the other tokens. What it finds is the token's `similar` field.
4. The server sets the two fields (`server/tokens-mock.ts`, later the indexer). `known` is on every token, `similar` only on a token's page and on a search's results. The server also leaves the well-known names out of Discover: `listTokens`, `topTokens` and `listedAuctions`. For the list of all tokens, `listAllTokens` leaves them out until the filter's `showKnown` asks for them, and counts them either way.
5. `components/app/name-hint.tsx` shows them: `NameHintIcon` after the name on a card (an open auction's too), in the table and in a phone's rows, `NameHint` in the trade box and the bid box.
6. Create asks before there is a token: `NameCheck` in `components/create/token-section.tsx` runs `knownMatch` on what is typed, and `getSameNames` counts the tokens with that name.

For users, "Names and warnings" on How it works (`routes/how-it-works.tsx`, `#names`) explains both marks. The boxes, Create's warning and the terms page link to it (`namesHref`). It says the rules openly, the "twice as large" included: a hidden one would look like a hand on the scale. It also says that a token without a mark can still be a copy, so nobody takes a missing mark for approval.

The portfolio leaves nothing out: whoever holds such a token has to see it.

`apps/web/README.md` lists mock tokens for every case.

## Well-known names

Every token on Phosmo was launched on Phosmo, so one called USDC is never Circle's. That makes it a fact, and it holds whatever its size or age.

### What goes on the list

Each token on the list has `words`: the names and tickers that flag a token. A word goes in when no honest new token would use it.

- **BTC, USDC and SOL go in.** Everyone reads them as one coin.
- **CAKE, LINK, UNI and HYPE stay out.** They are words, and an honest token can be called that. Only the projects' own names count: PancakeSwap, Chainlink, Uniswap, Hyperliquid.
- **Only whole names count.** "Bitcoin Cat" with the ticker BCAT is a cat, and stays unmarked. "Orange Cat" with the ticker BTC is flagged for its ticker.

When unsure, leave a word out. A missing word costs a warning that the grey hint or a report may still give; a wrong one takes an honest token off Discover.

If the name is one token's and the ticker another's, the name decides.

### The addresses

The box links to the real token where it exists on Monad. Each address was read on chain, and its symbol and name matched. Where it was published:

| Token                                                    | Source                                                                                                                                                              |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| USDC                                                     | [Circle](https://developers.circle.com/stablecoins/usdc-contract-addresses)                                                                                         |
| USDT                                                     | [USDT0](https://docs.usdt0.to/technical-documentation/deployments), Tether's version for networks it isn't issued on                                                |
| WMON                                                     | [Monad's network page](https://docs.monad.xyz/developer-essentials/network-information)                                                                             |
| sMON                                                     | [Kintsu](https://docs.kintsu.xyz/the-kintsu-protocol/official-contract-addresses)                                                                                   |
| AUSD, USDe, USD1, WBTC, cbBTC, WETH, gMON, shMON, aprMON | Monad's [token table](https://docs.monad.xyz/developer-essentials/network-information/tokens-and-bridges) and [token list](https://github.com/monad-xyz/token-list) |

The last row still has to be confirmed with each issuer before launch ([open-tasks.md](../open-tasks.md), "Known tokens' addresses"): the token list says itself that it verifies nothing. A wrong address here would send people to the wrong token in our name.

That list isn't used as a whole either. Many of its tickers are ordinary words, and being on it is no reason to take a new token off Discover.

### What it can't do

- **Names that only contain a known one**, such as "USDC Official" or "Bitcoin 2", pass. Nearly every honest joke about Bitcoin does the same.
- **Projects that aren't on the list.** It is short and kept by hand.
- **An auction** with a well-known name is found by a search or its link only. Discover leaves it out, and the list of all tokens has no open auctions.

### In the list of all tokens

`/tokens` lists what Discover leaves out, or the page wouldn't keep its promise. It hides those tokens at first, and a line under the title says how many and turns that off: "2 hidden · Show", then "2 shown · Hide". An info icon after it says why, on a phone too. The count is that of the list on screen, so a chip or a launch type changes it, and the line goes when it is 0. The choice is in the URL (`known=show`), like the rest of the filter. A search finds them without asking, so it has no such line. Tokens with only a similar name are never hidden.

## Similar names

All of these have to be true of the other token:

1. **It has the same name,** however it is written. A shared ticker alone isn't enough: tickers are short, so honest tokens share them all the time.
2. **It came first.** So a copy that outgrows the original never marks it.
3. **It is at least twice as large** by market cap (`CLEARLY_LARGER`). Every instant launch starts at the same market cap, so a token twice as large has been bought with real money, while a new name costs about $1.

If several fit, it is the largest.

The size keeps the hint from being turned around. If the oldest always won, someone could grab hundreds of names early, and every honest token launched under one of them later would send its buyers to theirs. It also lets an honest later token lose the hint by itself, once it is more than half as large.

### What it can't do

- **A copy can buy its way out** by reaching half of the original's market cap. That costs little while the original is small, and a lot once people look for it.
- **A real project can carry the hint for a while.** If someone took its name first and bought their token up, the project has the grey hint until it is more than half as large. That is one reason why the hint is grey and asks a question.
- **Two tokens that both just launched** are told apart by nobody: neither is clearly larger.
- **The holders don't count,** although they would say more about who is known: sending dust to thousands of wallets costs almost nothing.

### Which tokens count, and which came first

- Launched tokens and tokens in their auction. One that missed its minimum raise never launched, so its name is free again.
- A token is as old as its contract: made at an instant launch, or when the auction begins. Going by the launch would let someone copy a name during its auction, launch at once and be the first. The indexer breaks ties by the order in the block.
- Every chain counts by itself once there is a second one.

## When two names are the same

`nameKeys` in `apps/web/src/lib/same-name.ts` is the one place for the rule. Both checks, search and Create use it, and a search finds every spelling of a name. It turns a name into two keys, and two names are the same when either key is equal. A search puts tickers through the same function. Between two tokens, a name is only compared with a name and a ticker with a ticker; a word on the list of well-known tokens is compared with both.

**`spelled`**, what the name says:

1. Take out characters that show nothing (zero-width, direction marks, variation selectors) and the signs ™ and ℠, which the next step would turn into letters.
2. Unicode NFKD: wide, circled, bold and script letters become plain ones, and accents come apart from their letters.
3. Drop the marks on Latin, Greek and Cyrillic letters and on digits. Marks in other scripts stay: there they are vowels or change the sound.
4. Lower case. A dollar sign between two letters becomes an s, as in U$DC. In front of a name it is only a sign.
5. Replace every letter that is drawn like a Latin one with that one: Cyrillic, Greek, small capitals, letters with a stroke, the coin signs ₮ and ₿, and 0 as o. The table is `twins` in the code.
6. Keep only letters, digits and their marks, so spaces, punctuation and emoji go. If nothing is left, the name is only signs or emoji, and it is compared by those.

**`drawn`**, what it looks like: the same steps, but after step 3 every I, l, 1 and | becomes a 1. In most fonts these are one upright stroke, but only in that case, so this has to happen before the lower case.

| Written                                  | Same as Fernling? | Why                             |
| ---------------------------------------- | ----------------- | ------------------------------- |
| FERNLING, Fern Ling, Fërn-Ling, ꜰᴇʀɴʟɪɴɢ | yes               | `spelled` is `fernling` for all |
| FernIing (a capital I)                   | yes               | `drawn` is `fern1ing` for both  |
| Fernlings                                | no                | another letter                  |

Two keys and not one, because one key would have to treat I and L as the same letter everywhere. Then Mail and Mall, or Bali and Ball, would share a name, and the app would state something false.

What it leaves out, on purpose:

- **Pairs of letters**, such as rn for m: Burn and Bum are two words.
- **Digits that stand for letters without looking like them**, such as 3 for E.
- **A stroke that only matches in another case**: FernIing is the same as Fernling, but not as FERNLING, whose L looks nothing like an I.

The next check, which may be less than certain, can take these on ("Later" below). The table of twins is short and written by hand. If it turns out too short, Unicode's list of confusable characters (UTS #39) is the source to extend it from.

## Decided against

- **A line in the token page's header.** It was tried: it took room on every such page, and said it far from where it matters.
- **A dialog on a press.** It would say the same words again. A warning with more to explain can have one.
- **"Older" or "original".** Anyone can be first with a name, so neither word tells what the reader wants to know, and "original" would be a judgement.
- **Red.** It means a loss here. Grey for a token that may be honest, amber for a fact.
- **The box on the Sell side.** Someone who sells has the token they mean.
- **The grey icon while browsing.** Nobody looked for a name there, and the cards are full.
- **Blocking a well-known name in Create.** The contracts take any name, so another site could launch it anyway. Then it would be here without having been warned.

## Changing it

- **Add or remove a well-known token:** `knownTokens` in `lib/known-tokens.ts`. Ask "What goes on the list" about each word. Take the address from the issuer's own site, read its symbol on chain, and add its source to the table above. The test checks the checksum, not that it is the right token.
- **The wording:** `name-hint.tsx` for the icon and the boxes, `NameCheck` for Create. A `label` has to finish "This isn't …" and start "… has this ticker".
- **How much larger is clearly larger:** `CLEARLY_LARGER` in `lib/same-name.ts`.
- **When names are the same:** `nameKeys`, with a test for every new case, and the steps above. After such a change the indexer computes the keys again for every token.
- **What the lists leave out:** the filters named in step 4. The terms page (`routes/terms.tsx`, "Lists and scores") says it too, so it changes along.
- **What users read about it:** "Names and warnings" on How it works. It names the rules and `CLEARLY_LARGER` in words, so every change above goes there too. Once there are reports, a scanner or a way to contest a warning, it can become a page of its own.
- **The amber:** `warning-*` in `styles/tokens.css`, and `Alert variant="warning"`.
- **Another check:** give the token one more field beside `known` and `similar`, and decide in `name-hint.tsx` which one shows first. There is room for one icon and one box.

## For the indexer

Store both keys for the name and for the ticker, each with an index, and the time the contract was made. Compare market caps in one currency, and take a slow average such as the last day's, not the price of the moment: otherwise one large trade switches a hint on or off.

Being the same doesn't carry over from one pair to the next (FernIing, Fernling, FERNLING), so look the other token up for each token rather than giving tokens a group.

The list of well-known tokens stays in the app's code, where a change to it is reviewed and public. Run `knownMatch` when a token is stored, and again for every token when the list changes. A second network adds its own addresses to `addresses`.

## Later

Each has its line in [open-tasks.md](../open-tasks.md), by the name in quotes.

- **Copies the name doesn't give away** ("Warning on copies"): the same picture, "Fernling Official", and tokens that a scanning service flags. This is where a warning can be less than certain, so it needs wording for that and a way to contest it.
- **A website that names the token** ("Website confirmed"): the best answer for a real project whose name was taken first. Phosmo checks by itself that the project's own site names this token's address, and the page then says "Website confirmed: fernling.com". It doesn't say "verified": a copy can confirm its own site just as well, so the address is what the reader should look at.
- **Reports** ("Report a token"): people notice what no rule does.
- **What a token has reached** ("More badges"): shows activity, not who is real. $1M in volume costs about $5,000 in fees to fake, and part of that goes back to the founders.
- **Many copies at once** ("Floods in New"): one person filling New with tokens. The hint can't be used for it, since it only points to a token that is clearly larger.
