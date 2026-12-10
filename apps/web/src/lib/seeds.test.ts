import { describe, expect, test } from "vite-plus/test";

import {
  defaultFilter,
  filterFromQuery,
  PAGE_SIZE,
  queryFor,
  queryForView,
  viewFromQuery,
} from "./seeds";

describe("filterFromQuery", () => {
  test("an empty query is the default filter", () => {
    expect(filterFromQuery({}, false)).toEqual(defaultFilter);
  });

  test("reads each key, and falls back on values it doesn't know", () => {
    expect(
      filterFromQuery({ type: "quick", status: "failed", sort: "newest", q: "  lumen " }, false),
    ).toEqual({ ...defaultFilter, kind: "quick", status: "failed", sort: "newest", q: "lumen" });
    expect(filterFromQuery({ status: "boosted", sort: "hype", type: "nft" }, false)).toEqual(
      defaultFilter,
    );
  });

  test("the network counts only once more than one is live", () => {
    expect(filterFromQuery({ network: "monad" }, false).chain).toBe("all");
    expect(filterFromQuery({ network: "monad" }, true).chain).toBe("monad");
    expect(filterFromQuery({ network: "solana" }, true).chain).toBe("all");
  });

  test("show rounds up to whole pages, within bounds", () => {
    const limit = (show: string) => filterFromQuery({ show }, false).limit;
    expect(limit("24")).toBe(24);
    expect(limit("13")).toBe(24);
    expect(limit("5")).toBe(PAGE_SIZE);
    expect(limit("abc")).toBe(PAGE_SIZE);
    expect(limit("100000")).toBe(240);
  });

  test("takes the first of a repeated key", () => {
    expect(filterFromQuery({ status: ["live", "failed"] }, false).status).toBe("live");
  });
});

describe("queryFor", () => {
  test("a default value drops its key", () => {
    expect(queryFor("status", "all")).toEqual({ status: undefined, show: undefined });
    expect(queryFor("q", "")).toEqual({ q: undefined, show: undefined });
  });

  test("any change but Load more starts again at one page", () => {
    expect(queryFor("status", "live")).toEqual({ status: "live", show: undefined });
    expect(queryFor("sort", "newest")).toEqual({ sort: "newest", show: undefined });
    expect(queryFor("limit", 24)).toEqual({ show: "24" });
  });
});

describe("the view", () => {
  test("cards unless the URL asks for the table", () => {
    expect(viewFromQuery({})).toBe("cards");
    expect(viewFromQuery({ view: "table" })).toBe("table");
    expect(viewFromQuery({ view: "grid" })).toBe("cards");
  });

  test("cards drop the key; the view never resets the page", () => {
    expect(queryForView("cards")).toEqual({ view: undefined });
    expect(queryForView("table")).toEqual({ view: "table" });
  });

  test("Past minimum is a status chip", () => {
    expect(filterFromQuery({ status: "past-minimum" }, false).status).toBe("past-minimum");
  });
});
