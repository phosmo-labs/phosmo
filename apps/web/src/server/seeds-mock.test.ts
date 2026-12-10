import { describe, expect, test } from "vite-plus/test";

import type { SeedFilter } from "~/lib/seed";

import { listSeeds, matchesSearch } from "./seeds-mock";

const filter: SeedFilter = {
  kind: "presale",
  status: "all",
  chain: "all",
  sort: "backers24h",
  q: "",
  limit: 12,
};

const names = (change: Partial<SeedFilter>) =>
  listSeeds({ ...filter, ...change }).seeds.map((seed) => seed.name);

describe("listSeeds", () => {
  test("a page of twelve out of every match, most new backers first", () => {
    const page = listSeeds(filter);
    expect(page.total).toBe(22);
    expect(page.seeds).toHaveLength(12);
    expect(page.seeds.slice(0, 3).map((seed) => seed.name)).toEqual(["Moss", "Driftwood", "Lumen"]);
    expect(listSeeds({ ...filter, limit: 24 }).seeds).toHaveLength(22);
  });

  test("Live covers seeds waiting on finalize; Failed covers both refund paths", () => {
    const live = names({ status: "live", limit: 24 });
    expect(live).toContain("Pebble");
    expect(live).not.toContain("Nova Pals");
    expect(names({ status: "failed" }).toSorted()).toEqual(["Cinder", "Lantern", "Rivet", "Wisp"]);
  });

  test("Past minimum: live seeds whose commitments reached the minimum", () => {
    const past = listSeeds({ ...filter, status: "past-minimum", limit: 24 }).seeds;
    expect(past.length).toBeGreaterThan(0);
    for (const seed of past) {
      expect(["open", "finalizing"]).toContain(seed.stage);
      expect(seed.committed >= seed.minimum).toBe(true);
    }
    expect(past.map((seed) => seed.name)).not.toContain("Lumen");
  });

  test("newest sorts by go-live", () => {
    const page = listSeeds({ ...filter, sort: "newest", limit: 24 }).seeds;
    const created = page.map((seed) => seed.createdAt);
    expect(created).toEqual(created.toSorted().toReversed());
  });

  test("no quick launches yet", () => {
    expect(listSeeds({ ...filter, kind: "quick" }).total).toBe(0);
  });

  test("scores come from the formula, with their losses", () => {
    const pebble = listSeeds({ ...filter, q: "pebble" }).seeds[0];
    expect(pebble?.score.value).toBe(76);
    expect(pebble?.score.losses[0]?.label).toBe("Vesting: 6 months");
  });
});

describe("matchesSearch", () => {
  test("plain text looks at names, tickers and handles", () => {
    // Lumen by name and ticker, Ember Club by name ("Club"), Nova Pals by @luz.
    expect(names({ q: "lu", limit: 24 }).toSorted()).toEqual(["Ember Club", "Lumen", "Nova Pals"]);
  });

  test("$ looks at tickers only, @ at founder handles only", () => {
    expect(names({ q: "$lu" })).toEqual(["Lumen"]);
    expect(names({ q: "@lu" })).toEqual(["Nova Pals"]);
  });

  test("a lone $ or @ matches everything", () => {
    const [seed] = listSeeds(filter).seeds;
    expect(seed && matchesSearch(seed, "@")).toBe(true);
    expect(seed && matchesSearch(seed, "  ")).toBe(true);
  });
});
