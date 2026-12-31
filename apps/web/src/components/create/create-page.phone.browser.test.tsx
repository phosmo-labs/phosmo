// Create on a phone: the bar with the button stays in view, thumbs can hit
// the shares, and what is wrong is never behind the bar.

import { screen, within } from "@solidjs/testing-library";
import { expect, test, vi } from "vite-plus/test";

import { centre, poll, settled, tap } from "~/components/ui/browser-testing";
import { saveDraft } from "~/lib/draft-store";
import type { Draft } from "~/lib/launch-draft";

import { CreatePage } from "./create-page";
import { renderPage, setUpCreate, teamDraft, testDraft, withWallet } from "./test-launch";

// A real browser can't replace a module's exports later, so they are spies from the start.
vi.mock(import("~/lib/launch-queries"), { spy: true });

setUpCreate();

const bar = () => screen.getByRole("button", { name: /^Score \d+/ }).parentElement!;
const sheet = () => screen.queryByRole("dialog", { name: "Your launch" });

async function open(draft?: Draft) {
  if (draft) saveDraft(draft);
  renderPage(CreatePage);
  await poll(() => screen.queryByRole("textbox", { name: "Name" })).toBeVisible();
}

/** Whether all of it can be seen: on the screen, and with nothing over its middle. */
function inView(el: HTMLElement) {
  const { top, bottom } = el.getBoundingClientRect();
  const { x, y } = centre(el);
  const over = document.elementFromPoint(x, y);
  return top >= 0 && bottom <= innerHeight && (el.contains(over) || Boolean(over?.contains(el)));
}

test("the button and the score stay in view all the way down", async () => {
  await open(testDraft());
  const connect = within(bar()).getByRole("button", { name: "Connect wallet" });
  expect(inView(connect)).toBe(true);
  scrollTo(0, document.documentElement.scrollHeight);
  await poll(() => scrollY).toBeGreaterThan(300);
  expect(inView(connect)).toBe(true);
  // One button on the screen: the one beside the form is for wide screens.
  expect(screen.getAllByRole("button", { name: "Connect wallet" })).toHaveLength(1);
});

test("an iPhone's photo menu has the picture box to open under", async () => {
  await open(testDraft());
  // Safari puts the menu under the real file input, hidden or not: in the
  // page's corner it would open there.
  const box = screen.getByRole("button", { name: /^Add picture/ });
  const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
  const place = ({ x, y, width, height }: DOMRect) => [x, y, width, height].map(Math.round);
  expect(place(input.getBoundingClientRect())).toEqual(place(box.getBoundingClientRect()));
  // It only marks the place: a tap lands on the box.
  const { x, y } = centre(box);
  expect(box.contains(document.elementFromPoint(x, y))).toBe(true);
});

test("nothing is wider than the screen, with several founders neither", async () => {
  await open(teamDraft());
  expect(document.documentElement.scrollWidth).toBe(innerWidth);
});

test("minus and plus are large enough for a thumb, with the share between them", async () => {
  await open(teamDraft());
  const less = screen.getByRole("button", { name: "Less, Your share" });
  const more = screen.getByRole("button", { name: "More, Your share" });
  const share = screen.getByRole("textbox", { name: "Your share" });
  // As high as the field, but a thumb has 44px: 22 to every side of the middle.
  for (const button of [less, more]) {
    expect(button.getBoundingClientRect().height).toBe(share.getBoundingClientRect().height);
    button.scrollIntoView({ block: "center" });
    const { x, y } = centre(button);
    for (const [dx, dy] of [
      [-21.5, 0],
      [21.5, 0],
      [0, -21.5],
      [0, 21.5],
    ]) {
      expect(button.contains(document.elementFromPoint(x + dx, y + dy))).toBe(true);
    }
  }
  expect(share.getBoundingClientRect().left).toBeGreaterThan(less.getBoundingClientRect().right);
  expect(share.getBoundingClientRect().right).toBeLessThan(more.getBoundingClientRect().left);

  more.scrollIntoView({ block: "center" });
  await tap(centre(more));
  await poll(() => (share as HTMLInputElement).value).toBe("3.5%");
});

test("the score in the bar opens the preview, the parts of the score and the cost", async () => {
  await open(testDraft());
  await tap(centre(within(bar()).getByRole("button", { name: /^Score/ })));
  await poll(sheet).toBeVisible();
  await settled(sheet()!);
  expect(sheet()!.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
  expect(sheet()).toHaveTextContent("Pocket Comet");
  expect(sheet()).toHaveTextContent("You pay");
  expect(sheet()).toHaveTextContent("nothing is sent or paid");
});

test("Launch leads to a missing name, with its error above the bar", async () => {
  await withWallet();
  await open();
  scrollTo(0, document.documentElement.scrollHeight);
  await poll(() => scrollY).toBeGreaterThan(300);
  await tap(centre(within(bar()).getByRole("button", { name: "Launch" })));
  const error = () => screen.queryByText("Give the token a name");
  await poll(() => Boolean(error() && inView(error()!))).toBe(true);
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
  expect(error()!.getBoundingClientRect().bottom).toBeLessThan(bar().getBoundingClientRect().top);
});
