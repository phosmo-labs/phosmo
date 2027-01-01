// Create on a wide screen: the button beside the form stays in view however
// long the form gets, and a question fades out though its answer changes the page.

import { screen, within } from "@solidjs/testing-library";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";

import { centre, poll, press, settled } from "~/components/ui/browser-testing";
import { saveDraft } from "~/lib/draft-store";
import { planOf } from "~/lib/launch-plan";
import { createInvite, launchService } from "~/lib/launch-service";

import { CreatePage } from "./create-page";
import { action, IRIS, ISSUER, renderPage, setUpCreate, teamDraft, terms } from "./test-launch";

// A real browser can't replace a module's exports later, so they are spies from the start.
vi.mock(import("~/lib/launch-queries"), { spy: true });

setUpCreate();

test("the button stays in view all the way down", async () => {
  saveDraft(teamDraft({ sameLock: false }));
  renderPage(CreatePage);
  await poll(() => screen.queryByRole("textbox", { name: "Name" })).toBeVisible();
  const before = action().getBoundingClientRect().top;
  scrollTo(0, document.documentElement.scrollHeight);
  await poll(() => scrollY).toBeGreaterThan(200);
  const { top, bottom } = action().getBoundingClientRect();
  expect(top).toBeGreaterThan(0);
  expect(bottom).toBeLessThanOrEqual(innerHeight);
  // It stuck rather than scrolled along with the form.
  expect(before - top).toBeLessThan(scrollY);
});

test("a click into a length and typing replaces its number", async () => {
  saveDraft(teamDraft());
  renderPage(CreatePage);
  const field = () => screen.queryByRole<HTMLInputElement>("textbox", { name: /^Locked for/ });
  await poll(field).toBeVisible();
  field()!.scrollIntoView({ block: "center" });
  await press(centre(field()!));
  await userEvent.keyboard("45");
  await poll(() => field()!.value).toBe("45");
});

const question = () => screen.queryByRole("alertdialog");
const title = () => screen.queryByRole("heading", { level: 1 });

/** Presses the red answer, and waits for `changed` while the question is still fading out. */
async function answer(name: string, changed: () => boolean) {
  await poll(question).toBeVisible();
  await settled(question()!);
  const asked = question()!.textContent;
  // Slowly, so that a busy machine sees it too.
  question()!.style.transitionDuration = "10s";
  await press(centre(within(question()!).getByRole("button", { name })));
  await poll(changed).toBe(true);
  expect(question()).toHaveAttribute("data-ending-style");
  expect(question()).toHaveTextContent(asked);
  for (const animation of question()!.getAnimations()) animation.finish();
  await poll(question).toBeNull();
  await poll(() => document.activeElement).toBe(title());
}

test("changing signed terms: the question fades out over the form, as it was asked", async () => {
  const draft = teamDraft();
  const plan = planOf(draft, terms, ISSUER);
  const invite = createInvite({ plan, about: "", links: { x: "", telegram: "", website: "" } });
  await launchService.saveInvite({ ...invite, signed: [IRIS] });
  saveDraft(draft, invite.id);
  renderPage(CreatePage);
  const change = () => screen.queryByRole("button", { name: "Change terms" });
  await poll(change).toBeVisible();
  change()!.scrollIntoView({ block: "center" });
  await press(centre(change()!));
  await answer("Change terms", () => title()?.textContent === "Launch a token");
  expect(scrollY).toBe(0);
});

test("starting over: the question fades out over the empty form, as it was asked", async () => {
  saveDraft(teamDraft());
  renderPage(CreatePage);
  const startOver = () => screen.queryByRole("button", { name: "Start over" });
  await poll(startOver).toBeVisible();
  await press(centre(startOver()!));
  const name = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Name", hidden: true });
  await answer("Delete draft", () => name().value === "");
});
