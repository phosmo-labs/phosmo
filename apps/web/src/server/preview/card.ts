// What a token's share picture says, apart from how it looks (./draw.ts).

import "server-only";
import { addressHue } from "~/components/ui/avatar";
import { type ScoreLevel, scoreLevel } from "~/components/ui/score-bar";
import { formatUtc } from "~/lib/format";
import { colorFromHue, pictureInk } from "~/lib/picture-color";
import { minimumReached, type PageToken, toMissed } from "~/lib/token";

import { drawable, firstLetter } from "./text";

/** A label and what it says, as the token page's figures are. */
export type Fact = {
  label: string;
  value: string;
  /** Colours the dot before a score. */
  level?: ScoreLevel;
  /** After the value, smaller. */
  unit?: string;
  /** It didn't work out: in red. */
  bad?: boolean;
};

export type Card = {
  name: string;
  /** With its "$"; "" when nothing of it can be drawn. */
  ticker: string;
  /** The token's own picture, as a path; without one, its letter stands there. */
  picture?: string;
  letter: string;
  /** The letter's colour. */
  ink: string;
  /** The name belongs to a token this isn't (docs/design/name-checks.md). */
  warning?: string;
  facts: Fact[];
};

/** Longer names exist, but at this length two lines are full. */
const NAME_LENGTH = 48;
const TICKER_LENGTH = 16;

/** The token's card at `now`: an auction can end while its picture is asked for. */
export function cardFor(asked: PageToken, now = Date.now()): Card {
  const ended = asked.state === "auction" && now >= Date.parse(asked.launchesAt);
  const token =
    asked.state === "auction" && ended && !minimumReached(asked) ? toMissed(asked) : asked;
  const { address } = token;
  const name = drawable(token.name, NAME_LENGTH) || `${address.slice(0, 6)}…${address.slice(-4)}`;
  const ticker = drawable(token.ticker, TICKER_LENGTH);
  return {
    name,
    ticker: ticker && `$${ticker}`,
    picture: token.picture,
    letter: firstLetter(ticker || name),
    ink: pictureInk(token.color ?? colorFromHue(addressHue(address))).light,
    warning:
      token.state !== "missed" && token.known ? `This isn't ${token.known.label}` : undefined,
    facts: factsOf(token, ended),
  };
}

function factsOf(token: PageToken, ended: boolean): Fact[] {
  if (token.state === "missed") {
    return [{ label: "Missed its minimum raise", value: "Didn't launch", bad: true }];
  }
  const score = { value: String(token.score), level: scoreLevel(token.score), unit: "of 100" };
  if (token.state === "launched") return [{ label: "Score", ...score }];
  return [
    { label: "Score so far", ...score },
    ended
      ? { label: "Auction ended", value: "Launching" }
      : { label: "Auction ends", value: formatUtc(new Date(token.launchesAt)) },
  ];
}
