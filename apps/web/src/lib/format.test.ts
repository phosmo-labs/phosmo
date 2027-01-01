import { describe, expect, test } from "vite-plus/test";

import {
  formatAmount,
  formatChange,
  formatClock,
  formatDay,
  formatDollars,
  formatDuration,
  formatFee,
  formatPercent,
  formatPrice,
  formatTime,
  formatTimeAgo,
  formatUtc,
  fromDecimal,
  nextTick,
  toDecimal,
} from "./format";

const mon = (whole: string) => BigInt(whole) * 10n ** 18n;

describe("toDecimal", () => {
  test("keeps every digit of a bigint", () => {
    expect(toDecimal(1_250_500_000_000_000_000_000n, 18)).toBe("1250.5");
    expect(toDecimal(1n, 18)).toBe("0.000000000000000001");
    expect(toDecimal(-15n, 1)).toBe("-1.5");
    expect(toDecimal(0n, 18)).toBe("0");
  });
});

describe("formatAmount", () => {
  test("cuts extra digits instead of rounding up", () => {
    expect(formatAmount(1_999_999_900_000_000_000n)).toBe("1.9999");
    expect(formatAmount(mon("1250"))).toBe("1,250");
  });

  test("a tiny amount reads as less than the smallest step", () => {
    expect(formatAmount(1n)).toBe("<0.0001");
    expect(formatAmount(0n)).toBe("0");
  });

  test("padded, for a column of amounts", () => {
    const column = { fractionDigits: 2, padded: true };
    expect(formatAmount(mon("1"), column)).toBe("1.00");
    expect(formatAmount("68.1", column)).toBe("68.10");
    expect(formatAmount(1n, column)).toBe("<0.01");
  });

  test("compact for cards", () => {
    expect(formatAmount(mon("1250000"), { compact: true })).toBe("1.2M");
    expect(formatAmount("7290", { compact: true })).toBe("7.2K");
    expect(formatAmount("231480", { compact: true, significantDigits: 3 })).toBe("231K");
    expect(formatAmount("38590", { compact: true, significantDigits: 3 })).toBe("38.5K");
  });
});

describe("formatDollars", () => {
  test("has cents only for small amounts that need them", () => {
    expect(formatDollars(1.0005)).toBe("$1");
    expect(formatDollars(4.351)).toBe("$4.35");
    expect(formatDollars(9.999)).toBe("$10");
    expect(formatDollars(212.4)).toBe("$212");
    expect(formatDollars(40_107)).toBe("$40,107");
  });
});

describe("formatPrice and formatChange", () => {
  test("four significant digits", () => {
    expect(formatPrice("0.000042137")).toBe("0.00004214");
    expect(formatPrice(1234.56)).toBe("1,235");
  });

  test("signed percent", () => {
    expect(formatChange(0.124)).toBe("+12.4%");
    expect(formatChange(-0.031)).toBe("-3.1%");
    expect(formatChange(0)).toBe("0%");
  });
});

describe("formatDuration", () => {
  const s = 1000;
  const m = 60 * s;
  const h = 60 * m;
  const d = 24 * h;

  test("the two largest units", () => {
    expect(formatDuration(3 * d + 4 * h + 5 * m)).toBe("3d 4h");
    expect(formatDuration(4 * h + 12 * m + 9 * s)).toBe("4h 12m");
    expect(formatDuration(12 * m + 30 * s)).toBe("12m 30s");
    expect(formatDuration(45 * s + 900)).toBe("45s");
    expect(formatDuration(-5 * s)).toBe("0s");
  });

  test("spelled out for screen readers", () => {
    expect(formatDuration(d + 2 * h, true)).toBe("1 day, 2 hours");
  });

  test("the largest unit alone, cut down, for a list", () => {
    expect(formatDuration(14 * h + 59 * m, false, 1)).toBe("14h");
    expect(formatDuration(2 * d + 23 * h, false, 1)).toBe("2d");
    expect(formatDuration(40 * m + 30 * s, true, 1)).toBe("40 minutes");
  });

  test("a clock for a countdown's last hour, hours when there are any", () => {
    expect(formatClock(12 * m + 41 * s + 900)).toBe("12:41");
    expect(formatClock(7 * s)).toBe("0:07");
    expect(formatClock(h + 2 * m + 9 * s)).toBe("1:02:09");
    expect(formatClock(-5 * s)).toBe("0:00");
  });

  test("time ago in its largest unit", () => {
    expect(formatTimeAgo(30 * s)).toBe("just now");
    expect(formatTimeAgo(5 * m + 10 * s)).toBe("5m ago");
    expect(formatTimeAgo(2 * d + 5 * h)).toBe("2d ago");
    expect(formatTimeAgo(d + h, true)).toBe("1 day ago");
    expect(formatTimeAgo(6 * d + h, false, true)).toBe("6d");
    expect(formatTimeAgo(10 * s, false, true)).toBe("now");
  });

  test("ticks each minute, then each second in the last hour", () => {
    expect(nextTick(2 * h + 30 * s)).toBe(30 * s);
    expect(nextTick(2 * h)).toBe(m);
    expect(nextTick(10 * m + 250)).toBe(250);
    // A clock shows its seconds at any length.
    expect(nextTick(2 * h + 30 * s, true)).toBe(s);
  });
});

test("a decimal string in base units, the way back from toDecimal", () => {
  expect(fromDecimal("12.5", 18)).toBe(12_500_000_000_000_000_000n);
  expect(fromDecimal(".5", 6)).toBe(500_000n);
  expect(fromDecimal("3.", 6)).toBe(3_000_000n);
  expect(fromDecimal("", 18)).toBe(0n);
  expect(fromDecimal(".", 18)).toBe(0n);
  expect(fromDecimal("1.23456789", 6)).toBe(1_234_567n);
  expect(fromDecimal("7", 0)).toBe(7n);
});

test("a part of a whole", () => {
  expect(formatPercent(0.584)).toBe("58.4%");
  expect(formatPercent(0.04)).toBe("4%");
  expect(formatPercent(0.04, 1)).toBe("4.0%");
  expect(formatPercent(0.0002)).toBe("<0.1%");
  expect(formatPercent(0)).toBe("0%");
});

test("a fee keeps its hundredths of a percent, and shows none it doesn't have", () => {
  expect([0.005, 0.001, 0.0015, 0].map(formatFee)).toEqual(["0.5%", "0.1%", "0.15%", "0%"]);
});

test("a day in UTC, with the year once it is far off", () => {
  const now = Date.parse("2026-12-14T12:00:00Z");
  expect(formatDay(new Date("2027-03-06T23:30:00Z"), now)).toBe("Mar 6");
  expect(formatDay(new Date("2028-03-06T00:30:00Z"), now)).toBe("Mar 6, 2028");
});

test("a time of day, on the 24-hour clock", () => {
  // The reader's own zone: made from local parts, so the test passes in any.
  expect(formatTime(new Date(2026, 11, 14, 14, 32, 59))).toBe("14:32");
  expect(formatTime(new Date(2026, 11, 14, 0, 5))).toBe("00:05");
});

test("formatUtc names one moment for everyone", () => {
  expect(formatUtc(new Date("2027-01-05T14:30:00Z"))).toBe("Jan 5, 14:30 UTC");
  expect(formatUtc(new Date("2026-12-31T23:30:00-01:00"))).toBe("Jan 1, 00:30 UTC");
});
