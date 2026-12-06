import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible";

describe("<Collapsible />", () => {
  test("a button that shows and hides the panel it controls", () => {
    render(() => (
      <Collapsible>
        <CollapsibleTrigger variant="link">And 2 more</CollapsibleTrigger>
        <CollapsiblePanel>kai, lea</CollapsiblePanel>
      </Collapsible>
    ));
    const trigger = screen.getByRole("button", { name: "And 2 more" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("kai, lea")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    flush();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const panel = screen.getByText("kai, lea");
    expect(trigger).toHaveAttribute("aria-controls", panel.id);
  });

  test("open from the start with defaultOpen", () => {
    render(() => (
      <Collapsible defaultOpen>
        <CollapsibleTrigger>Founders</CollapsibleTrigger>
        <CollapsiblePanel>kai, lea</CollapsiblePanel>
      </Collapsible>
    ));
    expect(screen.getByRole("button", { name: "Founders" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByText("kai, lea")).toBeVisible();
  });
});
