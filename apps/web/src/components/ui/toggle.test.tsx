import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { Toggle, ToggleGroup, ToggleIcon } from "./toggle";

describe("<Toggle />", () => {
  test("stays pressed until pressed again, keeping its name", () => {
    render(() => (
      <Toggle>
        <ToggleIcon fill>
          <svg />
        </ToggleIcon>
        Bookmark
      </Toggle>
    ));
    const toggle = screen.getByRole("button", { name: "Bookmark" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(toggle);
    flush();
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAttribute("data-pressed");
    expect(screen.getByRole("button", { name: "Bookmark" })).toBe(toggle);
    fireEvent.click(toggle);
    flush();
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  test("an icon-only toggle is named by its label", () => {
    render(() => (
      <Toggle label="Watch seed" variant="ghost">
        <ToggleIcon>
          <svg />
        </ToggleIcon>
      </Toggle>
    ));
    expect(screen.getByRole("button", { name: "Watch seed" })).toHaveAttribute(
      "data-variant",
      "ghost",
    );
  });

  test("a disabled toggle ignores presses", () => {
    render(() => (
      <Toggle disabled defaultPressed>
        Pin
      </Toggle>
    ));
    const toggle = screen.getByRole("button", { name: "Pin" });
    fireEvent.click(toggle);
    flush();
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });
});

describe("<ToggleGroup />", () => {
  test("multiple keeps several pressed and reports them in order", () => {
    let value: string[] = [];
    render(() => (
      <ToggleGroup multiple aria-label="Filters" onValueChange={(next) => (value = next)}>
        <Toggle value="backed">Backed</Toggle>
        <Toggle value="watching">Watching</Toggle>
      </ToggleGroup>
    ));
    expect(screen.getByRole("group", { name: "Filters" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Watching" }));
    flush();
    fireEvent.click(screen.getByRole("button", { name: "Backed" }));
    flush();
    expect(value).toEqual(["backed", "watching"]);
  });
});
