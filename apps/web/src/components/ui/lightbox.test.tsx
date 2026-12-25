import { fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { Lightbox } from "./lightbox";

const small = () => screen.getByRole("button", { name: "Enlarge Fernling's picture" });

function open() {
  render(() => (
    <Lightbox src="/moss.jpg" label="Fernling's picture">
      <span />
    </Lightbox>
  ));
  fireEvent.click(small());
  flush();
  return screen.getByRole("dialog", { name: "Fernling's picture" });
}

describe("<Lightbox />", () => {
  test("a press on the small picture opens it in a dialog named after it", async () => {
    const dialog = open();
    expect(within(dialog).getByRole("img", { name: "Fernling's picture" })).toHaveAttribute(
      "src",
      "/moss.jpg",
    );
    // The dialog itself, so the X shows no ring after a mouse press.
    await waitFor(() => expect(dialog).toHaveFocus());
  });

  test("the X closes it, and focus returns to the small picture", () => {
    fireEvent.click(within(open()).getByRole("button", { name: "Close" }));
    flush();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(small()).toHaveFocus();
  });

  test("Escape closes it too", () => {
    fireEvent.keyDown(open(), { key: "Escape" });
    flush();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("the small picture is away while the large one is out, and back after", async () => {
    const away = "motion-safe:*:invisible";
    const dialog = open();
    expect(screen.getByLabelText("Enlarge Fernling's picture")).toHaveClass(away);
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(small()).not.toHaveClass(away));
  });
});
