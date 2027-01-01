// Number and time formatting for the Data components, and for app code that
// shows the same values as text. One locale for now: the app is English, and
// the server and the browser must print the same text.

const locale = "en-US";

/** A bigint in base units (wei) as an exact decimal string, like viem's formatUnits. */
export function toDecimal(value: bigint, decimals: number): string {
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString().padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals).replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

/**
 * A decimal string ("12.5") in base units, the way back from `toDecimal`.
 * Nothing yet ("" or ".") is 0; digits past the token's own are cut.
 */
export function fromDecimal(text: string, decimals: number): bigint {
  const [whole = "", fraction = ""] = text.split(".");
  return BigInt(whole + fraction.slice(0, decimals).padEnd(decimals, "0") || "0");
}

export type AmountFormat = {
  /** Base-unit decimals of a bigint value; 18 for MON. */
  decimals?: number;
  /** Fraction digits shown; 4 by default, 1 when compact. */
  fractionDigits?: number;
  /** Always that many fraction digits ("1.00"), so a column of amounts lines up. */
  padded?: boolean;
  /** 1.2K, 3.4M: for cards and stats. */
  compact?: boolean;
  /**
   * Significant digits in place of fraction digits, as a card shows a market
   * cap: 3 gives "231K" and "38.5K". Cut like the rest.
   */
  significantDigits?: number;
};

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(options: Intl.NumberFormatOptions) {
  const key = JSON.stringify(options);
  let format = formatters.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, options);
    formatters.set(key, format);
  }
  return format;
}

/**
 * A token amount. Digits past the shown ones are cut, never rounded up, so a
 * balance never reads as more than it is; a tiny non-zero amount reads "<0.0001".
 */
export function formatAmount(value: bigint | string, options: AmountFormat = {}): string {
  const decimal = typeof value === "bigint" ? toDecimal(value, options.decimals ?? 18) : value;
  const fractionDigits = options.fractionDigits ?? (options.compact ? 1 : 4);
  const format = formatter({
    ...(options.significantDigits
      ? { maximumSignificantDigits: options.significantDigits }
      : {
          minimumFractionDigits: options.padded ? fractionDigits : undefined,
          maximumFractionDigits: fractionDigits,
        }),
    roundingMode: "trunc",
    notation: options.compact ? "compact" : "standard",
  });
  const text = format.format(decimal as Intl.StringNumericLiteral);
  if (/^-?0(\.0+)?$/.test(text) && /[1-9]/.test(decimal)) {
    const smallest = format.format(10 ** -fractionDigits);
    return `${decimal.startsWith("-") ? ">-" : "<"}${smallest}`;
  }
  return text;
}

/** A count, like backers or seeds: whole, with thousands separators. */
export function formatCount(value: number): string {
  return formatter({ maximumFractionDigits: 0 }).format(value);
}

/** A unit price: four significant digits, so 0.00004213 and 1,234 both read well. */
export function formatPrice(value: number | string): string {
  return formatter({ maximumSignificantDigits: 4 }).format(value as Intl.StringNumericLiteral);
}

/** A change as a signed percent from a fraction: 0.124 reads "+12.4%". */
export function formatChange(fraction: number): string {
  return formatter({
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  }).format(fraction);
}

/**
 * A part of a whole, from a fraction: 0.584 reads "58.4%", and a small one
 * that isn't zero "<0.1%". `digits` pins the fraction digits, so a column of
 * shares lines up ("4.0%").
 */
export function formatPercent(fraction: number, digits?: number): string {
  if (fraction > 0 && fraction < 0.001) return "<0.1%";
  return formatter({
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits ?? 1,
  }).format(fraction);
}

/**
 * A fee as a part of a trade: "0.5%", "0.15%". Fees are set in hundredths of a
 * percent, so it shows two digits where there are two, and never rounds one away.
 */
export function formatFee(fraction: number): string {
  return formatter({ style: "percent", maximumFractionDigits: 2 }).format(fraction);
}

/** Dollars, for what an amount is worth: "$1", "$4.35", "$212". Cents only show below ten dollars. */
export function formatDollars(value: number): string {
  const cents = value < 10 && Math.round(value * 100) % 100 !== 0;
  return formatter({
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(value);
}

const units = [
  { short: "d", long: "day", ms: 86_400_000 },
  { short: "h", long: "hour", ms: 3_600_000 },
  { short: "m", long: "minute", ms: 60_000 },
  { short: "s", long: "second", ms: 1_000 },
] as const;

/**
 * Time left as its two largest units: "3d 4h", "4h 12m", "12m 30s", "45s".
 * `long` spells them out for screen readers: "3 days, 4 hours". A `count` of 1
 * keeps only the largest unit, cut down, for a list: "3d", "4h".
 */
export function formatDuration(ms: number, long = false, count: 1 | 2 = 2): string {
  let rest = Math.max(0, Math.floor(ms / 1000) * 1000);
  const parts: string[] = [];
  for (const unit of units) {
    const value = Math.floor(rest / unit.ms);
    rest -= value * unit.ms;
    if (parts.length === 0 && value === 0 && unit.short !== "s") continue;
    parts.push(long ? `${value} ${unit.long}${value === 1 ? "" : "s"}` : `${value}${unit.short}`);
    if (parts.length === count) break;
  }
  return parts.join(long ? ", " : " ");
}

/**
 * Time left as a clock, for a countdown of minutes or a few hours: "12:41", "0:07",
 * and with hours "1:02:09". Seconds are cut, never rounded up.
 */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

/**
 * How long ago, in its largest unit: "2d ago", "3h ago", "5m ago", or "just
 * now" under a minute. `long` spells it out: "2 days ago"; `short` drops the
 * "ago": "2d", or "now".
 */
export function formatTimeAgo(ms: number, long = false, short = false): string {
  if (ms < 60_000) return short ? "now" : "just now";
  return short ? formatDuration(ms, long, 1) : `${formatDuration(ms, long, 1)} ago`;
}

/**
 * When the next whole step of a countdown falls: each second in the last hour,
 * else each minute. `seconds` is for a clock, which shows them at any length.
 */
export function nextTick(msLeft: number, seconds = false): number {
  const step = seconds || msLeft <= 3_600_000 ? 1_000 : 60_000;
  return msLeft % step || step;
}

/** A full date and time, for a title or tooltip. */
const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}

const timeOfDay = new Intl.DateTimeFormat(locale, {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** A time of day in the reader's own time zone: "14:32". It waits for the browser (`LocalTime`). */
export function formatTime(date: Date | number): string {
  return timeOfDay.format(date);
}

const day = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" });
const dayAndYear = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });

/**
 * A day, like the end of a lock: "Mar 6", with the year when it is ten months
 * away or more ("Mar 6, 2028"). In UTC, so the server and every reader print
 * the same day.
 */
export function formatDay(date: Date, now = Date.now()): string {
  const away = Math.abs(date.getTime() - now) / 86_400_000;
  return (away < 300 ? day : dayAndYear).format(date);
}

const utc = new Intl.DateTimeFormat(locale, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

/** A day and time that reads the same everywhere, for a picture many people see: "Jan 5, 14:30 UTC". */
export function formatUtc(date: Date): string {
  return `${utc.format(date)} UTC`;
}
