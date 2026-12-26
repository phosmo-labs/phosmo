import { describe, expect, test } from "vite-plus/test";

import { timeTicks, valueScale } from "./chart-scale";

describe("valueScale", () => {
  test("a line that at least doubled starts from zero, in four round steps", () => {
    expect(valueScale([50_000, 298_000, 231_400])).toEqual({
      min: 0,
      max: 320_000,
      ticks: [0, 80_000, 160_000, 240_000, 320_000],
    });
  });

  test("a line that moved a few percent is fitted, on round values around it", () => {
    const scale = valueScale([6_321, 6_480]);
    expect(scale.ticks).toEqual([6_300, 6_400, 6_500]);
    expect([scale.min, scale.max]).toEqual([6_300, 6_500]);
  });

  test.each([[[5_000, 5_000]], [[0.004]], [[0, 0]]])("%j still gets an axis", (values) => {
    const scale = valueScale(values);
    expect(scale.max).toBeGreaterThan(scale.min);
    expect(scale.min).toBeLessThanOrEqual(Math.min(...values));
    expect(scale.max).toBeGreaterThanOrEqual(Math.max(...values));
  });
});

describe("timeTicks", () => {
  // Local times, as a reader's browser sees them, whatever zone the test runs in.
  const at = (...parts: [number, number, number, number?, number?]) => new Date(...parts).getTime();

  test("a week has a tick at each midnight", () => {
    const ticks = timeTicks(at(2026, 11, 8, 10), at(2026, 11, 14, 12));
    expect(ticks.map((tick) => new Date(tick.at).getDate())).toEqual([9, 10, 11, 12, 13, 14]);
    expect(ticks.every((tick) => tick.day && new Date(tick.at).getHours() === 0)).toBe(true);
  });

  test("a day has round hours, and the date at midnight", () => {
    const ticks = timeTicks(at(2026, 11, 13, 14, 20), at(2026, 11, 14, 14, 20));
    expect(ticks.map((tick) => new Date(tick.at).getHours())).toEqual([16, 20, 0, 4, 8, 12]);
    expect(ticks.filter((tick) => tick.day)).toHaveLength(1);
  });

  test("an hour has round minutes, never more than seven", () => {
    const ticks = timeTicks(at(2026, 11, 14, 11, 3), at(2026, 11, 14, 12, 3));
    expect(ticks.map((tick) => new Date(tick.at).getMinutes())).toEqual([10, 20, 30, 40, 50, 0]);
  });
});
