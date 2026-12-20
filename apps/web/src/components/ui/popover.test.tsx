import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverInfoTrigger,
  PopoverTitle,
  PopoverTrigger,
} from "./popover";

describe("<Popover />", () => {
  test("a press opens it, named by its title; Escape closes it back to the trigger", () => {
    render(() => (
      <Popover>
        <PopoverTrigger variant="ghost">Score 88</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>Strong</PopoverTitle>
          <PopoverDescription>How this seed protects its backers.</PopoverDescription>
        </PopoverContent>
      </Popover>
    ));
    const trigger = screen.getByRole("button", { name: "Score 88" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    flush();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const popover = screen.getByRole("dialog", { name: "Strong" });
    expect(popover).toHaveAccessibleDescription("How this seed protects its backers.");
    fireEvent.keyDown(popover, { key: "Escape" });
    flush();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  test("PopoverInfoTrigger: a named info icon that opens it", () => {
    render(() => (
      <Popover>
        <PopoverInfoTrigger label="About countdowns" />
        <PopoverContent>
          <PopoverTitle>Countdown</PopoverTitle>
        </PopoverContent>
      </Popover>
    ));
    const trigger = screen.getByRole("button", { name: "About countdowns" });
    expect(trigger).toHaveAttribute("type", "button");
    fireEvent.click(trigger);
    flush();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Countdown" })).toBeInTheDocument();
  });
});
