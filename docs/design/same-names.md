# Tokens with the same name

**Status:** built on mock data, 31 December 2026. The indexer takes the rules over.

Anyone can launch a token with a name that is taken, and two honest projects can pick the same one. So the app doesn't accuse: on the token someone may have mixed up, it says that another one has a similar name. It is an observation from a name and a size, not a finding. Whether a token poses as another one is a separate question ("Warning on copies" in [open-tasks.md](../open-tasks.md)), and neither changes the score.

## When a token gets the hint

`similarToken` in `apps/web/src/lib/same-name.ts`. All of these have to be true of the other token:

1. **It has the same name,** however it is written (below). A shared ticker alone isn't enough: tickers are short, so honest tokens share them all the time.
2. **It came first.** So a copy that outgrows the original never marks it.
3. **It is at least twice as large** by market cap. Every instant launch starts at the same market cap, so a token twice as large has been bought with real money, while a new name costs about $1.

If several fit, it is the largest.

The size keeps the hint from being turned around. With "the oldest wins", which came first here, someone could grab hundreds of names early, and every honest token launched under one of them later would send its buyers to theirs. It also lets an honest later token lose the hint by itself, once it is more than half as large.

What it can't do:

- **A copy can buy its way out** by reaching half of the original's market cap. That costs little while the original is small, and a lot once people look for it.
- **Two tokens that both just launched** are told apart by nobody: neither is clearly larger.
- **The holders don't count,** although they would say more about who is known: sending dust to thousands of wallets costs almost nothing.

## Where it shows

In the two places where someone picks the wrong token:

- **In a search**, a grey triangle after the name, with the tip "Another token has a similar name". Not while browsing, where nobody looked for a name and the cards are full.
- **At the button that buys or bids**, a grey box with the same words and "Did you mean Fernling?", with a link. Not on the Sell side: someone who sells has the token they mean.

What it leaves out, and why:

- **The other token has no mark, no count and no link.** A link from there would send people from the likely original to its copies.
- **It doesn't say "older" or "original".** Anyone can be first with a name, so neither word tells what the reader wants to know, and "original" would be a judgement.
- **No dialog on a press.** It would say the same words again. A strong warning, with more to explain, can have one.
- **Nothing in the header.** A line under the name was tried: it took room on every such page, and said it far from where it matters.
- **Grey, not amber or red,** since the token may be an honest one. "Warning on copies" can take the same two places with a stronger look.

Create says before the launch how many tokens have the name already.

## When two names are the same

`nameKeys` in `apps/web/src/lib/same-name.ts` is the one place for the rule. The hint, search and Create all use it, and a search finds every spelling of a name. It turns a name into two keys, and two names are the same when either key is equal. A search puts tickers through the same function, but a name is only ever compared with names and a ticker with tickers.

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

## Which tokens count, and which came first

- Launched tokens and tokens in their auction. One that missed its minimum raise never launched, so its name is free again.
- A token is as old as its contract: made at an instant launch, or when the auction begins. Going by the launch would let someone copy a name during its auction, launch at once and be the first. The indexer breaks ties by the order in the block.
- Every chain counts by itself once there is a second one.

## For the indexer

Store both keys for the name and for the ticker, each with an index, and the time the contract was made. The ticker's keys are for the search. Compare market caps in one currency, and take a slow average such as the last day's, not the price of the moment: otherwise one large trade switches a hint on or off.

Being the same doesn't carry over from one pair to the next (FernIing, Fernling, FERNLING), so look the other token up for each token rather than giving tokens a group. The keys change with the rule: after a change to `nameKeys`, compute them again for every token.
