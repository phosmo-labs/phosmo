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
/** A token's row in the table, cell by cell, after the token itself. */
const cells = (name: string) => {
  const row = within(screen.getByRole("table"))
    .getAllByRole("row")
    .find((candidate) => candidate.textContent?.includes(name));
  if (!row) throw new Error(`No row for ${name}`);
  return within(row)
    .getAllByRole("cell")
    .map((cell) => spoken(cell).trim());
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

  test("a row for every token, in the order they come, that leads to it", () => {
    page();
    const links = within(screen.getByRole("table")).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      Object.values(testFounded).map(({ token }) => `/token/${token.chain}/${token.address}`),
    );
  });

  test("how each launched, its figures, the share's lock and who else founded it", () => {
    page();
    expect(cells("Fernling")).toEqual([
      "30m auction",
      "Score 84 of 100, Strong",
      "231K MON",
      "4.0%Locked until Mar 8",
      "0x2222…2222",
      "Launched 6 days ago",
    ]);
    expect(cells("Juniper")).toEqual([
      "Instant",
      "Score 55 of 100, Fair",
      "26K MON",
      "2.0%Not locked",
      "Alone",
      "Launched 45 days ago",
    ]);
  });

  test("an auction that runs: its score so far, and a lock that starts at launch", () => {
    page();
    const [launch, score, , share, , age] = cells("Tidepool");
    expect(launch).toBe("In auction");
    expect(score).toBe("Score 71 of 100, Fair");
    expect(share).toBe("3.0%Locks for 30 days at launch");
    expect(age).toMatch(/^Auction started/);
  });

  test("one that missed its minimum has no score, market cap or share", () => {
    page();
    const [launch, ...rest] = cells("Rockrose");
    expect(launch).toBe("Didn't launch");
    expect(rest.slice(0, 3)).toEqual(["None", "None", "None"]);
    expect(rest.at(-1)).toMatch(/^Auction ended/);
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
