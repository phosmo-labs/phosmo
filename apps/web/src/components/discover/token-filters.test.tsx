import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, test, vi } from "vite-plus/test";

import { defaultFilter } from "~/lib/tokens";

import { TokenFilters, ViewSwitch } from "./token-filters";

describe("<TokenFilters />", () => {
  test("one chip at a time; the pressed one stays pressed", () => {
    const onChange = vi.fn();
    render(() => <TokenFilters filter={{ ...defaultFilter, chip: "new" }} onChange={onChange} />);
    expect(screen.getByRole("group", { name: "Show" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "New" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Strong score" }));
    expect(onChange).toHaveBeenCalledWith("chip", "strong");
  });

  test("Trending first and pressed by default; every chip's tip says what it lists", () => {
    render(() => <TokenFilters filter={defaultFilter} onChange={() => {}} />);
    const names = screen.getAllByRole("button").map((chip) => chip.textContent);
    expect(names).toEqual(["Trending", "New", "Top", "Strong score", "Founders locked"]);
    expect(screen.getByRole("button", { name: "Trending" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Trending" })).toHaveAccessibleDescription(
      "Gaining the most holders in the last 24 hours.",
    );
    expect(screen.getByRole("button", { name: "Strong score" })).toHaveAccessibleDescription(
      "A score of 75 or more, highest first.",
    );
  });
});

describe("<ViewSwitch />", () => {
  test("cards or the table", () => {
    const onChange = vi.fn();
    render(() => <ViewSwitch view="cards" onChange={onChange} />);
    expect(screen.getByRole("radio", { name: "Cards" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Table" }));
    expect(onChange).toHaveBeenCalledWith("table");
  });
});
