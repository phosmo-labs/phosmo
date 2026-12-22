// The chart's axes: round steps for the market cap, and the times under it.

export type Scale = {
  min: number;
  max: number;
  /** The lines across, lowest first. */
  ticks: number[];
};

/** From zero, where four steps make the axis: close together, so it wastes little height. */
const CLOSE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
/** Fitted, where an axis starts anywhere: the roundest, so its values stay round. */
const ROUND_STEPS = [1, 2, 2.5, 5, 10];

/** The smallest of `steps`, at the size of `rough`, that is at least `rough`: 74,000 gives 80,000. */
function stepFor(rough: number, steps: number[]): number {
  const power = 10 ** Math.floor(Math.log10(rough));
  return (steps.find((step) => step * power >= rough * 0.999) ?? 10) * power;
}

/** Undoes what adding steps up leaves behind (0.30000000000000004). */
const clean = (value: number) => Number(value.toPrecision(12));

/**
 * The market cap axis. From zero once the line has doubled or halved on its
 * way, so its height shows by how much; fitted to the line below that, where
 * a few percent would be flat from zero.
 */
export function valueScale(values: number[]): Scale {
  const low = Math.min(...values);
  const high = Math.max(...values, 1e-9);
  if (low <= high / 2) {
    const step = stepFor(high / 4, CLOSE_STEPS);
    return { min: 0, max: clean(step * 4), ticks: [0, 1, 2, 3, 4].map((n) => clean(n * step)) };
  }
  // A flat line still needs an axis: a percent of its value.
  const step = stepFor((high - low || high * 0.01) / 3, ROUND_STEPS);
  const first = Math.floor(low / step);
  const last = Math.max(first + 1, Math.ceil(high / step));
  const ticks = Array.from({ length: last - first + 1 }, (_, n) => clean((first + n) * step));
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const timeSteps = [
  ...[1, 2, 5, 10, 15, 30].map((n) => n * MINUTE),
  ...[1, 2, 3, 4, 6, 12].map((n) => n * HOUR),
  ...[1, 2, 5, 10, 30, 60, 120, 365].map((n) => n * DAY),
];

/** The most times under the chart. */
const MAX_TIMES = 7;

export type TimeTick = {
  at: number;
  /** A day ("Dec 8"), or a time of day ("14:30"). */
  day: boolean;
};

/**
 * Round times between two moments, in the reader's own time zone: days for a
 * long line, hours or minutes for a short one, with the day at midnight.
 */
export function timeTicks(from: number, to: number): TimeTick[] {
  const span = to - from;
  const step = timeSteps.find((ms) => span / ms <= MAX_TIMES) ?? timeSteps[timeSteps.length - 1];
  const local = (at: number) => at - new Date(at).getTimezoneOffset() * MINUTE;
  const offset = local(from) - from;
  const ticks: TimeTick[] = [];
  for (let at = Math.ceil((from + offset) / step) * step; at <= to + offset; at += step) {
    ticks.push({ at: at - offset, day: at % DAY === 0 });
  }
  return ticks;
}
