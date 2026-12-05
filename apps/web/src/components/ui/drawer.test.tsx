import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "./drawer";

describe("<Drawer />", () => {
  test("opens a named bottom sheet; Cancel closes it and returns focus", () => {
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
    const sheet = screen.getByRole("dialog", { name: "Commit to Fernweh" });
    expect(sheet).toHaveAttribute("data-side", "bottom");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    flush();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });
});
