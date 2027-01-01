import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW, spoken } from "~/components/discover/test-token";
import type { Profile } from "~/lib/profile";

import { ProfileNotFound, ProfilePage } from "./profile-page";
import { testFounded, testProfile } from "./test-profile";

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

const page = (change: Partial<Profile> = {}) =>
  render(() => <ProfilePage profile={testProfile(change)} />);
const total = (label: RegExp) => {
  const term = screen.getAllByRole("term").find((candidate) => label.test(spoken(candidate)));
  return spoken(term?.nextElementSibling ?? document.createElement("i"));
};
/** What a token's card says. */
const card = (name: string) => {
  const item = screen
    .getAllByRole("listitem")
    .find((candidate) => within(candidate).queryByRole("heading", { name }));
  if (!item) throw new Error(`No card for ${name}`);
  return spoken(item);
};

describe("<ProfilePage />", () => {
  test("a wallet's name, and its whole address to copy", () => {
    page();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("mossy.eth");
    const { address } = testProfile();
    expect(screen.getByRole("button", { name: /^Copy address/ })).toHaveTextContent(address);
  });

  test("without a name, the short address stands in its place", () => {
    page({ name: undefined });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("0x1111…1111");
  });

  test("the totals count what launched, runs and didn't launch", () => {
    page();
    expect(total(/^Launched/)).toBe("2");
    expect(total(/^In auction/)).toBe("1");
    expect(total(/^Didn't launch/)).toBe("1");
    expect(total(/^First launch/)).toBe("45 days ago");
  });

  test("no launch yet, only an auction that runs", () => {
    page({ founded: [testFounded.auction] });
    expect(total(/^Launched/)).toBe("0");
    expect(total(/^First launch/)).toBe("None yet");
  });

  test("a card for every token, in the order they come, that leads to it", () => {
    page();
    const names = Object.values(testFounded).map(({ token }) => token.name);
    const links = screen
      .getAllByRole("link")
      .filter((link) => names.includes(link.textContent ?? ""));
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      Object.values(testFounded).map(({ token }) => `/token/${token.chain}/${token.address}`),
    );
  });

  test("how each launched, its figures, the share's lock and who else founded it", () => {
    page();
    const fernling = card("Fernling");
    expect(fernling).toContain("$FERN");
    expect(fernling).toContain("Score 84 of 100, Strong");
    expect(fernling).toContain("Market cap 231K MON");
    expect(fernling).toContain("30m auction");
    expect(fernling).toContain("4.0% share, locked until Mar 8");
    expect(fernling).toContain("with 0x2222…2222");
    expect(fernling).toContain("Launched 6 days ago");
    const juniper = card("Juniper");
    expect(juniper).toContain("Instant");
    expect(juniper).toContain("2.0% share, not locked");
    expect(juniper).not.toContain("with");
  });

  test("a launch that gave the wallet no tokens names no share and no lock", () => {
    const { juniper } = testFounded;
    page({ founded: [{ ...juniper, share: 0 }] });
    expect(card("Juniper")).toContain("No tokens");
    expect(card("Juniper")).not.toMatch(/share|locked/);
  });

  test("an auction that runs: its score so far, and a lock that starts at launch", () => {
    page();
    const tidepool = card("Tidepool");
    expect(tidepool).toContain("In auction");
    expect(tidepool).toContain("Score 71 of 100, Fair");
    expect(tidepool).toContain("3.0% share, locks for 30 days at launch");
    expect(tidepool).toContain("Auction started 20 minutes ago");
  });

  test("one that missed its minimum says only that, and when", () => {
    page();
    const rockrose = card("Rockrose");
    expect(rockrose).toMatch(/Didn't launch\s*Auction ended\s*\d+ \w+ ago/);
    expect(rockrose).not.toMatch(/Score|share|Market cap/);
  });

  test("a wallet that launched nothing says so, without totals", () => {
    page({ founded: [] });
    expect(screen.getByText("No launches yet")).toBeInTheDocument();
    expect(screen.getByText("This wallet hasn't launched a token on Phosmo.")).toBeInTheDocument();
    expect(screen.queryAllByRole("term")).toHaveLength(0);
    expect(screen.queryByRole("table")).toBeNull();
    // What it holds and does elsewhere can still be looked up.
    expect(screen.getByRole("button", { name: "View on" })).toBeInTheDocument();
  });

  test("other sites that show the wallet, each in a new tab", () => {
    page();
    fireEvent.click(screen.getByRole("button", { name: "View on" }));
    flush();
    const { address } = testProfile();
    const items = screen.getAllByRole("menuitem");
    expect(items.map((item) => item.getAttribute("href"))).toEqual([
      `https://monadscan.com/address/${address}`,
      `https://app.uniswap.org/portfolio/${address}`,
    ]);
    for (const item of items) {
      expect(item).toHaveAttribute("target", "_blank");
      expect(item).toHaveAttribute("rel", "noreferrer");
      expect(item).toHaveAccessibleName(/\(opens in a new tab\)$/);
    }
  });
});

test("a link without an address says what one looks like", () => {
  render(() => <ProfileNotFound />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Not a wallet address");
  expect(screen.getByRole("link", { name: "Go to Discover" })).toHaveAttribute("href", "/");
});
