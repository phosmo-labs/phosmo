import { render, screen } from "@solidjs/testing-library";
import { expect, test } from "vite-plus/test";

import { sheetSuite } from "./browser-suites";
import { centre, closed, overlay, settled, tap } from "./browser-testing";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./dialog";

sheetSuite("Dialog");

const long = "A title that is long enough to need a second line on a phone";

// `roomy` has a larger title, and a dialog can set a wider gap than its own.
test.each([
  ["a short title", "Connect a wallet", "", ""],
  ["a title on two lines", long, "", ""],
  ["larger text and a wider gap", "Your launch", "roomy", "[--dialog-gap:--spacing(5)]"],
])("the X stands on the title's first line, for a finger: %s", async (_, title, page, content) => {
  render(() => (
    <main class={page}>
      <Dialog defaultOpen>
        <DialogContent class={content}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <p data-testid="content">What it is about</p>
        </DialogContent>
      </Dialog>
    </main>
  ));
  await settled(overlay()!);
  const close = screen.getByRole("button", { name: "Close" });
  const text = document.createRange();
  text.selectNodeContents(screen.getByRole("heading", { name: title }));
  const [firstLine] = text.getClientRects();
  const x = close.getBoundingClientRect();
  const icon = close.querySelector("svg")!.getBoundingClientRect();

  expect([x.width, x.height]).toEqual([44, 44]);
  expect([icon.width, icon.height]).toEqual([20, 20]);
  expect(Math.abs(centre(close).y - (firstLine.top + firstLine.height / 2))).toBeLessThan(1);
  // Its icon ends where the content does, and no line of the title runs under it.
  expect(icon.right).toBeCloseTo(screen.getByTestId("content").getBoundingClientRect().right, 0);
  expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(x.left);

  // At its lower edge, far from the icon.
  await tap({ x: centre(close).x, y: x.bottom - 2 });
  await closed();
});
