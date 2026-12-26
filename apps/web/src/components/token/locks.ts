// The founders' locks in words. A lock is a cliff (nothing moves until it
// ends), then a release over some days, or all at once.

import { formatCount, formatDay } from "~/lib/format";
import { shortestLock, type Token, type TokenFounder } from "~/lib/token";

const DAY = 86_400_000;

const days = (count: number) => (count === 1 ? "1 day" : `${formatCount(count)} days`);

type Launch = Pick<Token, "launchedAt">;
type Lock = Pick<TokenFounder, "lockDays" | "releaseDays">;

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

/** All founders' locks, as the score reads them. */
export function locksSentence(founders: Lock[]): string {
  const locked = founders.filter((founder) => founder.lockDays > 0);
  if (locked.length === 0) {
    return founders.length === 1
      ? "The founder's share isn't locked"
      : "No founder's share is locked";
  }
  const [first] = locked;
  const same = locked.every(
    (founder) => founder.lockDays === first.lockDays && founder.releaseDays === first.releaseDays,
  );
  const terms = same
    ? `a ${lockTerms(first)}`
    : `locked for ${days(shortestLock({ founders: locked }))} or more`;
  if (locked.length < founders.length) {
    return `${locked.length} of ${founders.length} founders: ${terms}`;
  }
  return `${founders.length === 1 ? "The founder" : "Every founder"}: ${terms}`;
}

/** How many founders, and how many of them locked: "3, all locked"; before the launch "3, locked at launch". */
export function lockedSummary(founders: Lock[], launched = true): string {
  const locked = founders.filter((founder) => founder.lockDays > 0).length;
  const count = formatCount(founders.length);
  if (locked === 0) return `${count}, not locked`;
  if (!launched) {
    return `${count}, ${locked < founders.length ? `${locked} ` : ""}locked at launch`;
  }
  if (locked < founders.length) return `${count}, ${locked} locked`;
  return founders.length === 1 ? `${count}, locked` : `${count}, all locked`;
}
