import { cleanup, fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { Loading } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import {
  type DiscoverFilter,
  launchHref,
  type LaunchFilter,
  type TokenChip,
  type TokenPage,
} from "~/lib/token";
import * as tokens from "~/lib/tokens";
import { Router } from "~/router";

import { testToken } from "./test-token";
import { NoTokens } from "./token-list";

/** Twelve tokens of 112, or twenty-four; Strong score has five in all. */
function answer(filter: DiscoverFilter): TokenPage {
  const total = filter.chip === "strong" ? 5 : 112;
  const shown = Math.min(total, filter.more ? 24 : 12);
  return {
    total,
    tokens: Array.from({ length: shown }, (_, index) =>
      testToken({
        id: `monad-0x${index}`,
        address: `0x${String(index).padStart(40, "0")}`,
        name: `Token ${index + 1}`,
      }),
    ),
  };
}

describe("the end of Discover's list", () => {
  const mocks = () => [
    vi.spyOn(tokens, "getOpenAuctions").mockResolvedValue([]),
    vi.spyOn(tokens, "getTopTokens").mockResolvedValue([]),
    vi.spyOn(tokens, "getTokens").mockImplementation((filter) => Promise.resolve(answer(filter))),
  ];
  let mocked: ReturnType<typeof mocks> = [];
  beforeEach(() => {
    mocked = mocks();
  });
  afterEach(() => {
    cleanup();
    // One by one: `restoreAllMocks` also undoes what other files spy on once, as they load.
    for (const mock of mocked) mock.mockRestore();
    history.replaceState(null, "", "/");
  });

  function open(url: string) {
    history.replaceState(null, "", url);
    render(() => <Router>{(props) => <Loading>{props.children}</Loading>}</Router>);
  }
  const at = () => location.pathname + location.search;
  const cards = () => screen.getAllByRole("link", { name: /^Token \d+/ });

  test("shows more of the list once, and goes on from the first token it added", async () => {
    open("/?show=new");
    const more = await screen.findByRole("link", { name: "Show more" });
    expect(more).toHaveAttribute("href", "/?show=new&more=1");
    expect(cards()).toHaveLength(12);
    const entries = history.length;
    fireEvent.click(more);

    // Then the page of every token takes over, with the same list.
    expect(await screen.findByRole("link", { name: "View all 112 tokens" })).toHaveAttribute(
      "href",
      "/tokens?show=new",
    );
    expect(at()).toBe("/?show=new&more=1");
    expect(history.length).toBe(entries);
    expect(cards()).toHaveLength(24);
    await waitFor(() => expect(cards()[12]).toHaveFocus());
    expect(screen.queryByRole("link", { name: "Show more" })).toBeNull();
  });

  test("a link to the longer list opens it, and takes no focus", async () => {
    open("/?more=1");
    await screen.findByRole("link", { name: "View all 112 tokens" });
    expect(cards()).toHaveLength(24);
    expect(document.body).toHaveFocus();
  });

  test("another chip starts short again", async () => {
    open("/?more=1");
    await screen.findByRole("link", { name: "View all 112 tokens" });
    fireEvent.click(screen.getByRole("button", { name: /^Top/ }));
    await waitFor(() => expect(at()).toBe("/?show=top"));
    await waitFor(() => expect(cards()).toHaveLength(12));
  });

  test("a list with nothing left leads to every token, without its filter", async () => {
    open("/?show=strong");
    expect(await screen.findByRole("link", { name: "View all tokens" })).toHaveAttribute(
      "href",
      "/tokens",
    );
    expect(screen.queryByRole("link", { name: "Show more" })).toBeNull();
  });
});

// A list's empty states.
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
    const { onChip, onAllLaunches } = empty("strong", "", "auction");
    expect(screen.getByText("No auction launches in this list")).toBeInTheDocument();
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
