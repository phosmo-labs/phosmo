# Seed score formula

**Status:** first version (formula version 1), 9 December 2026. Code: `packages/score`. Every number is a named constant in `packages/score/src/constants.ts`, to be tuned on testnet; change any of them and bump `SCORE_FORMULA_VERSION`.

A seed's score is a whole number from 0 to 100, with a level and the points each factor added. The function is pure: the same settings always give the same result, and the result carries the formula's `version`.

## From the founders' handoff

- **Levels:** Weak 0–49, Fair 50–74, Strong 75–100. `levelOf(score)` and the thresholds (`FAIR_MIN`, `STRONG_MIN`) are exported.
- **Weights:** vesting 35, founder MON release 25, MON split 20, founder and treasury share 15, declared founder buying 5. They sum to 100.
- **No vesting caps the score at 49:** a seed with vesting switched off can be at best Weak.

## Assumptions (not in the handoff)

The concept doc with the full rules is not in the repo, so each input and curve below is a guess, marked `ASSUMPTION` in the code. Every factor maps its input linearly between a worst value (0 points) and a best value (full weight), clamped outside them.

| Factor                    | Input (assumed meaning)                                               | 0 points | Full points |
| ------------------------- | --------------------------------------------------------------------- | -------- | ----------- |
| Vesting and lock-up (35)  | cliff days plus linear vesting days; 0 when vesting is off            | 0 days   | 365 days    |
| Founder MON release (25)  | share of the raised MON founders can withdraw at launch               | 100%     | 25% or less |
| MON split (20)            | share of the raised MON paired with tokens in the liquidity pool      | 0%       | 50%         |
| Founder and treasury (15) | share of the token supply held by founders and the treasury           | 50%      | 15% or less |
| Founder buying (5)        | MON founders declare they will commit, as a share of the raise target | 0%       | 5%          |

Other choices made here: factor points are kept to one decimal and the total is rounded to a whole number; vesting turned off scores 0 for that factor whatever its cliff and duration fields say; a non-finite input throws a `RangeError`.

## Questions for the founders

1. **Vesting:** what counts as vesting, which allocations does it cover (founders only, or the treasury too), and how long is "full"? Does a cliff count the same as linear vesting?
2. **Founder MON release:** is it the share of raised MON founders can take at launch, or released over time (milestones, streaming)? Is the curve linear?
3. **MON split:** what is a good split, and between which pots (liquidity, founders, treasury)? Is more liquidity always better, or is there a sweet spot?
4. **Founder and treasury share:** of the total supply or of the sale? Are the two measured together or apart?
5. **Declared founder buying:** is it declared MON, a share of the target, or a number of founders? Is it checked on chain, and what if it is declared but not bought?
6. **Cap:** does anything besides switched-off vesting cap the score? Does the cap apply to the factor list too, or only the total?
7. **Rounding and display:** whole points or decimals per factor on the seed page?

## Where it is used

`ScoreBar` (`apps/web/src/components/ui/score-bar.tsx`) draws a score by level. `components/ui` imports only itself, so it keeps its own copy of the two thresholds instead of importing `@phosmo/score`; `score-bar.test.ts` compares the copy with the package and fails if they differ. Pages compute the score with `scoreSeed` and pass the number to `ScoreBar`.
