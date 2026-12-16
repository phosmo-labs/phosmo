import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "./drawer";

describe("<Drawer />", () => {
  test("opens a named bottom sheet; Cancel closes it and returns focus", async () => {
    render(() => (
      <Drawer>
        <DrawerTrigger>Commit</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Commit to Fernweh</DrawerTitle>
            <DrawerDescription>Refunded in full if the seed misses its target.</DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <DrawerClose variant="ghost">Cancel</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    ));
    const trigger = screen.getByRole("button", { name: "Commit" });
    fireEvent.click(trigger);
    flush();
    // ui-sdk loads the sheet's code on the first open and keeps the content
    // hidden until it lands.
    const sheet = await screen.findByRole("dialog", { name: "Commit to Fernweh" });
    expect(sheet).toHaveAttribute("data-side", "bottom");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    flush();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  // jsdom has no layout, so the snap points measure the same and merge; the
  // stepping is checked on /dev/ui.
  test("the handle is a named button that reports the snap point", () => {
    render(() => (
      <Drawer snapPoints={[0.33, 0.66, 1]} defaultOpen>
        <DrawerContent>
          <DrawerHandle />
          <DrawerTitle>Recent commits</DrawerTitle>
        </DrawerContent>
      </Drawer>
    ));
    flush();
    expect(screen.getByRole("dialog", { name: "Recent commits" })).toHaveAttribute(
      "data-snap-point",
      "0.33",
    );
    expect(screen.getByRole("button", { name: "Resize" })).toHaveAttribute(
      "data-snap-point",
      "0.33",
    );
  });

  test("sheetLook marks the sheet for its look", () => {
    render(() => (
      <Drawer defaultOpen>
        <DrawerContent sheetLook="anchored">
          <DrawerTitle>Commit to Fernweh</DrawerTitle>
        </DrawerContent>
      </Drawer>
    ));
    flush();
    expect(screen.getByRole("dialog", { name: "Commit to Fernweh" })).toHaveAttribute(
      "data-sheet-look",
      "anchored",
    );
  });
});
