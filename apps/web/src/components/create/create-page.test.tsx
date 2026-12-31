// The page where a token is launched: filling it in, what stands in the way,
// the draft that waits in the browser, and the co-founders' signatures. How
// it sits on a phone is in create-page.phone.browser.test.tsx.

import { cleanup, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { spoken } from "~/components/discover/test-token";
import { Toaster } from "~/components/ui/toast";
import { loadDraft, saveDraft } from "~/lib/draft-store";
import { launchService } from "~/lib/launch-service";

import {
  action,
  launchFunds,
  sameNames,
  IRIS,
  ISSUER,
  JUNE,
  openCreate,
  press,
  row,
  setUpCreate,
  summary,
  teamDraft,
  testDraft,
  type,
  withWallet,
} from "./test-launch";

setUpCreate();
beforeEach(() => {
  // jsdom has none.
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  vi.mocked(window.scrollTo).mockRestore();
  history.replaceState(null, "", "/");
  vi.useRealTimers();
});

const name = () => screen.getByRole("textbox", { name: "Name" });
const ticker = () => screen.getByRole("textbox", { name: "Ticker" });
const amount = () => screen.getByRole("textbox", { name: /^Your tokens, in/ });
/** Where the signatures stand, beside the page's title. */
/** Beside the title: where the signatures stand. */
const status = () => within(screen.getByRole("main")).getAllByRole("status")[0];
/** The usual lengths beside the lock's field. */
const lockPicks = () => screen.getByRole("radiogroup", { name: "Locked for, usual lengths" });
const score = () => Number(screen.getByRole("meter", { name: "Score at launch" }).ariaValueNow);
/** What is wrong with a field. ui-sdk ties the text to it a moment after it shows. */
const says = (field: HTMLElement, text: string) =>
  waitFor(() => expect(field).toHaveAccessibleDescription(text));
/** Adds a wallet through the button that opens the field. */
const addWallet = (button: string, address: string) => {
  press(button);
  type(screen.getByRole("textbox", { name: "Wallet address" }), address);
  press("Add");
};

describe("a new launch", () => {
  it("needs a name and a ticker, and leads to the first one that is missing", async () => {
    await withWallet();
    await openCreate();
    expect(screen.queryByText("Give the token a name")).toBeNull();

    press(action());
    expect(name()).toHaveFocus();
    await says(name(), "Give the token a name");
    expect(screen.queryByRole("dialog")).toBeNull();

    type(name(), "Pocket Comet");
    press(action());
    expect(ticker()).toHaveFocus();
    await says(ticker(), "Give the token a ticker");
  });

  it("says what is wrong with a field once someone has left it", async () => {
    await openCreate();
    type(ticker(), "МОН");
    expect(ticker()).not.toBeInvalid();
    ticker().focus();
    ticker().blur();
    flush();
    await says(ticker(), "2 to 10 letters and numbers");
  });

  it("costs the launch fee alone until someone buys", async () => {
    await openCreate();
    expect(row("You pay")).toContain("115 MON");
    expect(row("You pay")).toContain("≈ $1 launch fee");
    expect(screen.queryByText("Locked for")).toBeNull();
  });

  it("shows price, lock and score for the share that is typed", async () => {
    await openCreate();
    const before = score();
    type(amount(), "5");
    expect(row("Your tokens")).toContain("24,");
    expect(row("Your tokens")).toContain("for 5%");
    expect(screen.getByRole("radio", { name: "5%" })).toBeChecked();
    expect(screen.getByText("Locked for")).toBeInTheDocument();
    expect(score()).toBeGreaterThan(before);
  });

  it("takes any lock that is typed, and lights up a usual one", async () => {
    await openCreate(testDraft());
    type(amount(), "2");
    const days = screen.getByRole("textbox", { name: "Locked for, in days" });
    const release = screen.getByRole("textbox", { name: "Then released over, in days" });
    expect([days, release].map((field) => (field as HTMLInputElement).value)).toEqual(["90", "60"]);
    type(days, "120");
    expect(within(lockPicks()).queryByRole("radio", { checked: true })).toBeNull();
    type(days, "30");
    expect(within(lockPicks()).getByRole("radio", { name: "30" })).toBeChecked();

    // Nothing is wrong while someone is still typing.
    type(days, "200");
    expect(days).not.toBeInvalid();
    days.focus();
    days.blur();
    flush();
    await says(days, "180 days at most");

    // Allowed, but the founder hears what it means.
    type(days, "3");
    expect(days).not.toBeInvalid();
    expect(screen.getByText(/under 7 days the token doesn't count as locked/)).toBeInTheDocument();
    type(days, "7");
    expect(screen.queryByText(/doesn't count as locked/)).toBeNull();

    press(within(lockPicks()).getByRole("radio", { name: "None" }));
    expect(days).toHaveValue("");
    expect(release).toBeDisabled();
    expect(screen.getByText(/^Founders can sell from the first block/)).toBeInTheDocument();
  });

  it("takes the amount in the pair token too, and finds back to the percent", async () => {
    await openCreate();
    type(amount(), "5");
    press(screen.getByRole("radio", { name: "MON", checked: false }));
    expect(amount()).toHaveAccessibleName("Your tokens, in MON");
    expect(row("Your tokens")).toContain("for 5%");
    press(screen.getByRole("radio", { name: "Percent" }));
    expect(amount()).toHaveValue("5");
  });

  it("has buttons in the unit that is chosen", async () => {
    await openCreate();
    const buttons = () =>
      within(screen.getByRole("radiogroup", { name: /^Your tokens, usual/ }))
        .getAllByRole("radio")
        .map((radio) => (radio as HTMLElement).closest("label")?.textContent ?? spoken(radio));
    expect(buttons()).toEqual(["None", "1%", "2%", "5%", "10%"]);
    press(screen.getByRole("radio", { name: "MON", checked: false }));
    expect(buttons()).toEqual(["None", "5K", "10K", "25K", "50K"]);
    press(screen.getByRole("radio", { name: "25K" }));
    expect(amount()).toHaveValue("25000");
    expect(screen.getByRole("radio", { name: "25K" })).toBeChecked();
    expect(screen.getByText(/5\.12% of the supply/)).toBeInTheDocument();
  });

  it("has no price over the limit, and says so at once", async () => {
    await withWallet();
    await openCreate(testDraft());
    type(amount(), "21");
    await says(amount(), "20% of the supply at most");
    expect(row("Your tokens")).toBe("Over the limit");
    expect(screen.queryByText(/^You have/)).toBeNull();
    press(action());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("goes on working when someone types the whole supply, or more", async () => {
    await openCreate(testDraft());
    const card = () => summary().querySelector("[inert]")!;
    type(amount(), "20");
    const most = spoken(card());
    for (const share of ["100", "150"]) {
      type(amount(), share);
      await says(amount(), "20% of the supply at most");
      expect(row("Your tokens")).toBe("Over the limit");
      expect(screen.queryByText(/without the sniper fee/)).toBeNull();
      // No launch gets there, so the card stops at the most one can.
      expect(spoken(card())).toBe(most);
    }
    press(screen.getByRole("radio", { name: "MON", checked: false }));
    expect(row("Your tokens")).toBe("Over the limit");
    press(screen.getByRole("radio", { name: "Percent" }));
    expect(amount()).toHaveValue("150");
    type(amount(), "5");
    expect(row("Your tokens")).toContain("for 5%");
  });

  it("opens a draft that was left at the whole supply", async () => {
    await openCreate(
      teamDraft({
        founders: teamDraft().founders.map((founder, i) => ({
          ...founder,
          amount: ["99.5", "0.5"][i],
        })),
      }),
    );
    expect(screen.getByText("Together 100%, 80% over the limit")).toBeInTheDocument();
    type(screen.getByRole("textbox", { name: "Your share" }), "3");
    expect(row("Founders' tokens")).toContain("for 3.5%");
  });

  it("does what the score's tip says", async () => {
    await openCreate(testDraft());
    type(amount(), "5");
    press(within(lockPicks()).getByRole("radio", { name: "30" }));
    const before = score();
    const tip = within(summary()).getByRole("button", { name: /^Lock for \d+ days/ });
    const gain = Number(/\+(\d+) points/.exec(tip.textContent ?? "")?.[1]);
    press(tip);
    expect(score()).toBe(before + gain);
  });

  it("says behind the score's level what it means and how far the next one is", async () => {
    await openCreate(testDraft());
    const panel = async (level: string) => {
      press(`${level}: what the score means`);
      return screen.findByRole("dialog", { name: "What the score means" });
    };
    const here = (dialog: HTMLElement) =>
      within(dialog)
        .getAllByRole("listitem")
        .filter((item) => item.ariaCurrent === "true")
        .map((item) => item.textContent);

    let dialog = await panel("Fair");
    expect(here(dialog)).toEqual(["Fair50–74"]);
    expect(dialog).toHaveTextContent(`${75 - score()} more points make it Strong.`);
    expect(within(dialog).getByRole("link", { name: /^How the score works/ })).toHaveAttribute(
      "target",
      "_blank",
    );
    press("Fair: what the score means");

    // More points alone don't help while the tokens aren't locked.
    type(amount(), "5");
    press(within(lockPicks()).getByRole("radio", { name: "None" }));
    dialog = await panel("Weak");
    expect(here(dialog)).toEqual(["Weak0–49"]);
    expect(dialog).toHaveTextContent(
      "It stays Weak until all founders' tokens are locked for at least 7 days.",
    );
  });

  it("rates every part of the fee the pool gets, but gives up nobody's earnings in passing", async () => {
    const [you] = testDraft().founders;
    const lock = { days: 180, release: 0 };
    await openCreate(testDraft({ founders: [{ ...you, amount: "2", lock }] }));
    const tip = within(summary()).getByText("Give the pool all you'd earn").parentElement;
    expect(tip).toHaveTextContent("+3 points");
    expect(within(summary()).queryByRole("button", { name: /^Give the pool/ })).toBeNull();
    press(screen.getByRole("switch", { name: "Earn from trades" }));
    expect(score()).toBe(100);
    expect(within(summary()).queryByText("Give the pool all you'd earn")).toBeNull();
  });

  it("launches at once, and says what an auction will be", async () => {
    await openCreate();
    const types = screen.getByRole("radiogroup", { name: "Launch type" });
    expect(within(types).getByRole("radio", { name: "Instant" })).toBeChecked();
    expect(within(types).getByRole("radio", { name: "Auction" })).toBeDisabled();
    press("How they differ");
    const dialog = await screen.findByRole("dialog", { name: "Launch types" });
    const names = within(dialog).getAllByRole("heading", { level: 3 });
    expect(names.map((name) => name.textContent)).toEqual(["Instant launch", "Auction launch"]);
    expect(within(dialog).getAllByText("Coming later")).toHaveLength(1);
    // The draft stays open beside it.
    const more = within(dialog).getByRole("link", { name: /^How it works.*opens in a new tab/ });
    expect(more).toHaveAttribute("href", "/how-it-works");
    expect(more).toHaveAttribute("target", "_blank");
  });

  it("picks no launch type for the founder once there are two, and asks for one", async () => {
    history.replaceState(null, "", "/create?types=both");
    await withWallet();
    await openCreate(testDraft());
    const types = screen.getByRole("radiogroup", { name: "Launch type" });
    expect(within(types).queryByRole("radio", { checked: true })).toBeNull();
    expect(screen.getByText("Pick how trading starts.")).toBeInTheDocument();

    press(action());
    expect(within(types).getByRole("radio", { name: "Instant" })).toHaveFocus();
    await says(types, "Pick how your token launches.");
    expect(screen.queryByRole("dialog")).toBeNull();

    press(within(types).getByRole("radio", { name: "Auction" }));
    expect(loadDraft()?.draft.type).toBe("auction");
    press(within(types).getByRole("radio", { name: "Instant" }));
    expect(types).not.toBeInvalid();
    press(action());
    expect(await screen.findByRole("dialog", { name: /^Launch Pocket Comet/ })).toBeInTheDocument();
  });

  it("says how many tokens have the name already, and blocks nothing", async () => {
    sameNames.mockResolvedValue(2);
    await openCreate();
    type(name(), "Fernling");
    expect(await screen.findByText(/2 other tokens are called/)).toHaveTextContent("Fernling");
    expect(screen.getByRole("link", { name: /^See them/ })).toHaveAttribute(
      "href",
      "/tokens?q=Fernling",
    );
    expect(name()).not.toBeInvalid();
  });

  it("says what a well-known name comes to, instead of who else has it", async () => {
    sameNames.mockResolvedValue(2);
    await openCreate();
    type(name(), "Orange Cat");
    type(ticker(), "btc");
    const title = await screen.findByText("Bitcoin has this ticker");
    expect(title.closest("[role=status]")).toHaveTextContent(
      "Your token will say that it isn't Bitcoin, and Discover leaves it out. A search still finds it.",
    );
    expect(screen.queryByText(/other tokens are called/)).toBeNull();
    expect(ticker()).not.toBeInvalid();

    // A word that is also a well-known ticker is anyone's.
    type(ticker(), "cake");
    expect(await screen.findByText(/2 other tokens are called/)).toHaveTextContent("Orange Cat");
    expect(screen.queryByText(/has this ticker/)).toBeNull();
  });
});

describe("the picture", () => {
  it("says what will do before anyone tries", async () => {
    await openCreate();
    expect(screen.getByRole("button", { name: /^Add picture/ })).toHaveAccessibleDescription(
      "Min. 256\u00a0×\u00a0256, max. 5\u00a0MB",
    );
  });
});

describe("the trading fee", () => {
  it("shares it out, and gives all of it to the pool when nobody earns", async () => {
    await openCreate(testDraft());
    expect(screen.getByText("You get 0.2% of every trade, paid in MON")).toBeInTheDocument();
    press(screen.getByRole("switch", { name: "Earn from trades" }));
    expect(screen.getByText(/^Off: your part goes into/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change split" })).toBeNull();
  });

  it("gives the pool what is typed, or a usual part", async () => {
    await openCreate(testDraft());
    press("Change split");
    const pool = screen.getByRole("textbox", {
      name: "Goes back into the pool, in percent of a trade",
    });
    const picks = screen.getByRole("radiogroup", { name: "Goes back into the pool, usual parts" });
    expect(pool).toHaveValue("0.2");
    type(pool, "0.25");
    expect(within(picks).queryByRole("radio", { checked: true })).toBeNull();
    expect(screen.getByText("You get 0.15% of every trade, paid in MON")).toBeInTheDocument();
    press(within(picks).getByRole("radio", { name: "0.3%" }));
    expect(pool).toHaveValue("0.3");
    expect(screen.getByText("You get 0.1% of every trade, paid in MON")).toBeInTheDocument();
  });

  it("keeps the split open until Done is pressed with one that adds up", async () => {
    await openCreate(testDraft());
    press("Change split");
    addWallet("Add a wallet", JUNE);
    const yours = screen.getByRole("textbox", { name: "Your part, in percent of a trade" });
    type(yours, "0.5");
    expect(screen.getByText("There is 0.4% to share out")).toBeInTheDocument();
    press("Done");
    // It leads back to the field instead, which stays once the split adds up.
    expect(screen.getAllByRole("textbox", { name: /in percent of a trade$/ })).toContain(
      document.activeElement,
    );
    type(yours, "0.1");
    expect(screen.queryByText("There is 0.4% to share out")).toBeNull();
    expect(yours).toBeInTheDocument();
    press("Done");
    expect(yours).not.toBeInTheDocument();
  });
});

describe("the wallet", () => {
  it("is asked for first, and the button is Launch from then on", async () => {
    await openCreate(testDraft());
    expect(action()).toHaveTextContent("Connect wallet");
    press(action());
    expect(await screen.findByRole("dialog", { name: "Connect a wallet" })).toBeInTheDocument();
    await withWallet();
    flush();
    expect(action()).toHaveTextContent("Launch");
  });

  it("has to be on the network tokens launch on", async () => {
    const wallet = await withWallet({ chainId: 1 });
    await openCreate(testDraft());
    expect(action()).toHaveTextContent("Switch to Monad");
    expect(summary()).toHaveTextContent("Your wallet is on Ethereum. Phosmo launches on Monad.");
    press(action());
    await waitFor(() => expect(action()).toHaveTextContent("Launch"));
    expect(wallet.requests).toContain("wallet_switchEthereumChain");
  });

  it("needs enough for the share, and the page says what would fit", async () => {
    launchFunds.mockResolvedValue({ MON: 10_000n * 10n ** 18n, USDC: 0n });
    await withWallet();
    await openCreate(testDraft());
    type(amount(), "5");
    await waitFor(() => expect(action()).toHaveTextContent("Not enough MON"));
    expect(action()).toHaveAttribute("aria-disabled", "true");
    const fits = Number(/Up to ([\d.]+)% would fit/.exec(document.body.textContent ?? "")?.[1]);
    expect(fits).toBeGreaterThan(1);
    type(amount(), String(fits));
    expect(action()).toHaveTextContent("Launch");
  });
});

describe("the last look", () => {
  it("says everything that is final, and that nothing is sent yet", async () => {
    await withWallet();
    await openCreate(testDraft());
    type(amount(), "5");
    press(action());
    const dialog = await screen.findByRole("dialog", { name: "Launch Pocket Comet?" });
    expect(row("Your share", dialog)).toBe("5% of the supply");
    expect(row("Lock", dialog)).toBe("90 days, then 60 of release");
    expect(row("Trading fee", dialog)).toBe("0.5% of every tradePool 0.2%, You 0.2%, Phosmo 0.1%");
    expect(dialog).toHaveTextContent("Launching isn't live yet: nothing is sent or paid.");

    const launch = vi.spyOn(launchService, "launch");
    press(within(dialog).getByRole("button", { name: "Launch" }));
    expect(launch).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.getByText("Confirm in your wallet")).toBeInTheDocument());
    // Nothing went out, so the draft is still there.
    expect(loadDraft()?.draft.name).toBe("Pocket Comet");
  });

  it("shows the token once it is live, and drops the draft", async () => {
    vi.spyOn(launchService, "launch").mockResolvedValueOnce({
      result: "live",
      address: JUNE,
      tx: "0x1",
      block: 1_234,
    });
    await withWallet();
    await openCreate(testDraft());
    press(action());
    press(within(await screen.findByRole("dialog")).getByRole("button", { name: "Launch" }));
    const title = await screen.findByRole("heading", { name: "Pocket Comet is live" });
    expect(title).toHaveFocus();
    expect(screen.getByText("Trading started in block 1,234")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open its page" })).toHaveAttribute(
      "href",
      expect.stringContaining(JUNE),
    );
    expect(loadDraft()).toBeUndefined();
  });

  it("stays open with the reason when the launch failed", async () => {
    vi.spyOn(launchService, "launch").mockResolvedValueOnce({ result: "failed", tx: "0x1" });
    await withWallet();
    await openCreate(testDraft());
    press(action());
    press(within(await screen.findByRole("dialog")).getByRole("button", { name: "Launch" }));
    expect(
      await screen.findByRole("dialog", { name: "Pocket Comet didn't launch" }),
    ).toHaveTextContent("Only the network fee is gone.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("the draft", () => {
  it("is there again after a few days, and can be deleted", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-04T10:00:00Z"), toFake: ["Date"] });
    const draft = testDraft();
    draft.founders[0].amount = "2";
    draft.split.parts = { you: "0.05" };
    saveDraft(draft);
    vi.setSystemTime(new Date("2027-01-06T10:00:00Z"));
    await openCreate();
    expect(screen.getByText("Your draft from 2 days ago")).toBeInTheDocument();
    expect(name()).toHaveValue("Pocket Comet");
    expect(amount()).toHaveValue("2");
    expect(screen.getByText(/^You get 0.05% of every trade/)).toBeInTheDocument();

    type(name(), "Pocket Moon");
    expect(screen.getByText("Saved in this browser")).toBeInTheDocument();
    expect(loadDraft()?.draft.name).toBe("Pocket Moon");

    press("Start over");
    const dialog = await screen.findByRole("alertdialog", { name: "Start over?" });
    expect(within(dialog).getByRole("button", { name: "Keep it" })).toHaveFocus();
    press("Delete draft");
    expect(name()).toHaveValue("");
    expect(amount()).toHaveValue("");
    expect(screen.getByText(/^You get 0.2% of every trade/)).toBeInTheDocument();
    expect(loadDraft()).toBeUndefined();
    expect(screen.queryByText("Give the token a name")).toBeNull();
    // Its button went with the draft.
    const title = screen.getByRole("heading", { name: "Launch a token" });
    await waitFor(() => expect(title).toHaveFocus());
  });
});

describe("a launch with co-founders", () => {
  it("adds one with no tokens yet, and goes to their share", async () => {
    await withWallet();
    await openCreate(testDraft());
    type(amount(), "3");
    addWallet("Add co-founder", IRIS);
    const theirs = screen.getByRole("textbox", { name: /^Share of 0x6813/ });
    expect(theirs).toHaveFocus();
    expect(theirs).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "Your share" })).toHaveValue("3%");
    expect(screen.getByText(/^Together 3%/)).toBeInTheDocument();
    expect(action()).toHaveTextContent("Ask for signatures");
  });

  it("refuses an address with a typo, and your own", async () => {
    await withWallet();
    await openCreate(testDraft());
    press("Add co-founder");
    const field = screen.getByRole("textbox", { name: "Wallet address" });
    type(field, IRIS.replace("0x6813Eb", "0x6813EB"));
    press("Add");
    await says(field, "This address has a typo. Copy it again");
    type(field, ISSUER);
    press("Add");
    await says(field, "This is your own wallet");
  });

  it("counts everyone's share together", async () => {
    await openCreate(teamDraft());
    for (let i = 0; i < 3; i++) press("More, Your share");
    expect(screen.getByText(/^Together 6.5%/)).toBeInTheDocument();
    type(screen.getByRole("textbox", { name: "Your share" }), "19");
    expect(screen.getByText("Together 21%, 1% over the limit")).toBeInTheDocument();
  });

  it("draws a lock for each founder once they aren't the same", async () => {
    await openCreate(teamDraft());
    expect(screen.getByText("Still locked, if you launch today")).toBeInTheDocument();
    press(screen.getByRole("switch", { name: "Same lock for every founder" }));
    expect(screen.queryByText("Still locked, if you launch today")).toBeNull();
    type(screen.getByRole("textbox", { name: /^Lock 0x6813.* for, in days$/ }), "0");
    expect(screen.getByText(/^You: locked until/)).toBeInTheDocument();
    expect(screen.getByText(/^0x6813.*: no lock$/)).toBeInTheDocument();
    // Without any lock there is nothing to draw.
    type(screen.getByRole("textbox", { name: "Lock your tokens for, in days" }), "0");
    expect(screen.queryByText(/^You: /)).toBeNull();
  });

  it("gives a removed co-founder back, until the draft goes", async () => {
    render(() => <Toaster />);
    await openCreate(teamDraft());
    const remove = () => press(/^Remove 0x/);
    remove();
    expect(screen.queryByRole("textbox", { name: "Your share" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add co-founder" })).toHaveFocus();
    press(await screen.findByRole("button", { name: "Undo" }));
    expect(screen.getByRole("textbox", { name: /^Share of 0x/ })).toHaveValue("2%");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Undo" })).toBeNull());

    remove();
    await screen.findByRole("button", { name: "Undo" });
    press("Start over");
    press(await screen.findByRole("button", { name: "Delete draft" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Undo" })).toBeNull());
  });

  it("asks for signatures, waits for them, and launches with all of them", async () => {
    const wallet = await withWallet();
    await openCreate(teamDraft());
    press(action());
    const dialog = await screen.findByRole("dialog", { name: "Ask your co-founder to sign?" });
    press(within(dialog).getByRole("button", { name: "Get the link" }));

    const title = await screen.findByRole("heading", { level: 1, name: "Launch Pocket Comet" });
    expect(title).toBeInTheDocument();
    expect(status()).toHaveTextContent("Waiting for your co-founder");
    expect(action()).toHaveTextContent("Copy link");
    const link = screen.getByRole("textbox", { name: "Invite link" });
    const id = /\/create\/(\w+)$/.exec((link as HTMLInputElement).value)?.[1] ?? "";

    const invite = await launchService.readInvite(id);
    expect(await launchService.signInvite(invite!, IRIS)).toBe(true);
    await waitFor(() => expect(status()).toHaveTextContent("Everyone has signed"));
    expect(action()).toHaveTextContent("Launch");

    // Only whoever the signatures name can launch with them.
    wallet.switchAccount(JUNE);
    await waitFor(() => expect(summary()).toHaveTextContent("Another account is connected"));
    expect(action()).toBeNull();
  });

  it("changes the text and links under the signatures, which all stay", async () => {
    await withWallet();
    await openCreate(teamDraft());
    press(action());
    press(await screen.findByRole("button", { name: "Get the link" }));
    await waitFor(() => expect(status()).toHaveTextContent("Waiting for your co-founder"));
    const { invite: id } = loadDraft()!;
    await launchService.signInvite((await launchService.readInvite(id!))!, IRIS);

    press("Edit picture, text and links");
    const dialog = await screen.findByRole("dialog", { name: "Picture, text and links" });
    type(within(dialog).getByRole("textbox", { name: /^About/ }), "A comet for your pocket.");
    type(within(dialog).getByRole("textbox", { name: /^Website/ }), "comet.example");
    press(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    const invite = await launchService.readInvite(id!);
    expect(invite).toMatchObject({ about: "A comet for your pocket.", signed: [IRIS] });
    expect(invite?.links.website).toContain("comet.example");
    expect(loadDraft()?.draft).toMatchObject({
      about: "A comet for your pocket.",
      links: { x: "", telegram: "", website: "comet.example" },
    });
  });

  it("asks before a change costs a signature, and has the terms back in the form", async () => {
    await withWallet();
    await openCreate(teamDraft());
    press(action());
    press(await screen.findByRole("button", { name: "Get the link" }));
    await waitFor(() => expect(status()).toHaveTextContent("Waiting for your co-founder"));
    const { invite: id } = loadDraft()!;
    const invite = await launchService.readInvite(id!);
    await launchService.signInvite(invite!, IRIS);
    await waitFor(() => expect(status()).toHaveTextContent("Everyone has signed"));

    press("Change terms");
    const dialog = await screen.findByRole("alertdialog", {
      name: "Change the signed terms?",
    });
    expect(within(dialog).getByRole("button", { name: "Keep them" })).toHaveFocus();
    // Not saved: the question stays, to try again.
    const save = vi.spyOn(launchService, "saveInvite").mockRejectedValueOnce(new Error("Full"));
    const change = within(dialog).getByRole("button", { name: "Change terms" });
    press(change);
    await waitFor(() => expect(change).not.toHaveAttribute("aria-busy", "true"));
    expect(save).toHaveBeenCalledOnce();
    expect(dialog).toBeInTheDocument();
    expect(status()).toHaveTextContent("Everyone has signed");

    press(change);
    const title = await screen.findByRole("heading", { name: "Launch a token" });
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(name()).toHaveValue("Pocket Comet");
    expect(await launchService.readInvite(id!)).toMatchObject({ editing: true, signed: [] });
  });

  it("has the terms back at once while nobody has signed", async () => {
    await withWallet();
    await openCreate(teamDraft());
    press(action());
    press(await screen.findByRole("button", { name: "Get the link" }));
    await waitFor(() => expect(status()).toHaveTextContent("Waiting for your co-founder"));
    press("Change terms");
    const title = await screen.findByRole("heading", { name: "Launch a token" });
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("gives the same link another week once the time ran out", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-04T10:00:00Z"), toFake: ["Date"] });
    await withWallet();
    await openCreate(teamDraft());
    press(action());
    press(await screen.findByRole("button", { name: "Get the link" }));
    await waitFor(() => expect(status()).toHaveTextContent("Waiting for your co-founder"));
    const { invite: id } = loadDraft()!;

    cleanup();
    vi.setSystemTime(new Date("2027-01-12T10:00:00Z"));
    await openCreate();
    await waitFor(() => expect(status()).toHaveTextContent("The signatures expired"));
    expect(action()).toHaveTextContent("Copy new link");
    press(action());
    await waitFor(() => expect(status()).toHaveTextContent("Waiting for your co-founder"));
    expect(loadDraft()?.invite).toBe(id);
  });
});
