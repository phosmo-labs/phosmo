import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, test, vi } from "vite-plus/test";

import { launchHref, type LaunchFilter, type TokenChip } from "~/lib/token";

import { NoTokens } from "./token-list";

// TokenList itself reads a server query; its empty states are tested here.
function empty(chip: TokenChip, q = "", launch: LaunchFilter = "all") {
  const onChip = vi.fn();
  const onAllLaunches = vi.fn();
  const onClear = vi.fn();
  render(() => (
    <NoTokens
      filter={{ chip, launch, q }}
      onChip={onChip}
      onAllLaunches={onAllLaunches}
      onClear={onClear}
    />
  ));
  return { onChip, onAllLaunches, onClear };
}

describe("<NoTokens />", () => {
  test("no tokens at all: the way to launch one", () => {
    empty("trending");
    expect(screen.getByText("No tokens yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Launch a token" })).toHaveAttribute(
      "href",
      launchHref,
    );
  });

  test.each([
    ["strong", "No token has a strong score yet"],
    ["locked", "No token has its founders locked"],
  ] as const)("%s: its own words, and back to every token", (chip, title) => {
    const { onChip } = empty(chip);
    expect(screen.getByText(title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all tokens" }));
    expect(onChip).toHaveBeenCalledWith("trending");
  });

  test("no token of the picked launch type: back to all launches, on the same chip", () => {
    const { onChip, onAllLaunches } = empty("strong", "", "countdown");
    expect(screen.getByText("No countdown launches in this list")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all launches" }));
    expect(onAllLaunches).toHaveBeenCalled();
    expect(onChip).not.toHaveBeenCalled();
  });

  test("a search that found nothing clears the filters", () => {
    const { onClear } = empty("strong", "zzzz");
    expect(screen.getByText("No tokens match")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onClear).toHaveBeenCalled();
  });
});
