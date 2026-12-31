import { describe, expect, test } from "vite-plus/test";

import { daysOfChange, freeOn, lockedAt } from "./lock-schedule";

describe("lockedAt", () => {
  test("nothing moves until the lock ends, then evenly less is locked", () => {
    const lock = { days: 90, release: 60 };
    expect(lockedAt(lock, 0)).toBe(1);
    expect(lockedAt(lock, 90)).toBe(1);
    expect(lockedAt(lock, 105)).toBe(0.75);
    expect(lockedAt(lock, 120)).toBe(0.5);
    expect(lockedAt(lock, freeOn(lock))).toBe(0);
    expect(lockedAt(lock, 400)).toBe(0);
  });

  test("without a release all of it is free on the lock's last day", () => {
    expect(lockedAt({ days: 30, release: 0 }, 29)).toBe(1);
    expect(lockedAt({ days: 30, release: 0 }, 30)).toBe(0);
  });

  test("without a lock nothing ever was", () => {
    expect(lockedAt({ days: 0, release: 0 }, 0)).toBe(0);
  });
});

describe("daysOfChange", () => {
  test("goes from the launch to the end of the lock, then day by day", () => {
    expect(daysOfChange([{ days: 30, release: 3 }])).toEqual([0, 30, 31, 32, 33]);
    expect(daysOfChange([{ days: 30, release: 0 }])).toEqual([0, 30]);
  });

  test("takes the days of several locks together, each once and in order", () => {
    const locks = [
      { days: 30, release: 2 },
      { days: 7, release: 0 },
      { days: 31, release: 2 },
      { days: 0, release: 0 },
    ];
    expect(daysOfChange(locks)).toEqual([0, 7, 30, 31, 32, 33]);
  });
});
