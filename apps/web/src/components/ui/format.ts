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

export type AmountFormat = {
  /** Base-unit decimals of a bigint value; 18 for MON. */
  decimals?: number;
  /** Fraction digits shown; 4 by default, 1 when compact. */
  fractionDigits?: number;
  /** 1.2K, 3.4M: for cards and stats. */
  compact?: boolean;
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
    maximumFractionDigits: fractionDigits,
    roundingMode: "trunc",
    notation: options.compact ? "compact" : "standard",
  });
  const text = format.format(decimal as Intl.StringNumericLiteral);
  if (/^-?0$/.test(text) && /[1-9]/.test(decimal)) {
    const smallest = format.format(10 ** -fractionDigits);
    return `${decimal.startsWith("-") ? ">-" : "<"}${smallest}`;
  }
  return text;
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

const units = [
  { short: "d", long: "day", ms: 86_400_000 },
  { short: "h", long: "hour", ms: 3_600_000 },
  { short: "m", long: "minute", ms: 60_000 },
  { short: "s", long: "second", ms: 1_000 },
] as const;

/**
 * Time left as its two largest units: "3d 4h", "4h 12m", "12m 30s", "45s".
 * `long` spells them out for screen readers: "3 days, 4 hours".
 */
export function formatDuration(ms: number, long = false): string {
  let rest = Math.max(0, Math.floor(ms / 1000) * 1000);
  const parts: string[] = [];
  for (const unit of units) {
    const count = Math.floor(rest / unit.ms);
    rest -= count * unit.ms;
    if (parts.length === 0 && count === 0 && unit.short !== "s") continue;
    parts.push(long ? `${count} ${unit.long}${count === 1 ? "" : "s"}` : `${count}${unit.short}`);
    if (parts.length === 2) break;
  }
  return parts.join(long ? ", " : " ");
}

/** When the next whole step of a countdown falls: each second in the last hour, else each minute. */
export function nextTick(msLeft: number): number {
  const step = msLeft <= 3_600_000 ? 1_000 : 60_000;
  return msLeft % step || step;
}

/** A full date and time, for a title or tooltip. */
const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}
