// What a draft comes to: tokens, costs, the fee split and the score, as the
// contract would launch it. All of it is worked out here, in whole tokens and
// base units, so the form, the last look and the page a co-founder signs on
// show the same figures.

import { fromDecimal, toDecimal } from "~/lib/format";
import { LOCK_DAYS } from "~/lib/launch-rules";
import { HALF_SUPPORT, MOST_SUPPORT, scoreLaunch, type ScoreInput } from "~/lib/score-factors";
import {
  FOUNDERS_CAP,
  pairDecimals,
  type Pair,
  type ScoreFactor,
  TOTAL_SUPPLY,
  TRADING_FEE,
} from "~/lib/token";

import {
  cleanTicker,
  type Draft,
  type DraftFounder,
  lockDays,
  lockOf,
  percentFromTokens,
  splitOf,
  tokensFromPercent,
  WHOLE_FEE,
} from "./launch-draft";

/** What the launch contract asks for right now. We can change it, for launches still to come. */
export type LaunchTerms = {
  /** Where a market cap starts, in the pair token's base units. */
  startCap: Record<Pair, bigint>;
  /** In MON's base units, whatever the pair token is. */
  launchFee: bigint;
  /** Dollars for one MON, to say what an amount is worth. */
  monPrice: number;
};

/** What the connected wallet can pay with, in base units. */
export type LaunchFunds = Record<Pair, bigint>;

// ---------------------------------------------------------------------------
// Money

const MILLION = 1_000_000n;
const FEE = BigInt(Math.round(TRADING_FEE * Number(MILLION)));

const divideUp = (value: bigint, by: bigint) => (value + by - 1n) / by;

/**
 * What a pool can sell of that many tokens: all but the last one, which has no
 * price. The form takes any share, and shows this much as over the limit.
 */
const sellable = (tokens: number): bigint =>
  BigInt(Math.min(Math.max(tokens, 0), Number(TOTAL_SUPPLY) - 1));

/**
 * What the founders' tokens cost at launch, in the pair token's base units:
 * they are the pool's first trade, and the whole supply is in the pool. The
 * trading fee is on top, the sniper fee isn't. Rounded up, as the hook rounds.
 */
export function costOf(tokens: number, startCap: bigint): bigint {
  const bought = sellable(tokens);
  const net = divideUp(startCap * bought, TOTAL_SUPPLY - bought);
  return net + divideUp(net * FEE, MILLION - FEE);
}

/** How many whole tokens that much buys at launch: the way back from `costOf`, never more than was paid for. */
export function tokensFor(amount: bigint, startCap: bigint): number {
  if (amount <= 0n) return 0;
  const net = amount - divideUp(amount * FEE, MILLION);
  return Number((TOTAL_SUPPLY * net) / (startCap + net));
}

/** The market cap once the founders have bought. */
export function capAfter(tokens: number, startCap: bigint): bigint {
  const left = TOTAL_SUPPLY - sellable(tokens);
  return (startCap * TOTAL_SUPPLY * TOTAL_SUPPLY) / (left * left);
}

/** An amount in dollars, for a figure behind "≈". */
export function dollars(value: bigint, pair: Pair, monPrice: number): number {
  return Number(toDecimal(value, pairDecimals[pair])) * (pair === "MON" ? monPrice : 1);
}

// ---------------------------------------------------------------------------
// The plan

export type PlanFounder = {
  /** As in the draft. */
  id: string;
  /** Empty for whoever launches, until their wallet is connected. */
  address: string;
  /** Whole tokens. */
  tokens: number;
  lockDays: number;
  releaseDays: number;
};

/** A part of the trading fee, in basis points of the whole fee. */
type PlanPart = { id: string; address: string; points: number };

/**
 * The terms nobody can change after a launch, and which every co-founder
 * signs. It is plain JSON, since an invite keeps it.
 */
export type LaunchPlan = {
  name: string;
  ticker: string;
  pair: Pair;
  /** Whoever launches first. */
  founders: PlanFounder[];
  /** The pool's part of the trading fee, in basis points of the whole fee. */
  pool: number;
  /** Who else gets a part, without those that get none. */
  parts: PlanPart[];
};

/** Whole tokens a founder gets. The first one's amount can be in the pair token. */
function tokensOf(draft: Draft, founder: DraftFounder, startCap: bigint): number {
  if (draft.unit === "pair" && draft.founders.length === 1) {
    return tokensFor(fromDecimal(founder.amount, pairDecimals[draft.pair]), startCap);
  }
  return tokensFromPercent(founder.amount);
}

export function planOf(draft: Draft, terms: LaunchTerms, issuer = ""): LaunchPlan {
  const split = splitOf(draft);
  const address = (wallet: { address: string }) => wallet.address || issuer;
  const wallets = [...draft.founders, ...draft.wallets];
  return {
    name: draft.name.trim().replaceAll(/\s+/g, " "),
    ticker: cleanTicker(draft.ticker),
    pair: draft.pair,
    founders: draft.founders.map((founder) => {
      const tokens = tokensOf(draft, founder, terms.startCap[draft.pair]);
      const lock = lockOf(draft, founder);
      // The contract takes no lock without tokens, and no release without a lock.
      const days = tokens > 0 ? lockDays(lock) : 0;
      return {
        id: founder.id,
        address: address(founder),
        tokens,
        lockDays: days,
        releaseDays: days > 0 ? lock.release : 0,
      };
    }),
    pool: split.pool,
    parts: split.parts.flatMap(({ id, points }, i) =>
      points > 0 ? [{ id, address: address(wallets[i]), points }] : [],
    ),
  };
}

/** What the founders get together, in whole tokens. */
export const foundersTokens = (plan: LaunchPlan): number =>
  plan.founders.reduce((sum, founder) => sum + founder.tokens, 0);

/** Whole tokens as a part of the supply. */
export const partOfSupply = (tokens: number): number => tokens / Number(TOTAL_SUPPLY);

/** Everyone who has to sign before the launch: all founders but the one who launches. */
export const coFounders = (plan: LaunchPlan): PlanFounder[] => plan.founders.slice(1);

export type LaunchCost = {
  /** For the founders' tokens, in the pair token. */
  tokens: bigint;
  /** The launch fee, in MON. */
  fee: bigint;
  /** What each currency adds up to; the network's own fee comes on top. */
  total: LaunchFunds;
  /** In dollars, both together. */
  worth: number;
};

export function launchCost(plan: LaunchPlan, terms: LaunchTerms): LaunchCost {
  const tokens = costOf(foundersTokens(plan), terms.startCap[plan.pair]);
  const fee = terms.launchFee;
  const inMon = plan.pair === "MON";
  return {
    tokens,
    fee,
    total: { MON: inMon ? tokens + fee : fee, USDC: inMon ? 0n : tokens },
    worth: dollars(tokens, plan.pair, terms.monPrice) + dollars(fee, "MON", terms.monPrice),
  };
}

/** Which currency the wallet has too little of; nothing when it has enough. */
export function shortOf(cost: LaunchCost, funds: LaunchFunds): Pair | undefined {
  return (["USDC", "MON"] as const).find((pair) => cost.total[pair] > funds[pair]);
}

/** The most tokens the wallet could pay for beside the launch fee, within the founders' limit. */
export function affordable(plan: LaunchPlan, terms: LaunchTerms, funds: LaunchFunds): number {
  const money = plan.pair === "MON" ? funds.MON - terms.launchFee : funds.USDC;
  if (funds.MON < terms.launchFee) return 0;
  return Math.min(tokensFor(money, terms.startCap[plan.pair]), Number(TOTAL_SUPPLY) * FOUNDERS_CAP);
}

/** The amount in the other unit, for the switch between % and the pair token. */
export function amountIn(
  unit: Draft["unit"],
  tokens: number,
  pair: Pair,
  startCap: bigint,
): string {
  if (tokens <= 0) return "";
  if (unit === "percent") return percentFromTokens(tokens);
  // Whole MON and cents of a dollar: the field is for an amount someone has in mind.
  const digits = pair === "MON" ? 0 : 2;
  const step = 10n ** BigInt(pairDecimals[pair] - digits);
  return toDecimal(divideUp(costOf(tokens, startCap), step), digits);
}

/** What the buttons under the amount stand for in percent, beside none. */
export const SHARE_PICKS = ["1", "2", "5", "10"];
/** The digits of a round amount: 25 and 50 are round, 30 isn't as much. */
const ROUND = [1, 2, 2.5, 5, 10];

/**
 * The buttons while the amount is typed in the pair token: round ones near
 * what each share costs, such as 5,000 to 50,000 MON. They follow the starting
 * market cap, which moves with MON's price.
 */
export function roundAmounts(pair: Pair, startCap: bigint): string[] {
  return SHARE_PICKS.map((percent) => {
    const cost = costOf(tokensFromPercent(percent), startCap);
    const amount = Number(toDecimal(cost, pairDecimals[pair]));
    const unit = 10 ** Math.floor(Math.log10(amount));
    const off = (digits: number) => Math.abs(Math.log(amount / (digits * unit)));
    const nearest = ROUND.reduce((best, digits) => (off(digits) < off(best) ? digits : best));
    // Off the float dust, as in 0.30000000000000004.
    return String(Number((nearest * unit).toPrecision(2)));
  });
}

// ---------------------------------------------------------------------------
// The score

function scoreInput(plan: LaunchPlan): ScoreInput {
  return {
    founders: plan.founders.map((founder) => ({
      share: partOfSupply(founder.tokens),
      lockDays: founder.lockDays,
      releaseDays: founder.releaseDays,
    })),
    pool: plan.pool / WHOLE_FEE,
  };
}

export function planScore(plan: LaunchPlan): { score: number; factors: ScoreFactor[] } {
  return scoreLaunch(scoreInput(plan));
}

/** The next change that would lift the score most plainly, and by how much. */
export type ScoreTip =
  | { kind: "buy"; gain: number }
  /** `only` is the one founder it is about, when the others already lock that long. */
  | { kind: "lock"; days: number; only?: PlanFounder; gain: number }
  /** The pool's part back to the default. */
  | { kind: "pool"; gain: number }
  /** All of the fee that can go to the pool, so nobody earns from trades. */
  | { kind: "earnings"; gain: number };

/** The lengths a tip suggests, in days. */
const TIP_LOCKS = [90, LOCK_DAYS.max];
/** Tokens a tip has in mind when nobody holds any: enough for all points of a lock. */
const TIP_TOKENS = Number(TOTAL_SUPPLY) / 100;

export function scoreTip(plan: LaunchPlan): ScoreTip | undefined {
  const { score } = planScore(plan);
  const gainOf = (changed: LaunchPlan) => planScore(changed).score - score;
  const lockAll = (days: number): LaunchPlan => ({
    ...plan,
    founders: plan.founders.map((founder) =>
      founder.tokens > 0 && founder.lockDays < days ? { ...founder, lockDays: days } : founder,
    ),
  });

  if (foundersTokens(plan) === 0) {
    const [you, ...others] = plan.founders;
    const lock = { lockDays: LOCK_DAYS.max, releaseDays: 0 };
    const gain = gainOf({
      ...plan,
      founders: [{ ...you, ...lock, tokens: TIP_TOKENS }, ...others],
    });
    return { kind: "buy", gain };
  }
  for (const days of TIP_LOCKS) {
    const gain = gainOf(lockAll(days));
    if (gain <= 0) continue;
    const holding = plan.founders.filter((founder) => founder.tokens > 0);
    const short = holding.filter((founder) => founder.lockDays < days);
    const only = short.length === 1 && holding.length > 1 ? short[0] : undefined;
    return { kind: "lock", days, only, gain };
  }
  const poolGain = (part: number) => gainOf({ ...plan, pool: Math.round(part * WHOLE_FEE) });
  const toDefault = poolGain(HALF_SUPPORT.pool);
  if (toDefault > 0) return { kind: "pool", gain: toDefault };
  const toAll = poolGain(MOST_SUPPORT);
  return toAll > 0 ? { kind: "earnings", gain: toAll } : undefined;
}
