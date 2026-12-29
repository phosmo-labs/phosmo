import { describe, expect, it } from "vite-plus/test";

import {
  addFounder,
  addWallet,
  cleanTicker,
  type Draft,
  draftErrors,
  emptyDraft,
  isEmptyDraft,
  linksOf,
  newWalletError,
  percentFromPoints,
  percentFromTokens,
  pointsFromPercent,
  putBack,
  remove,
  setPart,
  setPool,
  setSameLock,
  SHAREABLE,
  splitOf,
  tokensFromPercent,
} from "./launch-draft";

const IRIS = "0x2be0A7c5d84e2F9b1300000000000000000077D1";
const JUNE = "0x5d190000000000000000000000000000000Ee3B8";

/** A draft that could launch as it is. */
function filled(change?: (draft: Draft) => void): Draft {
  const draft = { ...emptyDraft(), name: "Pocket Comet", ticker: "COMET" };
  change?.(draft);
  return draft;
}

const errorAt = (draft: Draft, field: string, tokens = 0, issuer?: string) =>
  draftErrors(draft, "instant", tokens, issuer).find((error) => error.field === field)?.text;

describe("percent and tokens", () => {
  it("reads a percent of the supply as whole tokens", () => {
    expect(tokensFromPercent("2.5")).toBe(25_000_000);
    expect(tokensFromPercent("0.0001")).toBe(1_000);
    expect(tokensFromPercent("")).toBe(0);
    expect(tokensFromPercent(".")).toBe(0);
  });

  it("cuts tokens to what the field can show", () => {
    expect(percentFromTokens(25_000_000)).toBe("2.5");
    expect(percentFromTokens(25_000_999)).toBe("2.5");
  });

  it("reads a percent of a trade as basis points of the fee", () => {
    expect(pointsFromPercent("0.4")).toBe(SHAREABLE);
    expect(pointsFromPercent("0.05")).toBe(1_000);
    expect(percentFromPoints(4_000)).toBe("0.2");
    expect(percentFromPoints(1_333)).toBe("0.066");
  });
});

describe("a new draft", () => {
  it("needs only a name and a ticker", () => {
    const fields = draftErrors(emptyDraft(), "instant", 0).map((error) => error.field);
    expect(fields).toEqual(["name", "ticker"]);
    expect(draftErrors(filled(), "instant", 0)).toEqual([]);
  });

  it("needs a launch type that can launch", () => {
    expect(draftErrors(filled(), undefined, 0)).toEqual([
      { field: "type", text: "Pick how your token launches" },
    ]);
    expect(draftErrors(filled(), "auction", 0)).toEqual([
      { field: "type", text: "Auctions can't launch yet" },
    ]);
  });

  it("is empty until something is typed", () => {
    expect(isEmptyDraft(emptyDraft())).toBe(true);
    expect(isEmptyDraft({ ...emptyDraft(), type: "auction" })).toBe(true);
    expect(isEmptyDraft(filled())).toBe(false);
  });
});

describe("name and ticker", () => {
  it.each(["", "   ", "\u200d"])("asks for a name when it is %j", (name) => {
    expect(
      errorAt(
        filled((d) => (d.name = name)),
        "name",
      ),
    ).toBe("Give the token a name");
  });

  it("counts characters as people do", () => {
    expect(
      errorAt(
        filled((d) => (d.name = "🌙".repeat(32))),
        "name",
      ),
    ).toBeUndefined();
    expect(
      errorAt(
        filled((d) => (d.name = "a".repeat(33))),
        "name",
      ),
    ).toBe("32 characters at most");
  });

  it("refuses characters that hide or turn text, but not a joined emoji", () => {
    expect(
      errorAt(
        filled((d) => (d.name = "Phos\u202emo")),
        "name",
      ),
    ).toContain("invisible");
    expect(
      errorAt(
        filled((d) => (d.name = "👩‍🚀 Club")),
        "name",
      ),
    ).toBeUndefined();
  });

  it("writes a ticker in capitals and without a $", () => {
    expect(cleanTicker(" $comet ")).toBe("COMET");
  });

  it.each(["A", "ABCDEFGHIJK", "PC-1!", "МОN"])("refuses the ticker %s", (ticker) => {
    expect(
      errorAt(
        filled((d) => (d.ticker = ticker)),
        "ticker",
      ),
    ).toBe("2 to 10 letters and numbers");
  });
});

describe("links", () => {
  it("become whole URLs, without those that aren't one", () => {
    const draft = filled((d) => {
      d.links = { x: "@pocketcomet", telegram: " ", website: "not a site" };
    });
    expect(linksOf(draft)).toEqual({
      x: "https://x.com/pocketcomet",
      telegram: undefined,
      website: undefined,
    });
    expect(draftErrors(draft, "instant", 0).map((error) => error.field)).toEqual(["website"]);
  });
});

describe("founders", () => {
  it("can get 20% together, not more", () => {
    expect(errorAt(filled(), "shares", 200_000_000)).toBeUndefined();
    expect(errorAt(filled(), "shares", 230_000_000)).toBe("20% of the supply at most");
    const two = filled((d) => addFounder(d, IRIS, ""));
    expect(errorAt(two, "shares", 230_000_000)).toBe("Together 23%, 3% over the limit");
  });

  it("puts your amount in percent once someone joins", () => {
    const draft = filled((d) => {
      d.unit = "pair";
      d.founders[0].amount = "1000";
      addFounder(d, IRIS, "0.21");
    });
    expect(draft.unit).toBe("percent");
    expect(draft.founders.map((founder) => founder.amount)).toEqual(["0.21", ""]);
  });

  it("notices your own wallet among the co-founders, whatever its case", () => {
    const draft = filled((d) => addFounder(d, IRIS, ""));
    expect(errorAt(draft, "shares", 0, IRIS.toLowerCase())).toContain("your own wallet");
    expect(errorAt(draft, "shares", 0, JUNE)).toBeUndefined();
  });

  it("can't take out whoever launches", () => {
    const draft = filled((d) => {
      addFounder(d, IRIS, "");
      remove(d, "you");
    });
    expect(draft.founders).toHaveLength(2);
  });
});

describe("undoing a removal", () => {
  /** You with 3%, Iris with 2% and her own lock, June with a typed part of the fee. */
  const before = filled((d) => {
    d.founders[0].amount = "3";
    addFounder(d, IRIS, "");
    addWallet(d, JUNE);
    d.founders[1].amount = "2";
    setSameLock(d, false);
    d.founders[1].lock = { days: 180, release: 0 };
    setPart(d, d.wallets[0].id, "0.05");
  });
  const without = (id: string, change?: (draft: Draft) => void) => {
    const draft = structuredClone(before);
    remove(draft, id);
    change?.(draft);
    putBack(draft, before, id, "3");
    return draft;
  };

  it("leaves the draft as it was", () => {
    expect(without(before.founders[1].id)).toEqual(before);
    expect(without(before.wallets[0].id)).toEqual(before);
  });

  it("keeps what was changed in the meantime", () => {
    const draft = without(before.founders[1].id, (d) => {
      d.name = "Pocket Moon";
      setPool(d, "0.3");
    });
    expect(draft.name).toBe("Pocket Moon");
    expect(draft.split).toEqual({ pool: "0.3" });
    expect(draft.founders).toEqual(before.founders);
  });

  it("puts nobody in twice, and goes back to percent for several founders", () => {
    const again = without(before.founders[1].id, (d) => addFounder(d, IRIS, "3"));
    expect(again.founders).toHaveLength(2);
    const alone = without(before.founders[1].id, (d) => {
      d.unit = "pair";
      d.founders[0].amount = "25000";
    });
    expect(alone.unit).toBe("percent");
    expect(alone.founders.map((founder) => founder.amount)).toEqual(["3", "2"]);
  });
});

describe("locks", () => {
  const typed = (days: number, release = 0) =>
    filled((d) => (d.founders[0].lock = { days, release }));

  it("are 7 to 180 days or none, and only count while there is something to lock", () => {
    expect(errorAt(typed(6), "lock-you", 1)).toBe("7 to 180 days, or none");
    expect(errorAt(typed(181), "lock-you", 1)).toBe("7 to 180 days, or none");
    expect(errorAt(typed(0), "lock-you", 1)).toBeUndefined();
    expect(errorAt(typed(7), "lock-you", 1)).toBeUndefined();
    expect(errorAt(typed(6), "lock-you", 0)).toBeUndefined();
  });

  it("are released over 90 days at most", () => {
    expect(errorAt(typed(30, 91), "release-you", 1)).toBe("90 days at most");
    expect(errorAt(typed(30, 90), "release-you", 1)).toBeUndefined();
    // Without a lock nothing is released.
    expect(errorAt(typed(0, 91), "release-you", 1)).toBeUndefined();
  });

  it("gives every founder the lock they had when each gets their own", () => {
    const draft = filled((d) => {
      addFounder(d, IRIS, "");
      d.founders[0].lock = { days: 180, release: 0 };
      setSameLock(d, false);
      d.founders[0].lock.days = 30;
    });
    expect(draft.founders.map((founder) => founder.lock.days)).toEqual([30, 180]);
  });
});

describe("the fee split", () => {
  const points = (draft: Draft) => splitOf(draft).parts.map((part) => part.points);

  it("starts with half for the pool and half for you", () => {
    expect(splitOf(filled())).toEqual({
      pool: 4_000,
      parts: [{ id: "you", points: 4_000 }],
      over: 0,
    });
  });

  it("shares equally, and always adds up", () => {
    const three = filled((d) => {
      addFounder(d, IRIS, "");
      addWallet(d, JUNE);
    });
    expect(points(three)).toEqual([1_334, 1_333, 1_333]);
  });

  it("gives the first ten a part when there are more", () => {
    const many = filled((d) => {
      for (let i = 0; i < 11; i++) addFounder(d, `0x${String(i).padStart(40, "1")}`, "");
    });
    expect(points(many).filter((part) => part > 0)).toHaveLength(10);
    expect(draftErrors(many, "instant", 0)).toEqual([]);
    setPart(many, many.founders[11].id, "0.01");
    expect(errorAt(many, "split")).toBe("10 wallets can get a part at most");
  });

  it("gives the pool what typed parts leave", () => {
    const draft = filled((d) => {
      addFounder(d, IRIS, "");
      setPart(d, "you", "0.3");
    });
    expect(splitOf(draft)).toMatchObject({ pool: 0, over: 0 });
    expect(points(draft)).toEqual([6_000, 2_000]);
    setPart(draft, "you", "0.05");
    expect(splitOf(draft).pool).toBe(5_000);
  });

  it("says when the parts, or the pool alone, are more than there is", () => {
    const parts = filled((d) => setPart(d, "you", "0.41"));
    expect(errorAt(parts, "split")).toBe("There is 0.4% to share out");
    const pool = filled((d) => setPool(d, "0.5"));
    expect(errorAt(pool, "split")).toBeTruthy();
  });

  it("is equal again after the pool is picked, or once someone leaves", () => {
    const draft = filled((d) => {
      addFounder(d, IRIS, "");
      setPart(d, "you", "0.1");
    });
    remove(draft, draft.founders[1].id);
    expect(draft.split).toEqual({ pool: "0.2" });
    setPart(draft, "you", "0.1");
    setPool(draft, "0.3");
    expect(points(draft)).toEqual([2_000]);
  });

  it("gives the pool everything when nobody earns, and remembers the split", () => {
    const draft = filled((d) => {
      setPool(d, "0.1");
      d.earn = false;
    });
    expect(splitOf(draft)).toEqual({ pool: 8_000, parts: [{ id: "you", points: 0 }], over: 0 });
    draft.earn = true;
    expect(splitOf(draft).pool).toBe(2_000);
  });
});

describe("newWalletError", () => {
  const draft = filled((d) => {
    addFounder(d, IRIS, "");
    addWallet(d, JUNE);
  });
  const check = (address: string, valid = true, issuer?: string) =>
    newWalletError(draft, address, () => valid, issuer);

  it("takes a wallet that isn't in the launch yet", () => {
    expect(check("0x9c04000000000000000000000000000000071Ab0")).toBeUndefined();
  });

  it("says what is wrong with any other", () => {
    expect(check("")).toBe("Paste a wallet address");
    expect(check("iris.eth")).toContain("starts with 0x");
    expect(check(`${IRIS}`, false)).toContain("typo");
    expect(check(`0x${"0".repeat(40)}`)).toBe("Nobody can use this address");
    expect(check(IRIS.toLowerCase())).toBe("This wallet is already a founder");
    expect(check(JUNE)).toBe("This wallet already gets a part of the fee");
    const mine = "0x9c04000000000000000000000000000000071Ab0";
    expect(check(mine, true, mine.toLowerCase())).toBe("This is your own wallet");
  });
});
