// The page a co-founder signs on: what they read, who can sign, and what
// happens when the terms or the time have moved on.

import { screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vite-plus/test";

import { spoken } from "~/components/discover/test-token";
import { planOf } from "~/lib/launch-plan";
import {
  createInvite,
  type Invite,
  launchService,
  renewInvite,
  reopenInvite,
} from "~/lib/launch-service";

import { CosignPage } from "./cosign-page";
import {
  IRIS,
  ISSUER,
  JUNE,
  press,
  renderPage,
  row,
  setUpCreate,
  teamDraft,
  terms,
  withWallet,
} from "./test-launch";

setUpCreate();

const DAY = 86_400_000;

/** Terms by the test wallet: 3% for them, 2% for Iris unless told otherwise. */
const planFor = (percent = "2") => {
  const draft = teamDraft();
  draft.founders[1].amount = percent;
  return planOf(draft, terms, ISSUER);
};
const inviteFor = (change: Partial<Invite> = {}, now?: number): Invite => ({
  ...createInvite({ plan: planFor(), about: "A comet for your pocket.", links: {} }, now),
  ...change,
});

/** Opens the link of an invite that is kept in this browser. */
async function openInvite(invite: Invite) {
  await launchService.saveInvite(invite);
  renderPage(() => <CosignPage id={invite.id} />);
  await screen.findByRole("heading", { level: 1, name: "Pocket Comet" });
  flush();
}

/** What the page says about the reader's signature. */
const box = () => screen.getByRole("complementary");
const signButton = (name = "Sign the terms") => within(box()).queryByRole("button", { name });
const part = (title: string) => screen.getByRole("region", { name: title });

describe("reading the terms", () => {
  it("starts with what the reader gets", async () => {
    await openInvite(inviteFor());
    const yours = part("What you get");
    expect(row("Tokens", yours)).toMatch(/^20,000,000 COMET2% of the supply\. 0x71C7…\w+ pays/);
    expect(row("Lock", yours)).toMatch(/^90 days, then 60 of release/);
    expect(row("Trading fee", yours)).toMatch(/^0\.1%/);
    const rest = part("The rest of the terms");
    expect(row("Token", rest)).toBe("Pocket Comet, COMET");
    expect(row("Back into the pool", rest)).toBe("0.2%");
    expect(rest).toHaveTextContent("3% of the supply");
  });

  it("names the wallet that has to sign while none is connected", async () => {
    await openInvite(inviteFor());
    expect(spoken(box())).toMatch(/Connect the wallet 0x6813…\w+ to sign/);
    expect(signButton()).toBeNull();
    press(within(box()).getByRole("button", { name: "Connect wallet" }));
    expect(await screen.findByRole("dialog", { name: "Connect a wallet" })).toBeInTheDocument();
  });

  it("says so when the link leads nowhere", async () => {
    renderPage(() => <CosignPage id="gone" />);
    expect(await screen.findByText("This link leads nowhere")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Discover" })).toHaveAttribute("href", "/");
  });
});

describe("signing", () => {
  it("notes the signature, and says what comes next", async () => {
    await withWallet({ address: IRIS });
    const invite = inviteFor();
    await openInvite(invite);
    press(signButton()!);
    expect(await within(box()).findByText("You signed")).toBeInTheDocument();
    expect(box()).toHaveTextContent("can launch now.");
    expect((await launchService.readInvite(invite.id))?.signed).toEqual([IRIS]);
  });

  it("can be taken back, once asked", async () => {
    await withWallet({ address: IRIS });
    const invite = { ...inviteFor(), signed: [IRIS] };
    await openInvite(invite);
    press(within(box()).getByRole("button", { name: "Take back my signature" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Take back your signature?" });
    expect(within(dialog).getByRole("button", { name: "Keep it" })).toHaveFocus();
    press(within(dialog).getByRole("button", { name: "Take it back" }));
    await waitFor(() => expect(signButton()).toBeInTheDocument());
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect((await launchService.readInvite(invite.id))?.signed).toEqual([]);
  });

  it("isn't for a wallet that nobody added", async () => {
    await withWallet({ address: JUNE });
    await openInvite(inviteFor());
    expect(box()).toHaveTextContent("This wallet isn't invited");
    expect(signButton()).toBeNull();
    expect(screen.queryByRole("region", { name: "What you get" })).toBeNull();
  });

  it("sends whoever launches back to their page", async () => {
    await withWallet({ address: ISSUER });
    await openInvite(inviteFor());
    expect(within(box()).getByRole("link", { name: "Go to your launch" })).toHaveAttribute(
      "href",
      "/create",
    );
    expect(signButton()).toBeNull();
  });

  it("is over after a week", async () => {
    await withWallet({ address: IRIS });
    await openInvite(inviteFor({}, Date.now() - 8 * DAY));
    expect(box()).toHaveTextContent("The time to sign is over");
    expect(signButton()).toBeNull();
  });
});

describe("terms that change", () => {
  it("can't be signed while they are being changed", async () => {
    await withWallet({ address: IRIS });
    const invite = inviteFor();
    await openInvite(invite);
    expect(signButton()).toBeInTheDocument();
    await launchService.saveInvite(reopenInvite(invite));
    await waitFor(() => expect(box()).toHaveTextContent("The terms are being changed"));
    expect(signButton()).toBeNull();
  });

  it("have to be signed again, and show what is different", async () => {
    await withWallet({ address: IRIS });
    const { plan, about, links } = inviteFor();
    const signed = { ...createInvite({ plan, about, links }), signed: [IRIS] };
    await openInvite(renewInvite(reopenInvite(signed), { plan: planFor("1"), about, links }));
    expect(box()).toHaveTextContent("The terms changed");
    expect(row("Your share", box())).toBe("1%Before: 2%");
    expect(() => row("Your lock", box())).toThrow();
    press(signButton("Sign the new terms")!);
    expect(await within(box()).findByText("You signed")).toBeInTheDocument();
  });

  it("leave the old signature usable until it is taken back", async () => {
    await withWallet({ address: IRIS });
    const { plan, about, links } = inviteFor();
    const signed = { ...createInvite({ plan, about, links }), signed: [IRIS] };
    const open = reopenInvite(signed);
    await openInvite(open);
    const takeBack = () =>
      within(box()).queryByRole("button", { name: "Take back my old signature" });
    expect(box()).toHaveTextContent("Your signature for the old terms still counts until");
    expect(takeBack()).toBeInTheDocument();
    await launchService.saveInvite(renewInvite(open, { plan: planFor("1"), about, links }));
    await waitFor(() => expect(box()).toHaveTextContent("The terms changed"));
    expect(box()).not.toHaveTextContent("Nothing launches without you");
    press(takeBack()!);
    press(await screen.findByRole("button", { name: "Take it back" }));
    await waitFor(() => expect(takeBack()).toBeNull());
    expect(box()).toHaveTextContent("Nothing launches without you");
    // What changed still stands there, to sign or not.
    expect(row("Your share", box())).toBe("1%Before: 2%");
    expect(signButton("Sign the new terms")).toBeInTheDocument();
  });

  it("say nothing of an old signature whose time is over", async () => {
    await withWallet({ address: IRIS });
    const { plan, about, links } = inviteFor();
    const old = createInvite({ plan, about, links }, Date.now() - 8 * DAY);
    const open = reopenInvite({ ...old, signed: [IRIS] });
    await openInvite(renewInvite(open, { plan: planFor("1"), about, links }));
    expect(box()).toHaveTextContent("The terms changed");
    expect(box()).not.toHaveTextContent("still counts");
  });

  it("aren't signed when they changed under the reader's hand", async () => {
    await withWallet({ address: IRIS });
    const seen = inviteFor();
    await openInvite(seen);
    // Written by another browser: this page hasn't heard of it yet.
    localStorage.setItem(
      `phosmo.invite.${seen.id}`,
      JSON.stringify({ ...seen, plan: planFor("1") }),
    );
    press(signButton()!);
    await waitFor(() => expect(signButton()).not.toHaveAttribute("aria-busy", "true"));
    expect((await launchService.readInvite(seen.id))?.signed).toEqual([]);
  });
});
