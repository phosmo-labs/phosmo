import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import { SegmentedControl, SegmentedControlItem } from "./segmented-control";

describe("<SegmentedControl />", () => {
  test("one checked item; a press checks another", () => {
    const onValueChange = vi.fn();
    render(() => (
      <SegmentedControl aria-label="Status" defaultValue="all" onValueChange={onValueChange}>
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="live">Live</SegmentedControlItem>
      </SegmentedControl>
    ));
    expect(screen.getByRole("radiogroup", { name: "Status" })).toHaveAttribute("data-size", "md");
    expect(screen.getByRole("radio", { name: "All" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Live" }));
    flush();
    expect(screen.getByRole("radio", { name: "Live" })).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith("live", expect.anything());
  });

  test("a tone tints what the checked item sits on, and follows a change", () => {
    const [tone, setTone] = createSignal<"up" | "down">("up");
    render(() => (
      <SegmentedControl aria-label="Side" defaultValue="buy" tone={tone()}>
        <SegmentedControlItem value="buy">Buy</SegmentedControlItem>
      </SegmentedControl>
    ));
    const indicator = screen
      .getByRole("radiogroup", { name: "Side" })
      .querySelector('[data-slot="segmented-control-indicator"]');
    expect(indicator).toHaveClass("bg-price-up-raised");
    setTone("down");
    flush();
    expect(indicator).toHaveClass("bg-price-down-raised");
    expect(indicator).not.toHaveClass("bg-price-up-raised");
  });
});
