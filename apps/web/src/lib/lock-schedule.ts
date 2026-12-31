// How a founder lock runs out, in days after the launch. The contract releases
// evenly and all the time, down to the second; a page shows it day by day.

import type { DraftLock } from "./launch-draft";

/** The part that still can't move on a day: all of it, then evenly less through the release. */
export function lockedAt(lock: DraftLock, day: number): number {
  if (day < lock.days) return 1;
  if (lock.release === 0) return 0;
  return Math.max(0, 1 - (day - lock.days) / lock.release);
}

/** The day the last of it is free. */
export const freeOn = (lock: DraftLock): number => lock.days + lock.release;

/**
 * The days on which something can be read: the launch, the end of each lock,
 * and every day of a release. In between nothing changes.
 */
export function daysOfChange(locks: DraftLock[]): number[] {
  const days = new Set([0]);
  for (const lock of locks) {
    for (let day = lock.days; day <= freeOn(lock); day++) days.add(day);
  }
  return [...days].sort((a, b) => a - b);
}
