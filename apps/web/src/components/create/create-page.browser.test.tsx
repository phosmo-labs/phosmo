// Create on a wide screen: the button beside the form stays in view however
// long the form gets.

import { screen } from "@solidjs/testing-library";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";

import { centre, poll, press } from "~/components/ui/browser-testing";
import { saveDraft } from "~/lib/draft-store";

import { CreatePage } from "./create-page";
import { action, renderPage, setUpCreate, teamDraft } from "./test-launch";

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
