import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import type { TokenSort, TokenSortKey } from "~/lib/token";

import { NOW, spoken, testToken } from "./test-token";
import { TokenRows, TokenTable } from "./token-table";

const fernling = testToken();
const hoot = testToken({
  id: "monad-0xh00t",
  name: "Hoot",
  ticker: "HOOT",
  score: 81,
  holders24h: 96,
  founders: [{ address: "0x4444444444444444444444444444444444444444", lockDays: 30 }],
});

function table(sort: TokenSort = { key: "new", dir: "desc" }) {
  const onSort = vi.fn();
  render(() => <TokenTable tokens={[fernling, hoot]} sort={sort} onSort={onSort} />);
  flush();
  return onSort;
}

describe("<TokenTable />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  test("a row per token, headed by its name, which links to the token page", () => {
    table();
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3);
    const header = screen.getByRole("rowheader", { name: /Fernling/ });
    expect(within(header).getByRole("link")).toHaveAttribute(
      "href",
      "/token/monad/0x5f1e9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8a77aa",
    );
    const text = spoken(rows[1]);
    for (const part of [
      "Score 84 of 100, Strong",
      "231K MON",
      "+2.4%",
      "+21.7%",
      "48.2K MON",
      "2,310",
      "+140",
      "Founders: mossy.eth and 1 more",
      "6 days ago",
    ]) {
      expect(text).toContain(part);
    }
  });

  test("the signals sit after the ticker, one button named in short; they have no column", () => {
    table();
    const header = screen.getByRole("rowheader", { name: /Fernling/ });
    expect(
      within(header).getByRole("button", {
        name: "Signals: founders locked, LP support, auction launch",
      }),
    ).toBeInTheDocument();
    const headers = screen.getAllByRole("columnheader").map((th) => th.textContent);
    expect(headers.slice(0, 2)).toEqual(["Token", "Score"]);
    expect(headers).not.toContain("Signals");
  });

  test("the sorted column says so; a click on another starts it at its first direction", () => {
    const onSort = table();
    expect(screen.getByRole("columnheader", { name: "New (24h)" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    expect(
      screen.getAllByRole("columnheader").filter((th) => th.hasAttribute("aria-sort")),
    ).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Market cap" }));
    expect(onSort).toHaveBeenLastCalledWith({ key: "mcap", dir: "desc" });
    fireEvent.click(screen.getByRole("button", { name: "Age" }));
    expect(onSort).toHaveBeenLastCalledWith({ key: "age", dir: "asc" });
  });

  test("a second click flips the sorted column", () => {
    const onSort = table({ key: "age", dir: "asc" });
    expect(screen.getByRole("columnheader", { name: "Age" })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    fireEvent.click(screen.getByRole("button", { name: "Age" }));
    expect(onSort).toHaveBeenCalledWith({ key: "age", dir: "desc" });
  });

  test("sortable columns are buttons a keyboard reaches; Token, Founders and Signals aren't", () => {
    table();
    const buttons = within(screen.getAllByRole("rowgroup")[0]).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual([
      "Score",
      "Market cap",
      "1h",
      "24h",
      "Volume (24h)",
      "Holders",
      "New (24h)",
      "Age",
    ]);
    for (const button of buttons) expect(button.tabIndex).toBe(0);
  });

  test("a new order moves the rows it has rather than drawing new ones", () => {
    const [tokens, setTokens] = createSignal([fernling, hoot]);
    render(() => (
      <TokenTable tokens={tokens()} sort={{ key: "new", dir: "desc" }} onSort={() => {}} />
    ));
    flush();
    const [first, second] = screen.getAllByRole("row").slice(1);
    setTokens([hoot, fernling]);
    flush();
    expect(screen.getAllByRole("row").slice(1)).toEqual([second, first]);
  });
});

describe("<TokenRows />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  const figure = (key: TokenSortKey) => {
    const { container, unmount } = render(() => (
      <TokenRows tokens={[fernling]} sort={{ key, dir: "desc" }} />
    ));
    flush();
    const text = spoken(container);
    unmount();
    return text;
  };

  test("each row: the name linking to the token, the market cap, the score and founders", () => {
    const { container } = render(() => (
      <TokenRows tokens={[fernling]} sort={{ key: "new", dir: "desc" }} />
    ));
    flush();
    expect(screen.getByRole("heading", { name: "Fernling$FERN" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fernling$FERN" })).toHaveAttribute(
      "href",
      "/token/monad/0x5f1e9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8a77aa",
    );
    const text = spoken(container);
    expect(text).toContain("Market cap 231K MON");
    expect(text).toContain("Score 84 of 100");
    expect(text).toContain("Founders: mossy.eth and 1 more");
  });

  test.each([
    ["new", "New holders (24h): +140"],
    ["holders", "Holders: 2,310"],
    ["age", "Launched 6 days ago"],
    ["volume", "24h volume 48.2K MON"],
    ["change1h", "1h change +2.4%"],
    ["change24h", "24h change +21.7%"],
    // Score and market cap are on the row already.
    ["score", "24h change +21.7%"],
    ["mcap", "24h change +21.7%"],
  ] as const)("sorted by %s, the figure bottom right is %s", (key, words) => {
    expect(figure(key)).toContain(words);
  });
});
