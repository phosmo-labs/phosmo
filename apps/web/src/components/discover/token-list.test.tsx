import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, test, vi } from "vite-plus/test";

import { launchHref, type TokenChip } from "~/lib/token";
import { defaultFilter } from "~/lib/tokens";

import { NoTokens } from "./token-list";

// TokenList itself reads a server query; its empty states are tested here.
function empty(chip: TokenChip, q = "") {
  const onChip = vi.fn();
  const onClear = vi.fn();
  render(() => (
    <NoTokens filter={{ ...defaultFilter, chip, q }} onChip={onChip} onClear={onClear} />
  ));
  return { onChip, onClear };
}

describe("<NoTokens />", () => {
  test("no tokens at all: the way to launch one", () => {
    empty("all");
    expect(screen.getByText("No tokens yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Launch a token" })).toHaveAttribute(
      "href",
      launchHref,
    );
  });

  test.each([
    ["today", "Nothing launched today"],
    ["strong", "No token has a strong score yet"],
    ["locked", "No token has its founders locked"],
  ] as const)("%s: its own words, and back to every token", (chip, title) => {
    const { onChip } = empty(chip);
    expect(screen.getByText(title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all tokens" }));
    expect(onChip).toHaveBeenCalledWith("all");
  });

  test("a search that found nothing clears the filters", () => {
    const { onClear } = empty("strong", "zzzz");
    expect(screen.getByText("No tokens match")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onClear).toHaveBeenCalled();
  });
});
