import { describe, expect, test } from "vite-plus/test";

import {
  founderLock,
  lockedSummary,
  lockedUntil,
  locksSentence,
  lockTerms,
  lockText,
} from "./locks";

const DAY = 86_400_000;
const launchedAt = "2026-12-06T12:00:00Z";
const token = { launchedAt };
const now = Date.parse(launchedAt) + 8 * DAY;
const lock = (lockDays: number, releaseDays = 0) => ({ lockDays, releaseDays });
/** A founder who launched without tokens, which the contract gives no lock. */
const none = { ...lock(0), share: 0 };

describe("one founder's lock", () => {
  test("before the cliff: its day, and the release after it", () => {
    expect(lockText(token, lock(90, 60), now)).toBe("Cliff ends Mar 6, then 60 days of release");
    expect(lockText(token, lock(90), now)).toBe("Locked until Mar 6");
    expect(lockedUntil(token, lock(90, 60), now)).toBe("Mar 6");
  });

  test("past the cliff: unlocking, then unlocked", () => {
    expect(lockText(token, lock(3, 30), now)).toBe("Cliff ended Dec 9, unlocking over 30 days");
    expect(lockText(token, lock(3), now)).toBe("Unlocked");
    expect(lockedUntil(token, lock(3, 30), now)).toBeUndefined();
  });

  test("no lock says so", () => {
    expect(lockText(token, lock(0), now)).toBe("Not locked");
    expect(lockedUntil(token, lock(0), now)).toBeUndefined();
  });
});

describe("one founder's lock in a list of tokens", () => {
  const state = "launched" as const;
  test.each([
    [lock(90, 60), { locked: true, text: "Locked until Mar 6" }],
    [lock(3, 30), { locked: true, text: "Unlocking until Jan 8" }],
    [lock(3), { locked: false, text: "Was locked until Dec 9" }],
    [lock(3, 2), { locked: false, text: "Was locked until Dec 11" }],
    [lock(0), { locked: false, text: "Not locked" }],
  ])("launched, %j", (of, line) => {
    expect(founderLock({ state, since: launchedAt, lock: of }, now)).toEqual(line);
  });

  test("before the launch it hasn't begun", () => {
    const auction = { state: "auction", since: launchedAt } as const;
    expect(founderLock({ ...auction, lock: lock(30, 30) }, now)).toEqual({
      locked: true,
      text: "Locks for 30 days at launch",
    });
    expect(founderLock({ ...auction, lock: lock(0) }, now).text).toBe("Not locked");
  });
});

describe("every founder's", () => {
  test.each([
    [[lock(90, 60), lock(90, 60)], "Every founder: a 90-day cliff, then 60 days of release"],
    [[lock(90, 60), lock(60, 60)], "Every founder: locked for 60 days or more"],
    [[lock(30)], "The founder: a 30-day cliff"],
    [[lock(7), lock(7), lock(0), lock(0)], "2 of 4 founders: a 7-day cliff"],
    [[lock(0), lock(0)], "No founder's share is locked"],
    [[lock(0)], "The founder's share isn't locked"],
  ])("%j", (founders, text) => {
    expect(locksSentence(founders)).toBe(text);
  });

  test.each([
    [[none], "The founder holds no tokens, so there is nothing to lock"],
    [[none, none], "No founder holds any tokens, so there is nothing to lock"],
    [[lock(90, 60), none], "1 of 2 founders holds tokens: a 90-day cliff, then 60 days of release"],
    [[lock(90), lock(60), none], "2 of 3 founders hold tokens: locked for 60 days or more"],
    [[lock(7), lock(0), none], "2 of 3 founders hold tokens, 1 of them locked: a 7-day cliff"],
    [[lock(0), none], "1 of 2 founders holds tokens, and they aren't locked"],
  ])("without tokens there is nothing to lock: %j", (founders, text) => {
    expect(locksSentence(founders)).toBe(text);
  });

  test("the short form without tokens", () => {
    expect(lockedSummary([none])).toBe("1, no tokens");
    expect(lockedSummary([none, none])).toBe("2, no tokens");
    expect(lockedSummary([lock(90), none])).toBe("2, 1 with tokens, locked");
    expect(lockedSummary([lock(90), lock(0), none])).toBe("3, 2 with tokens, 1 locked");
    expect(lockedSummary([lock(0), none])).toBe("2, 1 with tokens, not locked");
  });

  test("before the launch, bids can still get a founder tokens", () => {
    expect(locksSentence([{ ...lock(30), share: 0 }], false)).toBe("The founder: a 30-day cliff");
    expect(locksSentence([none], false)).toBe("The founder's share isn't locked");
    expect(lockedSummary([{ ...lock(30), share: 0 }], false)).toBe("1, locked at launch");
  });

  test("the short form for a closed section", () => {
    expect(lockedSummary([lock(90), lock(60)])).toBe("2, all locked");
    expect(lockedSummary([lock(90), lock(0)])).toBe("2, 1 locked");
    expect(lockedSummary([lock(90)])).toBe("1, locked");
    expect(lockedSummary([lock(0)])).toBe("1, not locked");
  });

  test("before the launch, when the locks start", () => {
    expect(lockedSummary([lock(30), lock(30)], false)).toBe("2, locked at launch");
    expect(lockedSummary([lock(30), lock(0)], false)).toBe("2, 1 locked at launch");
    expect(lockedSummary([lock(0)], false)).toBe("1, not locked");
    expect(lockTerms(lock(30, 30))).toBe("30-day cliff, then 30 days of release");
    expect(lockTerms(lock(30))).toBe("30-day cliff");
  });
});
