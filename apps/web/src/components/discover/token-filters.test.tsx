import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, test, vi } from "vite-plus/test";

import { defaultFilter } from "~/lib/tokens";

import { TokenFilters, ViewSwitch } from "./token-filters";

describe("<TokenFilters />", () => {
  test("one chip at a time; the pressed one stays pressed", () => {
    const onChange = vi.fn();
    render(() => <TokenFilters filter={{ ...defaultFilter, chip: "today" }} onChange={onChange} />);
    expect(screen.getByRole("group", { name: "Show" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Today" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Strong score" }));
    expect(onChange).toHaveBeenCalledWith("chip", "strong");
  });

  test("the sort trigger names the sort, short on a phone", () => {
    render(() => <TokenFilters filter={defaultFilter} onChange={() => {}} />);
    const trigger = screen.getByRole("combobox", { name: "Sort" });
    expect(trigger).toHaveTextContent("New holders");
    expect(trigger).toHaveTextContent("Sort: New holders (24h)");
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
