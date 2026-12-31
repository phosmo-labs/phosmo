# Tokens with the same name

**Status:** built on mock data, 31 December 2026. The indexer takes the rules over.

Anyone can launch a token with a name that is taken. That is allowed, and the app says so on the later token, as a plain fact: an older one has this name or ticker. It judges nothing. Whether a token poses as another one is a separate question ("Warning on copies" in [open-tasks.md](../open-tasks.md)), and neither changes the score.

## Where it shows

Only on a later token, in the two places where someone picks the wrong one:

- **In a search**, a grey triangle after the name, with a tip: "An older token has this name", "this ticker" or "this name and ticker". Not while browsing, where nobody looked for a name and the cards are full.
- **At the button that buys or bids**, a grey box with the same words and "Did you mean Fernling? It's 3 days older.", with a link. Not on the Sell side: someone who sells has the token they mean.

What it leaves out, and why:

- **The oldest token has no mark, no count and no link.** A link from there would send people from the likely original to its copies, and "the oldest of 3" would read as an approval, although anyone can grab a known name early.
- **The link goes to the oldest token**, never to one in between, which may be a copy itself. If one token is the oldest with this name and another with this ticker, the name decides.
- **Nothing in the header.** A line under the name was tried: it took room on every such page, and said it far from where it matters.
- **Grey, not amber or red.** A later token can be an honest one, so this must not look like a warning. "Warning on copies" can take the same two places with a stronger look.

Create says it before the launch: how many tokens have the name already.

## When two names are the same

`nameKeys` in `apps/web/src/lib/same-name.ts` is the one place for the rule. The hint, search and Create all use it, and a search finds every spelling of a name. It turns a name into two keys, and two names are the same when either key is equal. Tickers go through the same function, but a name is only ever compared with names and a ticker with tickers.

**`spelled`**, what the name says:

1. Take out characters that show nothing (zero-width, direction marks, variation selectors) and the signs ™ and ℠, which the next step would turn into letters.
2. Unicode NFKD: wide, circled, bold and script letters become plain ones, and accents come apart from their letters.
3. Drop the marks on Latin, Greek and Cyrillic letters and on digits. Marks in other scripts stay: there they are vowels or change the sound.
4. Lower case.
5. Replace every letter that is drawn like a Latin one with that one: Cyrillic, Greek, small capitals, letters with a stroke, and 0 as o. The table is `twins` in the code.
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

These are for "Warning on copies", which may be less than certain. The table of twins is short and written by hand. If it turns out too short, Unicode's list of confusable characters (UTS #39) is the source to extend it from.

## Which tokens count, and which is older

- Launched tokens and tokens in their auction. One that missed its minimum raise never launched, so its name is free again.
- A token is as old as its contract: made at an instant launch, or when the auction begins. Going by the launch would let someone copy a name during its auction, launch at once and be the older one. The indexer breaks ties by the order in the block.
- Every chain counts by itself once there is a second one.

## For the indexer

Store both keys for the name and for the ticker, each with an index, and the time the contract was made. A token's older one is the oldest where either key of the name is equal, else of the ticker (`olderToken` in the same file). It never changes once a token exists, unless the older one misses its minimum raise. Being the same doesn't carry over from one pair to the next (FernIing, Fernling, FERNLING), so look it up for each token rather than giving tokens a group. The keys change with the rule: after a change to `nameKeys`, compute them again for every token.
