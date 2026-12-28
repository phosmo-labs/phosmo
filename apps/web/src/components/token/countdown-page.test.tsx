import { fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW, spoken } from "~/components/discover/test-token";
import { formatTime } from "~/lib/format";
import type { CountdownDetails } from "~/lib/token";
import * as tokens from "~/lib/tokens";
import * as wallet from "~/lib/wallet";

import { CountdownPage } from "./countdown-page";
import { testCountdownDetails, whole } from "./test-details";

const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval"] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const page = (change: Partial<CountdownDetails> = {}) => {
  const view = render(() => <CountdownPage token={testCountdownDetails(change)} />);
  flush();
  return view;
};
const section = (name: string) => screen.getByRole("region", { name });
/** A time of day, `minutes` from NOW, as the reader's own clock says it. */
const time = (minutes: number) => formatTime(NOW.getTime() + minutes * MINUTE + 41_000);

describe("<CountdownPage />", () => {
  test("the header says it is a countdown, since when, and that the score isn't final", () => {
    page();
    const header = screen.getByRole("banner");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Tidepool");
    const facts = spoken(header);
    // Between the score and the age, where a launched token says "30m countdown", with the same tip.
    expect(facts).toMatch(/74.*so farCountdown.*Started 17 minutes ago/);
    expect(facts).not.toContain("Launched");
    expect(within(header).getByRole("button", { name: "Countdown" })).toHaveAccessibleDescription(
      "30 minutes of bids, then trading",
    );
  });

  test("its figures: what it raised of all bids, by how many, and the price they set", () => {
    page();
    const figures = [...screen.getByRole("banner").querySelectorAll("dl > div")].map(spoken);
    expect(figures).toEqual([
      "Raised so far2,080 MONOf 4,820 MON in bids",
      "Bidders386 new in the last 5 min",
      expect.stringMatching(/^Price now0\.000013 MONStarted at 0\.000004/),
      "Market cap13K MONAt the price now",
    ]);
  });

  test("the countdown: its clock, the three steps and the minimum raise", () => {
    page();
    const countdown = section("Countdown");
    expect(countdown).toHaveTextContent(`A 30-minute auction, live since ${time(-18)}`);
    expect(countdown).toHaveTextContent("12:41");
    expect(countdown).toHaveTextContent(
      "The price started at 0.000004 MON and is 0.000013 MON now.",
    );
    const steps = within(countdown).getAllByRole("listitem");
    expect(steps.map((step) => step.getAttribute("aria-current"))).toEqual(["step", null, null]);
    expect(steps[1]).toHaveTextContent(`Launch at ${time(12)}`);
    const raise = within(countdown).getByRole("progressbar", { name: "Minimum raise" });
    expect(Number(raise.getAttribute("aria-valuenow"))).toBeCloseTo(69.3);
    expect(countdown).toHaveTextContent("2,080 MON of 3,000 MON");
    expect(countdown).toHaveTextContent(
      "If the minimum isn't reached, every bid can be claimed back in full.",
    );
  });

  test("a minimum already reached, or none, promises no refund", () => {
    const { unmount } = page({ raised: whole(3_100) });
    expect(screen.getByRole("progressbar", { name: "Minimum raise" })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
    expect(section("Countdown")).toHaveTextContent(
      "The minimum is reached, so the token can launch. What a bid has spent isn't refunded.",
    );
    expect(section("Countdown")).not.toHaveTextContent("claimed back");
    unmount();
    page({ minimum: undefined });
    expect(section("Countdown")).toHaveTextContent("No minimum raise");
    expect(section("Countdown")).toHaveTextContent(
      "The token can launch whatever it raises. What a bid has spent isn't refunded.",
    );
    expect(section("Countdown")).not.toHaveTextContent("claimed back");
    expect(screen.queryByRole("progressbar", { name: "Minimum raise" })).not.toBeInTheDocument();
  });

  test("when the time is up it is launching, or turns into the refund page when it missed its minimum", () => {
    // The clock ticks on timeouts.
    vi.useFakeTimers({
      now: NOW,
      toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"],
    });
    const { unmount } = page({ raised: whole(3_000) });
    vi.advanceTimersByTime(13 * MINUTE);
    flush();
    const current = () =>
      within(section("Countdown"))
        .getAllByRole("listitem")
        .findIndex((step) => step.getAttribute("aria-current"));
    expect(current()).toBe(1);
    expect(section("Countdown")).toHaveTextContent(`A 30-minute auction, ended ${time(12)}`);
    expect(section("Countdown")).toHaveTextContent(
      "LaunchingBidding has ended, and the pool opens next.",
    );
    expect(section("Countdown")).toHaveTextContent("The auction's last price");
    unmount();

    vi.setSystemTime(NOW.getTime() + 13 * MINUTE);
    page();
    expect(screen.queryByRole("region", { name: "Countdown" })).not.toBeInTheDocument();
    expect(section("Refunds")).toHaveTextContent("Every bid can be claimed back in full.");
    expect(section("Refunds")).toHaveTextContent("The raise ended 920 MON short");
    expect(screen.getByRole("banner")).toHaveTextContent("Didn't launch");
  });

  test("the score so far marks what the bids still decide", () => {
    page();
    const rows = within(section("Score so far")).getAllByRole("listitem");
    const open = rows.filter((item) => item.textContent?.includes("Final at launch"));
    expect(open.map((item) => within(item).getByRole("heading").textContent)).toEqual([
      expect.stringContaining("Founder share"),
      expect.stringContaining("Countdown bonus"),
    ]);
    expect(open[0]).toHaveTextContent("The founders' bids have bought 3.5% of the supply so far");
    expect(open[1]).toHaveTextContent("So far: 38 bidders; the largest put in 9% of the total");
  });

  test("the founders: what they bid, and the lock that starts at launch", () => {
    page();
    const [issuer, second] = within(section("Founders")).getAllByRole("listitem").map(spoken);
    expect(issuer).toContain("Bid 300 MON, about 3.5% of supply so far");
    expect(issuer).toContain("Locked at launch: 30-day cliff, then 30 days of release");
    expect(second).toContain("No bid yet");
    expect(section("Founders")).toHaveTextContent("Together they can get 20% of the supply");
  });

  test("activity is bids: everyone's, or the founders', with no column for tokens", () => {
    page();
    const activity = section("Activity");
    expect(
      within(activity)
        .getAllByRole("columnheader")
        .map((head) => head.textContent),
    ).toEqual(["Wallet", "Action", "MON", "Time"]);
    expect(within(activity).getAllByRole("row")).toHaveLength(3);
    expect(within(activity).queryByRole("radio", { name: "Trades" })).not.toBeInTheDocument();
    fireEvent.click(within(activity).getByRole("radio", { name: "Founders" }));
    flush();
    expect(within(activity).getAllByRole("row")).toHaveLength(2);
    expect(activity).toHaveTextContent("300.00");
  });

  test("no bids yet says so", () => {
    page({ activity: [] });
    expect(section("Activity")).toHaveTextContent("No bids yet");
  });

  test("fees and contracts are as they will be from launch", () => {
    page();
    expect(section("Where the trading fee goes")).toHaveTextContent(
      "0.5% of every trade, from launch",
    );
    const contracts = [...section("Contracts").querySelectorAll("dl > div")].map(spoken);
    expect(contracts).toHaveLength(4);
    expect(contracts[0]).toContain("Auction");
    expect(contracts[1]).toContain("Token");
    expect(contracts[2]).toBe("Pool, Uniswap v4Created at launch");
    expect(contracts[3]).toContain("Pool lock");
  });

  test("the small screen's sections: no holders yet, Founders open", () => {
    page();
    expect(screen.getByRole("button", { name: /^Founders 2, locked at launch/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("button", { name: /^Activity/ })).toHaveTextContent("sol.eth bid");
    expect(screen.queryByRole("button", { name: /^Holders/ })).not.toBeInTheDocument();
  });

  test("its bar has the time left and the price, and opens the bid box in a sheet", async () => {
    const { container } = page();
    const bar = container.querySelector<HTMLElement>("[data-slot=trade-bar]")!;
    expect(bar).toHaveTextContent("12:41");
    expect(bar).toHaveTextContent("0.000013 MON now");
    fireEvent.click(within(bar).getByRole("button", { name: "Bid" }));
    const dialog = await screen.findByRole("dialog", { name: "Bid for TIDE" });
    expect(dialog).toHaveTextContent(`Launches at ${time(12)}, in 12:41`);
    expect(within(dialog).getByRole("textbox", { name: "Bid for TIDE" })).toBeInTheDocument();
  });

  test("with a bid, the bar and its sheet are about that", async () => {
    vi.spyOn(wallet, "isWalletConnected").mockReturnValue(true);
    vi.spyOn(tokens, "getWalletBalances").mockResolvedValue({ pair: whole(84), token: 0n });
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue({
      at: NOW.toISOString(),
      amount: whole(25),
      spent: whole(9),
      bought: whole(1_000_000),
      maxCap: whole(10_000),
    });
    page();
    fireEvent.click(await screen.findByRole("button", { name: "Your bid" }));
    const dialog = await screen.findByRole("dialog", { name: "Your bid" });
    await waitFor(() => expect(dialog).toHaveTextContent("Stopped buying. Launches at"));
    expect(dialog).toHaveTextContent("Left over16 MON");
  });
});
