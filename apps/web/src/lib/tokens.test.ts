import { describe, expect, test } from "vite-plus/test";

import {
  allOfListUrl,
  allTokensFilterFromQuery,
  allTokensUrl,
  allTokensView,
  checkedFilter,
  defaultFilter,
  discoverFilterFromQuery,
  discoverUrl,
  filterFromQuery,
  firstPage,
  nextSort,
  queryFor,
  queryForKnown,
  queryForMore,
  queryForPage,
  queryForSort,
  queryForView,
  queryFromSearch,
  searchHref,
  searchText,
  sortLabel,
  viewFromQuery,
} from "./tokens";

describe("filterFromQuery", () => {
  test("an empty query is the default filter", () => {
    expect(filterFromQuery({})).toEqual(defaultFilter);
  });

  test("reads each key, and falls back on values it doesn't know", () => {
    expect(filterFromQuery({ show: "locked", launch: "instant", q: "  fern " })).toEqual({
      chip: "locked",
      launch: "instant",
      q: "fern",
    });
    // An old link's chip or sort falls back to Trending.
    expect(filterFromQuery({ show: "today", sort: "newest", launch: "seed" })).toEqual(
      defaultFilter,
    );
  });

  test("takes the first of a repeated key, and caps the search", () => {
    expect(filterFromQuery({ show: ["new", "strong"] }).chip).toBe("new");
    expect(filterFromQuery({ q: "x".repeat(100) }).q).toHaveLength(64);
  });
});

describe("checkedFilter", () => {
  test("cuts a search that didn't come from a URL, and keeps the rest", () => {
    const filter = { ...defaultFilter, page: 2, q: ` ${"x".repeat(1000)}` };
    expect(checkedFilter(filter)).toEqual({ ...filter, q: "x".repeat(64) });
  });

  test("a search that isn't text is none", () => {
    const filter = { ...defaultFilter, q: ["fern"] as unknown as string };
    expect(checkedFilter(filter).q).toBe("");
  });
});

describe("queryFor", () => {
  test("a default drops its key, anything else sets it", () => {
    expect(queryFor("chip", "trending")).toEqual({ show: undefined });
    expect(queryFor("chip", "strong")).toEqual({ show: "strong" });
    expect(queryFor("launch", "all")).toEqual({ launch: undefined });
    expect(queryFor("launch", "auction")).toEqual({ launch: "auction" });
    expect(queryFor("q", "")).toEqual({ q: undefined });
  });

  test("round-trips through the URL", () => {
    const query = { ...queryFor("chip", "top"), ...queryFor("q", "mossy") };
    const search = `?${new URLSearchParams(query as Record<string, string>)}`;
    expect(filterFromQuery(queryFromSearch(search))).toEqual({
      ...defaultFilter,
      chip: "top",
      q: "mossy",
    });
  });
});

describe("the view", () => {
  test("cards unless the URL asks for the table; cards drops the key and the sort", () => {
    expect(viewFromQuery({})).toBe("cards");
    expect(viewFromQuery({ view: "table" })).toBe("table");
    expect(viewFromQuery({ view: "grid" })).toBe("cards");
    expect(queryForView("cards")).toStrictEqual({
      view: undefined,
      sort: undefined,
      dir: undefined,
    });
    expect(queryForView("table")).toStrictEqual({ view: "table" });
  });

  test("the page of every token opens as a table, and offers the cards", () => {
    expect(viewFromQuery({}, allTokensView)).toBe("table");
    expect(viewFromQuery({ view: "cards" }, allTokensView)).toBe("cards");
    expect(viewFromQuery({ view: "grid" }, allTokensView)).toBe("table");
    expect(queryForView("table", allTokensView)).toStrictEqual({ view: undefined });
    expect(queryForView("cards", allTokensView)).toStrictEqual({
      view: "cards",
      sort: undefined,
      dir: undefined,
    });
  });
});

describe("the table's sort", () => {
  const table = { view: "table" };

  test("a column, in its first direction unless the URL flips it", () => {
    expect(filterFromQuery({ ...table, sort: "mcap" }).sort).toEqual({ key: "mcap", dir: "desc" });
    expect(filterFromQuery({ ...table, sort: "mcap", dir: "asc" }).sort).toEqual({
      key: "mcap",
      dir: "asc",
    });
    // Age runs youngest first.
    expect(filterFromQuery({ ...table, sort: "age" }).sort).toEqual({ key: "age", dir: "asc" });
  });

  test("dir alone flips the chip's own column", () => {
    expect(filterFromQuery({ ...table, dir: "asc" }).sort).toEqual({ key: "new", dir: "asc" });
    expect(filterFromQuery({ ...table, show: "top", dir: "asc" }).sort).toEqual({
      key: "mcap",
      dir: "asc",
    });
  });

  test("the chip's own order, an unknown value or the cards leave no sort", () => {
    expect(filterFromQuery({ ...table, show: "top", sort: "mcap" })).toEqual({
      ...defaultFilter,
      chip: "top",
    });
    expect(filterFromQuery({ ...table, sort: "newest", dir: "up" }).sort).toBeUndefined();
    expect(filterFromQuery({ sort: "mcap", dir: "asc" }).sort).toBeUndefined();
    expect(filterFromQuery({ ...table, sort: "score", dir: "up" }).sort).toEqual({
      key: "score",
      dir: "desc",
    });
  });

  test("leaves out what the chip and the column already say, and round-trips", () => {
    expect(queryForSort({ key: "new", dir: "desc" }, "trending")).toStrictEqual({
      sort: undefined,
      dir: undefined,
    });
    expect(queryForSort({ key: "new", dir: "asc" }, "trending")).toStrictEqual({
      sort: undefined,
      dir: "asc",
    });
    expect(queryForSort({ key: "age", dir: "asc" }, "top")).toStrictEqual({
      sort: "age",
      dir: undefined,
    });
    for (const sort of [
      { key: "volume", dir: "asc" },
      { key: "age", dir: "desc" },
      { key: "mcap", dir: "asc" },
    ] as const) {
      const query = { ...table, show: "top", ...queryForSort(sort, "top") };
      const search = `?${new URLSearchParams(JSON.parse(JSON.stringify(query)) as Record<string, string>)}`;
      expect(filterFromQuery(queryFromSearch(search)).sort).toEqual(sort);
    }
  });

  test("a chip is a list of its own, so picking one drops the sort; a search or a launch type keeps it", () => {
    expect(queryFor("chip", "new")).toStrictEqual({
      show: "new",
      sort: undefined,
      dir: undefined,
    });
    expect(queryFor("q", "fern")).toStrictEqual({ q: "fern" });
    expect(queryFor("launch", "instant")).toStrictEqual({ launch: "instant" });
  });

  test("a header click starts a column at its first direction; a second flips it", () => {
    const sort = nextSort({ key: "new", dir: "desc" }, "mcap");
    expect(sort).toEqual({ key: "mcap", dir: "desc" });
    expect(nextSort(sort, "mcap")).toEqual({ key: "mcap", dir: "asc" });
    expect(nextSort({ key: "mcap", dir: "asc" }, "age")).toEqual({ key: "age", dir: "asc" });
    expect(nextSort({ key: "age", dir: "asc" }, "age")).toEqual({ key: "age", dir: "desc" });
  });

  test("reads as the column and the order", () => {
    expect(sortLabel({ key: "new", dir: "desc" })).toBe("New holders (24h), most first");
    expect(sortLabel({ key: "age", dir: "asc" })).toBe("Age, newest first");
    expect(sortLabel({ key: "mcap", dir: "asc" })).toBe("Market cap, smallest first");
  });
});

describe("Discover", () => {
  test("reads the filter and whether more is shown, without a search", () => {
    expect(discoverFilterFromQuery({})).toEqual({ ...defaultFilter, more: false });
    expect(discoverFilterFromQuery({ show: "new", more: "1", q: "fern" })).toEqual({
      ...defaultFilter,
      chip: "new",
      more: true,
    });
    expect(discoverFilterFromQuery({ more: "yes" }).more).toBe(false);
  });

  test("Show more keeps the rest of the URL, and turned off drops its key", () => {
    expect(discoverUrl("?show=new&view=table", queryForMore(true))).toBe(
      "/?show=new&view=table&more=1",
    );
    expect(discoverUrl("?more=1", queryForMore(false))).toBe("/");
  });

  test("its last link carries the list over, but not how Discover shows it", () => {
    expect(allOfListUrl("?show=top&launch=instant&view=table&sort=age&more=1")).toBe(
      "/tokens?show=top&launch=instant&sort=age",
    );
    expect(allOfListUrl("?more=1")).toBe("/tokens");
  });
});

describe("the page of every token", () => {
  test("the first page without well-known names, unless the URL asks for more", () => {
    expect(allTokensFilterFromQuery({})).toEqual({ ...defaultFilter, page: 1, showKnown: false });
    expect(allTokensFilterFromQuery({ show: "new", page: "3", known: "show" })).toEqual({
      ...defaultFilter,
      chip: "new",
      page: 3,
      showKnown: true,
    });
  });

  test.each(["0", "-1", "1.5", "2e3", "two", "", "0x2", "9999999"])(
    "page=%s is the first page",
    (page) => {
      expect(allTokensFilterFromQuery({ page }).page).toBe(1);
    },
  );

  test("a sort counts without asking for the table, which it opens as; the cards have none", () => {
    expect(allTokensFilterFromQuery({ sort: "mcap" }).sort).toEqual({ key: "mcap", dir: "desc" });
    expect(allTokensFilterFromQuery({ sort: "mcap", view: "cards" }).sort).toBeUndefined();
  });

  test("a page link keeps the list; the first page has no key", () => {
    expect(allTokensUrl("?show=new&sort=age", queryForPage(3))).toBe(
      "/tokens?show=new&sort=age&page=3",
    );
    expect(allTokensUrl("?show=new&page=3", queryForPage(1))).toBe("/tokens?show=new");
    expect(allTokensUrl("?page=3", firstPage)).toBe("/tokens");
  });

  test("showing or hiding well-known names stays on the page", () => {
    expect(allTokensUrl("?show=new&page=3", queryForKnown(true))).toBe(
      "/tokens?show=new&page=3&known=show",
    );
    expect(allTokensUrl("?known=show&page=3", queryForKnown(false))).toBe("/tokens?page=3");
  });

  test("a search leads here with nothing else set", () => {
    expect(searchHref("$fern & co")).toBe("/tokens?q=%24fern+%26+co");
    expect(searchHref("")).toBe("/tokens");
  });
});

describe("searchText", () => {
  test("the search as typed, or empty", () => {
    expect(searchText("?q=%24fern&show=new")).toBe("$fern");
    expect(searchText("")).toBe("");
  });
});
