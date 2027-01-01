import { describe, expect, it } from "vite-plus/test";

import {
  testAuctionDetails,
  testDetails,
  testMissedDetails,
} from "~/components/token/test-details";

import { cardFor } from "./card";

const END = Date.parse("2027-01-05T14:30:00Z");
const auction = (raised: bigint, minimum: bigint | undefined) =>
  testAuctionDetails({
    score: 71,
    launchesAt: new Date(END).toISOString(),
    raised,
    minimum,
  });

describe("cardFor", () => {
  it("has a launched token's picture, name, ticker and score", () => {
    const card = cardFor(
      testDetails({ name: "Fernling", ticker: "FERN", score: 84, picture: "/mock-tokens/a.jpg" }),
    );
    expect(card).toMatchObject({
      name: "Fernling",
      ticker: "$FERN",
      picture: "/mock-tokens/a.jpg",
      letter: "F",
      warning: undefined,
      facts: [{ label: "Score", value: "84", level: "strong", unit: "of 100" }],
    });
  });

  it("says when an open auction ends", () => {
    expect(cardFor(auction(1n, 5n), END - 1).facts).toEqual([
      expect.objectContaining({ label: "Score so far", value: "71" }),
      { label: "Auction ends", value: "Jan 5, 14:30 UTC" },
    ]);
  });

  it("says an auction that reached its minimum is launching once it ended", () => {
    for (const token of [auction(5n, 5n), auction(1n, undefined)]) {
      expect(cardFor(token, END).facts[1]).toEqual({ label: "Auction ended", value: "Launching" });
    }
  });

  it("says a token that missed its minimum didn't launch, and gives it no score", () => {
    const facts = [{ label: "Missed its minimum raise", value: "Didn't launch", bad: true }];
    expect(cardFor(testMissedDetails()).facts).toEqual(facts);
    // From the second its auction ends, before its state says so.
    expect(cardFor(auction(4n, 5n), END).facts).toEqual(facts);
  });

  it("warns of a name that belongs to a well-known token", () => {
    const known = { label: "Circle's USDC", shares: "name" } as never;
    expect(cardFor(testDetails({ known })).warning).toBe("This isn't Circle's USDC");
  });

  it("has an address for a name that can't be drawn, and no ticker", () => {
    const address = `0x${"ab".repeat(20)}`;
    const card = cardFor(testDetails({ address, name: "\u200b", ticker: "\u202e " }));
    expect(card).toMatchObject({ name: "0xabab…abab", ticker: "", letter: "0" });
  });
});
