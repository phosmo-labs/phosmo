import { describe, expect, test } from "vite-plus/test";

import {
  defaultFilter,
  filterFromQuery,
  queryFor,
  queryForView,
  queryFromSearch,
  searchText,
  viewFromQuery,
} from "./tokens";

describe("filterFromQuery", () => {
  test("an empty query is the default filter", () => {
    expect(filterFromQuery({})).toEqual(defaultFilter);
  });

  test("reads each key, and falls back on values it doesn't know", () => {
    expect(filterFromQuery({ show: "locked", sort: "newest", q: "  fern " })).toEqual({
      chip: "locked",
      sort: "newest",
      q: "fern",
    });
    expect(filterFromQuery({ show: "hot", sort: "hype" })).toEqual(defaultFilter);
  });

  test("takes the first of a repeated key, and caps the search", () => {
    expect(filterFromQuery({ show: ["today", "strong"] }).chip).toBe("today");
    expect(filterFromQuery({ q: "x".repeat(100) }).q).toHaveLength(64);
  });
});

describe("queryFor", () => {
  test("a default drops its key, anything else sets it", () => {
    expect(queryFor("chip", "all")).toEqual({ show: undefined });
    expect(queryFor("chip", "strong")).toEqual({ show: "strong" });
    expect(queryFor("sort", "newest")).toEqual({ sort: "newest" });
    expect(queryFor("q", "")).toEqual({ q: undefined });
  });

  test("round-trips through the URL", () => {
    const query = { ...queryFor("chip", "today"), ...queryFor("q", "mossy") };
    const search = `?${new URLSearchParams(query as Record<string, string>)}`;
    expect(filterFromQuery(queryFromSearch(search))).toEqual({
      ...defaultFilter,
      chip: "today",
      q: "mossy",
    });
  });
});

describe("the view", () => {
  test("cards unless the URL asks for the table; cards drops the key", () => {
    expect(viewFromQuery({})).toBe("cards");
    expect(viewFromQuery({ view: "table" })).toBe("table");
    expect(viewFromQuery({ view: "grid" })).toBe("cards");
    expect(queryForView("cards")).toEqual({ view: undefined });
    expect(queryForView("table")).toEqual({ view: "table" });
  });
});

describe("searchText", () => {
  test("the search as typed, or empty", () => {
    expect(searchText("?q=%24fern&show=today")).toBe("$fern");
    expect(searchText("")).toBe("");
  });
});
