// The founders' locks in words. A lock is a cliff (nothing moves until it
// ends), then a release over some days, or all at once.

import { formatCount, formatDay } from "~/lib/format";
import type { FoundedToken } from "~/lib/profile";
import { holdsTokens, shortestLock, type Token, type TokenFounder } from "~/lib/token";

const DAY = 86_400_000;

const days = (count: number) => (count === 1 ? "1 day" : `${formatCount(count)} days`);

type Launch = Pick<Token, "launchedAt">;
type Lock = Pick<TokenFounder, "lockDays" | "releaseDays">;
/** With the founder's share, which can be none: then there is nothing to lock. */
type ShareLock = Lock & { share?: number };

/** When a founder's cliff ends, in Unix ms. */
const cliffEnd = (token: Launch, lock: Lock) =>
  new Date(token.launchedAt).getTime() + lock.lockDays * DAY;

/** The day until which a founder's whole share is locked; nothing once it has begun to unlock. */
export function lockedUntil(token: Launch, lock: Lock, now = Date.now()): string | undefined {
  const end = cliffEnd(token, lock);
  return lock.lockDays > 0 && end > now ? formatDay(new Date(end), now) : undefined;
}

/** One founder's lock: "Cliff ends Mar 6, then 60 days of release". */
export function lockText(token: Launch, lock: Lock, now = Date.now()): string {
  if (lock.lockDays <= 0) return "Not locked";
  const end = cliffEnd(token, lock);
  const day = formatDay(new Date(end), now);
  if (end > now) {
    return lock.releaseDays > 0
      ? `Cliff ends ${day}, then ${days(lock.releaseDays)} of release`
      : `Locked until ${day}`;
  }
  return end + lock.releaseDays * DAY > now
    ? `Cliff ended ${day}, unlocking over ${days(lock.releaseDays)}`
    : "Unlocked";
}

/** The same before the launch, from which a lock runs: "30-day cliff, then 30 days of release". */
export function lockTerms(lock: Lock): string {
  const cliff = `${lock.lockDays}-day cliff`;
  return lock.releaseDays > 0 ? `${cliff}, then ${days(lock.releaseDays)} of release` : cliff;
}

/**
 * One founder's lock in a few words, for a list of tokens: whether it holds
 * anything back now, and until when, or that it did once.
 */
export function founderLock(
  founded: Pick<FoundedToken, "state" | "since" | "lock">,
  now = Date.now(),
): { locked: boolean; text: string } {
  const { state, since, lock } = founded;
  if (lock.lockDays <= 0) return { locked: false, text: "Not locked" };
  if (state !== "launched") {
    return { locked: true, text: `Locks for ${days(lock.lockDays)} at launch` };
  }
  const from = cliffEnd({ launchedAt: since }, lock);
  const to = from + lock.releaseDays * DAY;
  const day = (at: number) => formatDay(new Date(at), now);
  if (from > now) return { locked: true, text: `Locked until ${day(from)}` };
  if (to > now) return { locked: true, text: `Unlocking until ${day(to)}` };
  return { locked: false, text: `Was locked until ${day(to)}` };
}

/**
 * All founders' locks, as the score reads them. Once launched it speaks only
 * of founders who hold tokens; before that their bids can still get them some.
 */
export function locksSentence(founders: ShareLock[], launched = true): string {
  const holding = launched ? founders.filter(holdsTokens) : founders;
  if (holding.length === 0) {
    return `${founders.length === 1 ? "The founder holds no" : "No founder holds any"} tokens, so there is nothing to lock`;
  }
  if (holding.length < founders.length) return someHoldSentence(holding, founders.length);
  const locked = founders.filter((founder) => founder.lockDays > 0);
  if (locked.length === 0) {
    return founders.length === 1
      ? "The founder's share isn't locked"
      : "No founder's share is locked";
  }
  if (locked.length < founders.length) {
    return `${locked.length} of ${founders.length} founders: ${sharedTerms(locked)}`;
  }
  return `${founders.length === 1 ? "The founder" : "Every founder"}: ${sharedTerms(locked)}`;
}

/** Only some of `count` founders hold tokens: how many, and their locks. */
function someHoldSentence(holding: Lock[], count: number): string {
  const locked = holding.filter((founder) => founder.lockDays > 0);
  const who = `${holding.length} of ${count} founders ${holding.length === 1 ? "holds" : "hold"} tokens`;
  if (locked.length === 0) return `${who}, and they aren't locked`;
  return locked.length < holding.length
    ? `${who}, ${locked.length} of them locked: ${sharedTerms(locked)}`
    : `${who}: ${sharedTerms(locked)}`;
}

/** The terms of several locks: theirs when they are the same, else the shortest. */
function sharedTerms(locked: Lock[]): string {
  const [first] = locked;
  const same = locked.every(
    (founder) => founder.lockDays === first.lockDays && founder.releaseDays === first.releaseDays,
  );
  return same
    ? `a ${lockTerms(first)}`
    : `locked for ${days(shortestLock({ founders: locked }))} or more`;
}

/**
 * How many founders, and how many of them locked: "3, all locked"; before the
 * launch "3, locked at launch". Once launched, only those with tokens count:
 * "3, 2 with tokens, locked", or "1, no tokens".
 */
export function lockedSummary(founders: ShareLock[], launched = true): string {
  const holding = launched ? founders.filter(holdsTokens).length : founders.length;
  const locked = founders.filter(
    (founder) => founder.lockDays > 0 && (!launched || holdsTokens(founder)),
  ).length;
  const count = formatCount(founders.length);
  if (holding === 0) return `${count}, no tokens`;
  if (holding < founders.length) {
    const how = locked === 0 ? "not locked" : locked < holding ? `${locked} locked` : "locked";
    return `${count}, ${holding} with tokens, ${how}`;
  }
  if (locked === 0) return `${count}, not locked`;
  if (!launched) {
    return `${count}, ${locked < founders.length ? `${locked} ` : ""}locked at launch`;
  }
  if (locked < founders.length) return `${count}, ${locked} locked`;
  return founders.length === 1 ? `${count}, locked` : `${count}, all locked`;
}
