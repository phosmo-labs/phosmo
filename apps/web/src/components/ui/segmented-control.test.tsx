import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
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

  test("a tone colours the item's text while it is checked", () => {
    render(() => (
      <SegmentedControl aria-label="Side" defaultValue="buy">
        <SegmentedControlItem value="buy" tone="up">
          Buy
        </SegmentedControlItem>
        <SegmentedControlItem value="hold">Hold</SegmentedControlItem>
      </SegmentedControl>
    ));
    const buy = screen.getByRole("radio", { name: "Buy" });
    expect(buy).toHaveClass("data-checked:text-price-up");
    expect(buy).not.toHaveClass("data-checked:text-text");
    expect(screen.getByRole("radio", { name: "Hold" })).toHaveClass("data-checked:text-text");
  });
});
