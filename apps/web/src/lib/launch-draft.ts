// A launch as its founder fills it in: what they typed, before it means
// anything. It is plain data, so it goes into a Solid store and into
// localStorage as it is. The functions that change it are meant for a store's
// draft setter: `setDraft((draft) => addFounder(draft, address))`. What it
// comes to in tokens, money and score is in ./launch-plan.ts.
//
// The rules are the contract's (contracts/src/InstantLauncher.sol); the
// numbers are in ./launch-rules.ts and ./token.ts.

import { formatCount, formatPercent, fromDecimal, toDecimal } from "~/lib/format";
import { LOCK_DAYS, MAX_FEE_WALLETS, TEXT_LIMITS } from "~/lib/launch-rules";
import { linkErrors, type LinkKind, toLink } from "~/lib/social-links";
import {
  FOUNDERS_CAP,
  type LaunchType,
  type Pair,
  PHOSMO_FEE,
  type TokenLinks,
  TOTAL_SUPPLY,
  TRADING_FEE,
} from "~/lib/token";

export type DraftLock = {
  /** Days in which nothing moves; 0 is no lock. */
  days: number;
  /** Days it is then released over; 0 is all at once. */
  release: number;
};

export type DraftFounder = {
  /** The same as long as the founder is in the draft. */
  id: string;
  /** Empty for whoever launches: their wallet is only asked for at the end. */
  address: string;
  /** Their part of the supply as typed, in percent; the first founder's can be in the pair token (`unit`). */
  amount: string;
  lock: DraftLock;
};

/** A wallet that gets a part of the trading fee without being a founder. */
type FeeWallet = { id: string; address: string };

export type Draft = {
  /** How it starts trading, once the founder picked it. With one type open there is nothing to pick. */
  type?: LaunchType;
  name: string;
  ticker: string;
  about: string;
  /** As typed; `toLink` makes URLs of them. */
  links: Record<LinkKind, string>;
  pair: Pair;
  /** Whoever launches is the first. */
  founders: DraftFounder[];
  /** What the amount is typed in. Only someone launching alone can choose. */
  unit: "percent" | "pair";
  /** Every founder has the first one's lock. */
  sameLock: boolean;
  /** Founders and `wallets` get a part of every trade. Off, all of it goes back into the pool. */
  earn: boolean;
  split: {
    /** What goes back into the pool, in percent of a trade as typed. */
    pool: string;
    /**
     * What each founder and wallet gets, in percent of a trade, by id, once one
     * of them was typed: the pool then gets what is left. Without it they share
     * equally in what the pool leaves.
     */
    parts?: Record<string, string>;
  };
  wallets: FeeWallet[];
};

/** The id of whoever launches. */
export const YOU = "you";

/** The buttons beside a lock's fields, in days. */
export const LOCK_CHOICES = [0, 30, 90, 180];
export const RELEASE_CHOICES = [0, 30, 60, 90];

const defaultLock = (): DraftLock => ({ days: 90, release: 60 });

export function emptyDraft(): Draft {
  return {
    name: "",
    ticker: "",
    about: "",
    links: { x: "", telegram: "", website: "" },
    pair: "MON",
    founders: [{ id: YOU, address: "", amount: "", lock: defaultLock() }],
    unit: "percent",
    sameLock: true,
    earn: true,
    split: { pool: "0.2" },
    wallets: [],
  };
}

/** Nothing in it that is worth keeping, or asking about before it goes. The launch type alone isn't. */
export function isEmptyDraft(draft: Draft): boolean {
  return JSON.stringify({ ...draft, type: undefined }) === JSON.stringify(emptyDraft());
}

// ---------------------------------------------------------------------------
// Reading what was typed

/** Decimals of a percent of the supply: 1e-7 % of a billion tokens is one token. */
const PERCENT_DECIMALS = TOTAL_SUPPLY.toString().length - 3;
/** As many as the field takes. More would only be noise. */
export const SHARE_DECIMALS = 4;

/** Whole tokens in a percent of the supply as typed. */
export const tokensFromPercent = (percent: string): number =>
  Number(fromDecimal(percent, PERCENT_DECIMALS));

/** Whole tokens as a percent of the supply, as the field shows it, cut like it. */
export function percentFromTokens(tokens: number): string {
  const step = 10 ** (PERCENT_DECIMALS - SHARE_DECIMALS);
  return toDecimal(BigInt(Math.floor(tokens / step)), SHARE_DECIMALS);
}

/** The whole trading fee in basis points: what the contract splits it in. */
export const WHOLE_FEE = 10_000;
/** What is left for the pool, founders and wallets once Phosmo has its part. */
export const SHAREABLE = Math.round(WHOLE_FEE * (1 - PHOSMO_FEE / TRADING_FEE));
/** The trading fee is 0.5 %, so one basis point of it is 0.00005 % of a trade: five of these. */
const FEE_DECIMALS = 5;
const PER_POINT = Math.round((TRADING_FEE * 100 * 10 ** FEE_DECIMALS) / WHOLE_FEE);
/** As many as the fields take. */
export const PART_DECIMALS = 3;

/** Basis points of the trading fee in a percent of a trade as typed. */
export const pointsFromPercent = (percent: string): number =>
  Math.floor(Number(fromDecimal(percent, FEE_DECIMALS)) / PER_POINT);

/** Basis points of the trading fee as a percent of a trade: "0.2". Cut, so parts never add up to more than there is. */
export function percentFromPoints(points: number): string {
  const step = 10 ** (FEE_DECIMALS - PART_DECIMALS);
  return toDecimal(BigInt(Math.floor((points * PER_POINT) / step)), PART_DECIMALS);
}

/** The most that can be shared out, in percent of a trade: "0.4". */
const SHAREABLE_PERCENT = percentFromPoints(SHAREABLE);

/** The lock that counts for a founder: their own, or the first founder's for all. */
export function lockOf(draft: Draft, founder: DraftFounder): DraftLock {
  return draft.sameLock ? draft.founders[0].lock : founder.lock;
}

// ---------------------------------------------------------------------------
// Changes

/** A ticker as it launches: in capitals, and without the $ some people type. The draft keeps what was typed. */
export const cleanTicker = (text: string): string =>
  text
    .replace(/^\s*\$/, "")
    .trim()
    .toUpperCase();

/** The links as whole URLs, without those that are empty or aren't one. */
export const linksOf = ({ links }: Draft): TokenLinks => ({
  x: toLink("x", links.x),
  telegram: toLink("telegram", links.telegram),
  website: toLink("website", links.website),
});

const newId = () => crypto.randomUUID().slice(0, 8);

/** Adds a co-founder. The amount is in percent from then on: together they share one limit. */
export function addFounder(draft: Draft, address: string, yourPercent: string) {
  inPercent(draft, yourPercent);
  draft.founders.push({
    id: newId(),
    address,
    amount: "",
    lock: { ...draft.founders[0].lock },
  });
  equalParts(draft);
}

export function addWallet(draft: Draft, address: string) {
  draft.wallets.push({ id: newId(), address });
  equalParts(draft);
}

/** Takes out a co-founder or a fee wallet. Whoever launches stays. */
export function remove(draft: Draft, id: string) {
  if (id === YOU) return;
  // Before they go, or the pool would take their part.
  equalParts(draft);
  for (const list of [draft.founders, draft.wallets]) {
    const at = list.findIndex((entry) => entry.id === id);
    if (at >= 0) list.splice(at, 1);
  }
  if (draft.founders.length === 1) draft.sameLock = true;
}

/**
 * Undoes `remove`, given the draft from before it: the wallet is in its place
 * again, with its share and lock. What was changed since then stays.
 */
export function putBack(draft: Draft, before: Draft, id: string, yourPercent: string) {
  const wasAlone = draft.founders.length === 1;
  const founder = missing(draft, before.founders, id);
  const wallet = missing(draft, before.wallets, id);
  if (founder) {
    inPercent(draft, yourPercent);
    draft.founders.splice(before.founders.indexOf(founder), 0, structuredClone(founder));
    if (wasAlone) draft.sameLock = before.sameLock;
  }
  if (wallet) draft.wallets.splice(before.wallets.indexOf(wallet), 0, { ...wallet });
  // The parts that were typed, unless the split was changed since.
  const pool = percentFromPoints(splitOf(before).pool);
  if ((founder ?? wallet) && before.split.parts && !draft.split.parts && draft.split.pool === pool)
    Object.assign(draft.split, structuredClone(before.split));
}

/** The entry with that id, if its wallet isn't in the draft again by now. */
const missing = <T extends FeeWallet>(draft: Draft, list: T[], id: string): T | undefined =>
  list.find(
    (entry) =>
      entry.id === id &&
      ![...draft.founders, ...draft.wallets].some(
        (other) => other.address.toLowerCase() === entry.address.toLowerCase(),
      ),
  );

/** Several founders share one limit, so their amounts are all in percent. */
function inPercent(draft: Draft, yourPercent: string) {
  if (draft.unit === "percent") return;
  draft.founders[0].amount = yourPercent;
  draft.unit = "percent";
}

/** Back to equal parts of what the pool leaves: someone came or went. */
function equalParts(draft: Draft) {
  if (!draft.split.parts) return;
  setPool(draft, percentFromPoints(splitOf(draft).pool));
}

/** Writes a lock value by value, so a page draws only what moved again. */
export function changeLock(lock: DraftLock, next: DraftLock) {
  lock.days = next.days;
  lock.release = next.release;
}

/** One lock for all again, or each founder's own, which starts as the one they had. */
export function setSameLock(draft: Draft, same: boolean) {
  if (!same) {
    const [first, ...others] = draft.founders;
    for (const founder of others) changeLock(founder.lock, first.lock);
  }
  draft.sameLock = same;
}

/** The buttons beside the pool's field, in percent of a trade. */
export const POOL_CHOICES = ["0", "0.1", "0.2", "0.3"];

/** What the pool gets, picked or typed; everyone else shares the rest equally again. */
export function setPool(draft: Draft, pool: string) {
  draft.split.pool = pool;
  delete draft.split.parts;
}

/** What one founder or wallet gets, typed; the others keep theirs, and the pool gets what is left. */
export function setPart(draft: Draft, id: string, percent: string) {
  const { parts } = splitOf(draft);
  draft.split.parts ??= Object.fromEntries(
    parts.map((part) => [part.id, percentFromPoints(part.points)]),
  );
  draft.split.parts[id] = percent;
}

// ---------------------------------------------------------------------------
// The trading fee's parts

type SplitPart = { id: string; points: number };

type Split = {
  /** In basis points of the whole trading fee, like the parts. */
  pool: number;
  /** Every founder and wallet, in the draft's order, also those that get nothing. */
  parts: SplitPart[];
  /** How far the parts go past what there is; 0 when they fit. */
  over: number;
};

/** How the trading fee is split, less Phosmo's part, which is `WHOLE_FEE - SHAREABLE`. */
export function splitOf(draft: Draft): Split {
  const ids = [...draft.founders, ...draft.wallets].map((wallet) => wallet.id);
  if (!draft.earn) {
    return { pool: SHAREABLE, parts: ids.map((id) => ({ id, points: 0 })), over: 0 };
  }
  const typed = draft.split.parts;
  if (typed) {
    const parts = ids.map((id) => ({ id, points: pointsFromPercent(typed[id] ?? "") }));
    const left = SHAREABLE - parts.reduce((sum, part) => sum + part.points, 0);
    return { pool: Math.max(0, left), parts, over: Math.max(0, -left) };
  }
  const pool = pointsFromPercent(draft.split.pool);
  const rest = Math.max(0, SHAREABLE - pool);
  const takers = Math.min(ids.length, MAX_FEE_WALLETS);
  const each = Math.floor(rest / takers);
  return {
    pool,
    // What doesn't divide goes to the first, so that the parts add up.
    parts: ids.map((id, i) => ({
      id,
      points: i >= takers ? 0 : i === 0 ? rest - each * (takers - 1) : each,
    })),
    over: Math.max(0, pool - SHAREABLE),
  };
}

// ---------------------------------------------------------------------------
// What is wrong with it

/** Something to fix, and the field it stands at (`data-field` in the page). */
type DraftError = { field: string; text: string };

/** The characters of a text. An emoji can count as several, but never as half a one. */
export const textLength = (text: string) => Array.from(text).length;

/** Characters that show nothing or turn the text around: they make one name look like another. */
const HIDDEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;
/** An emoji can be made of several, joined by this one. */
const JOINER = "\u200d";

function nameError(name: string): string | undefined {
  const text = name.trim();
  if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(text)) return "Give the token a name";
  if (textLength(text) > TEXT_LIMITS.name) return `${TEXT_LIMITS.name} characters at most`;
  if (HIDDEN.test(text.replaceAll(JOINER, ""))) return "The name has invisible characters in it";
  return undefined;
}

function tickerError(ticker: string): string | undefined {
  if (!ticker) return "Give the token a ticker";
  const { min, max } = TEXT_LIMITS.ticker;
  // Latin letters only: Cyrillic "МОN" would pass for another token.
  return /^[A-Z\d]+$/.test(ticker) && ticker.length >= min && ticker.length <= max
    ? undefined
    : `${min} to ${max} letters and numbers`;
}

const typeErrors: Record<LaunchType, string | undefined> = {
  instant: undefined,
  // Only a development build lets anyone pick it (`launchTypes` in ./features.ts).
  auction: "Auctions can't launch yet",
};

const lockError = ({ days }: DraftLock): string | undefined =>
  days !== 0 && (days < LOCK_DAYS.min || days > LOCK_DAYS.max)
    ? `${LOCK_DAYS.min} to ${LOCK_DAYS.max} days, or none`
    : undefined;

const releaseError = ({ days, release }: DraftLock): string | undefined =>
  days > 0 && release > LOCK_DAYS.maxRelease ? `${LOCK_DAYS.maxRelease} days at most` : undefined;

function splitError(split: Split): string | undefined {
  if (split.over > 0) return `There is ${SHAREABLE_PERCENT}% to share out`;
  return split.parts.filter((part) => part.points > 0).length > MAX_FEE_WALLETS
    ? `${MAX_FEE_WALLETS} wallets can get a part at most`
    : undefined;
}

/** What all founders can get together, in tokens. */
export const MAX_TOKENS = Number(TOTAL_SUPPLY) * FOUNDERS_CAP;

/** Over the founders' limit: "20% at most", or for several "Together 23%, 3% over the limit". */
function shareError(tokens: number, alone: boolean): string | undefined {
  if (tokens <= MAX_TOKENS) return undefined;
  const part = (count: number) => formatPercent(count / Number(TOTAL_SUPPLY));
  return alone
    ? `${part(MAX_TOKENS)} of the supply at most`
    : `Together ${part(tokens)}, ${part(tokens - MAX_TOKENS)} over the limit`;
}

/**
 * Everything to fix before a launch, in the page's order. `type` is how it
 * launches, `tokens` what the founders get together, `issuer` the connected
 * wallet, if there is one.
 */
export function draftErrors(
  draft: Draft,
  type: LaunchType | undefined,
  tokens: number,
  issuer?: string,
): DraftError[] {
  const errors: DraftError[] = [];
  const check = (field: string, text: string | undefined) => {
    if (text) errors.push({ field, text });
  };
  check("name", nameError(draft.name));
  check("ticker", tickerError(cleanTicker(draft.ticker)));
  if (textLength(draft.about) > TEXT_LIMITS.about) {
    check("about", `${formatCount(TEXT_LIMITS.about)} characters at most`);
  }
  for (const kind of ["x", "telegram", "website"] as const) {
    const text = draft.links[kind];
    if (text.trim() && !toLink(kind, text)) check(kind, linkErrors[kind]);
  }
  check("type", type ? typeErrors[type] : "Pick how your token launches");
  if (issuer && walletRole(draft, issuer) === "founder") {
    check("shares", "You added your own wallet as a co-founder. Remove it.");
  }
  check("shares", shareError(tokens, draft.founders.length === 1));
  if (tokens > 0) {
    for (const founder of draft.sameLock ? draft.founders.slice(0, 1) : draft.founders) {
      check(`lock-${founder.id}`, lockError(founder.lock));
      check(`release-${founder.id}`, releaseError(founder.lock));
    }
  }
  if (draft.earn) check("split", splitError(splitOf(draft)));
  return errors;
}

/** What an address already is in this draft. */
function walletRole(draft: Draft, address: string): "founder" | "wallet" | undefined {
  const is = (wallet: { address: string }) =>
    wallet.address.toLowerCase() === address.toLowerCase();
  if (draft.founders.some(is)) return "founder";
  return draft.wallets.some(is) ? "wallet" : undefined;
}

/** Why an address can't be added, or nothing when it can. `isAddress` checks its form and its checksum. */
export function newWalletError(
  draft: Draft,
  address: string,
  isAddress: (address: string) => boolean,
  issuer?: string,
): string | undefined {
  if (!address) return "Paste a wallet address";
  if (!/^0x[\da-f]{40}$/i.test(address)) return "An address starts with 0x and has 42 characters";
  if (!isAddress(address)) return "This address has a typo. Copy it again";
  if (/^0x0{40}$/.test(address)) return "Nobody can use this address";
  if (issuer?.toLowerCase() === address.toLowerCase()) return "This is your own wallet";
  return {
    founder: "This wallet is already a founder",
    wallet: "This wallet already gets a part of the fee",
    none: undefined,
  }[walletRole(draft, address) ?? "none"];
}
