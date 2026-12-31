// A launch's figures in words, the same on every page of Create.

import { shortenAddress } from "~/components/ui/address";
import { formatAmount, formatCount, formatDay, formatDollars } from "~/lib/format";
import { percentFromPoints, YOU } from "~/lib/launch-draft";
import { partOfSupply } from "~/lib/launch-plan";
import { pairDecimals, type Pair } from "~/lib/token";

/** An amount to pay: "24,377 MON", "211.05 USDC". */
export function moneyText(value: bigint, pair: Pair): string {
  const decimals = pairDecimals[pair];
  const large = value >= 1_000n * 10n ** BigInt(decimals);
  const fractionDigits = pair === "MON" && large ? 0 : 2;
  return `${formatAmount(value, { decimals, fractionDigits })} ${pair}`;
}

/** What it is worth: "≈ $212", which stays on one line. */
export const aboutDollars = (value: number) => `≈\u00a0${formatDollars(value)}`;

/** Whole tokens as a part of the supply, with two digits at most: "2.25%". */
export function shareText(tokens: number): string {
  const percent = partOfSupply(tokens) * 100;
  return percent > 0 && percent < 0.01 ? "<0.01%" : `${Number(percent.toFixed(2))}%`;
}

/** Basis points of the trading fee as a part of a trade: "0.2%". */
export const partText = (points: number) => `${percentFromPoints(points)}%`;

const days = (count: number) => (count === 1 ? "1 day" : `${formatCount(count)} days`);

/** "90 days, then 60 of release", or "None". */
export function lockText(lock: { lockDays: number; releaseDays: number }): string {
  if (lock.lockDays === 0) return "None";
  const release = lock.releaseDays > 0 ? `, then ${lock.releaseDays} of release` : "";
  return `${days(lock.lockDays)}${release}`;
}

/** The day that many days from now, in UTC like every day on Phosmo. */
export const dayIn = (count: number) => formatDay(new Date(Date.now() + count * 86_400_000));

/** The same as `WalletName` for a label, which is read and not seen. */
export const nameFor = (wallet: { id: string; address: string }) =>
  wallet.id === YOU ? "You" : shortenAddress(wallet.address);

/** Those who still have to sign: "your co-founder", "both co-founders", "all 3 co-founders". */
export const coFoundersText = (count: number) =>
  ["", "your co-founder", "both co-founders"][count] ?? `all ${count} co-founders`;
