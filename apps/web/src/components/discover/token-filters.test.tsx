import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import type { TokenSort } from "~/lib/token";
import { defaultFilter } from "~/lib/tokens";

import { ChipCaption, LaunchMenu, SortMenu, TokenFilters, ViewSwitch } from "./token-filters";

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

  test("pressing the pressed chip again drops the table's sort for its own order", () => {
    const onChange = vi.fn();
    render(() => (
      <TokenFilters
        filter={{ ...defaultFilter, chip: "new", sort: { key: "mcap", dir: "desc" } }}
        onChange={onChange}
      />
    ));
    const chip = screen.getByRole("button", { name: "New" });
    fireEvent.click(chip);
    flush();
    expect(onChange).toHaveBeenCalledExactlyOnceWith("chip", "new");
    expect(chip).toHaveAttribute("aria-pressed", "true");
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

describe("<ChipCaption />", () => {
  test("says what the pressed chip lists", () => {
    render(() => <ChipCaption filter={{ ...defaultFilter, chip: "strong" }} />);
    expect(screen.getByText("A score of 75 or more, highest first.")).toBeInTheDocument();
  });

  test("once the table re-sorts the chip's list, names the sort and how to reset it", () => {
    render(() => (
      <ChipCaption filter={{ ...defaultFilter, chip: "new", sort: { key: "mcap", dir: "desc" } }} />
    ));
    expect(
      screen.getByText("Sorted by market cap, largest first. Tap New again to reset."),
    ).toBeInTheDocument();
  });
});

describe("<LaunchMenu />", () => {
  test("names the launch type and picks another", () => {
    const onChange = vi.fn();
    render(() => <LaunchMenu launch="all" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Launch type: All launches" }));
    flush();
    const items = screen.getAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual(["All launches", "Instant", "Countdown"]);
    expect(items[0]).toHaveAttribute("aria-checked", "true");
    fireEvent.click(items[1]);
    flush();
    expect(onChange).toHaveBeenCalledExactlyOnceWith("instant");
    // One choice, so picking it is done; the sort menu stays open for the order.
    expect(screen.getByRole("button", { name: "Launch type: All launches" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  test("still says the launch type where only its icon shows", () => {
    render(() => <LaunchMenu launch="countdown" onChange={() => {}} compact />);
    expect(screen.getByRole("button", { name: "Launch type: Countdown" })).toBeInTheDocument();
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

describe("<SortMenu />", () => {
  function menu(sort: TokenSort) {
    const onChange = vi.fn();
    render(() => <SortMenu sort={sort} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /^Sort by/ }));
    flush();
    return onChange;
  }

  test("names the sort; a new column starts at its first direction", () => {
    const onChange = menu({ key: "new", dir: "desc" });
    expect(
      screen.getByRole("button", { name: "Sort by New holders, most first" }),
    ).toHaveTextContent("New holders");
    expect(screen.getByRole("menuitemradio", { name: "New holders (24h)" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Age" }));
    flush();
    expect(onChange).toHaveBeenCalledWith({ key: "age", dir: "asc" });
  });

  test("the order in the column's own words, its first direction first", () => {
    const onChange = menu({ key: "age", dir: "asc" });
    const orders = ["Newest first", "Oldest first"].map((name) =>
      screen.getByRole("menuitemradio", { name }),
    );
    expect(orders[0]).toHaveAttribute("aria-checked", "true");
    expect(orders[0].compareDocumentPosition(orders[1])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    fireEvent.click(orders[1]);
    flush();
    expect(onChange).toHaveBeenCalledWith({ key: "age", dir: "desc" });
  });
});
