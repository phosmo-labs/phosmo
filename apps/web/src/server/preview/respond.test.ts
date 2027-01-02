import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vite-plus/test";

import {
  testAuctionDetails,
  testDetails,
  testMissedDetails,
} from "~/components/token/test-details";
import type { PageToken } from "~/lib/token";

import { type Site, startSite, stopSite } from "../test-site";

function at<T extends PageToken>(pair: string, token: T): T {
  const address = `0x${pair.repeat(20)}`;
  return { ...token, address, id: `monad-${address}` };
}
const inSeconds = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();

const MARKUP = `<img src="http://127.0.0.1/x">&amp;</svg><script>alert(1)</script>`;
const launched = at("a1", testDetails({ name: "Fernling" }));
const pathOf = (token: { address: string }) => `/preview/monad/${token.address}`;
const cacheOf = (response: Response) => response.headers.get("Cache-Control");

/** Width and height, from a JPEG's frame header. */
async function sizeOf(response: Response) {
  const view = new DataView(await response.arrayBuffer());
  expect(view.getUint16(0)).toBe(0xffd8);
  // Segment after segment, each with its marker and length, up to the frame's.
  let at = 2;
  while (![0xffc0, 0xffc1, 0xffc2].includes(view.getUint16(at))) at += 2 + view.getUint16(at + 2);
  return [view.getUint16(at + 7), view.getUint16(at + 5)];
}

describe("a token's share picture", () => {
  const soon = at("a2", testAuctionDetails({ launchesAt: inSeconds(90) }));
  const later = at("a3", testAuctionDetails({ launchesAt: inSeconds(86_400) }));
  const ended = at("a4", testAuctionDetails({ launchesAt: inSeconds(-1) }));
  const missed = at("a5", testMissedDetails());
  const hostile = [
    { name: MARKUP, ticker: MARKUP },
    { name: "x".repeat(1_000_000), ticker: "W".repeat(1_000_000) },
    { name: `Z${"\u0351\u036b".repeat(500_000)}`, ticker: "\u202eGNIHSIF" },
    { name: "👨‍👩‍👧‍👦🇨🇭❤️".repeat(1000), ticker: "\ud83e\ud83e" },
    { name: "\u0000\u200b", ticker: "" },
    { name: "អង្គរ ᚠᚢᚦ 𓀀", ticker: "قمر月光달빛" },
    { name: "url(http://127.0.0.1/x)", ticker: "X", picture: "http://127.0.0.1/x.png" },
    { name: "path", ticker: "X", picture: "/mock-tokens/../../../../package.json" },
  ].map((text, index) => at(`b${index}`, testDetails({ picture: undefined, ...text })));

  let site: Site;
  beforeAll(async () => {
    site = await startSite({ tokens: [launched, soon, later, ended, missed, ...hostile] });
  });
  afterEach(() => void vi.unstubAllGlobals());
  afterAll(stopSite);

  it("is a JPEG of the size the tags name, kept for a day once the token launched", async () => {
    const response = await site.get(pathOf(launched));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(cacheOf(response)).toBe("public, max-age=86400");
    expect(await sizeOf(response)).toEqual([1200, 630]);
  });

  it("is kept no longer than an auction stays as it is", async () => {
    const seconds = async (token: PageToken) =>
      Number(/^public, max-age=(\d+)$/.exec(cacheOf(await site.get(pathOf(token))) ?? "")?.[1]);
    expect(await seconds(later)).toBe(300);
    expect(await seconds(soon)).toBeGreaterThan(60);
    expect(await seconds(soon)).toBeLessThanOrEqual(90);
    expect(await seconds(ended)).toBe(30);
    expect(await seconds(missed)).toBe(86_400);
  });

  it.each([
    ["nothing launched", pathOf({ address: `0x${"ee".repeat(20)}` })],
    ["the address is none", "/preview/monad/0x123"],
    ["the chain isn't ours", `/preview/solana/${launched.address}`],
  ])("is a 404 where %s", async (_, path) => {
    const response = await site.get(path);
    expect(response.status).toBe(404);
    expect(cacheOf(response)).toBe("public, max-age=60");
  });

  it("draws any name, quickly, and fetches nothing", async () => {
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    const logged = vi.spyOn(console, "error");
    for (const token of hostile) {
      const start = performance.now();
      const response = await site.get(pathOf(token));
      expect(response.status, token.name.slice(0, 40)).toBe(200);
      expect(await sizeOf(response)).toEqual([1200, 630]);
      expect(performance.now() - start).toBeLessThan(2000);
    }
    expect(fetched).not.toHaveBeenCalled();
    expect(logged).not.toHaveBeenCalled();
    logged.mockRestore();
  });
});

describe("drawing share pictures", () => {
  const drawCard = vi.fn<() => Promise<Uint8Array<ArrayBuffer>>>();
  const failing = at("ff", testDetails({ name: "Fails once" }));
  const tokens = Array.from({ length: 30 }, (_, index) =>
    at(index.toString(16).padStart(2, "0"), testDetails({ score: index })),
  );

  let site: Site;
  beforeAll(async () => {
    vi.doMock("~/server/preview/draw", () => ({ drawCard }));
    site = await startSite({ tokens: [...tokens, failing] });
  });
  afterEach(() => void drawCard.mockReset());
  afterAll(() => {
    vi.doUnmock("~/server/preview/draw");
    stopSite();
  });

  it("happens once for a picture that stays the same", async () => {
    drawCard.mockResolvedValue(new Uint8Array(3));
    const answers = await Promise.all([1, 2, 3].map(() => site.get(pathOf(tokens[0]))));
    await site.get(pathOf(tokens[0]));
    expect(answers.map((answer) => answer.status)).toEqual([200, 200, 200]);
    expect(drawCard).toHaveBeenCalledTimes(1);
  });

  it("goes one at a time, and sends the site's picture when too many wait", async () => {
    let running = 0;
    let most = 0;
    // Nothing is drawn until every request is in: one that finished earlier
    // would free a place, and how many then wait depends on the computer.
    const allIn = Promise.withResolvers<void>();
    // A failure must not leave the queue stuck for the next test.
    onTestFinished(() => allIn.resolve());
    drawCard.mockImplementation(async () => {
      most = Math.max(most, ++running);
      await allIn.promise;
      await new Promise((resolve) => setTimeout(resolve, 2));
      running--;
      return new Uint8Array(3);
    });
    const instead: Response[] = [];
    const answers = tokens.slice(1).map(async (token) => {
      const answer = await site.get(pathOf(token));
      if (answer.status === 302) instead.push(answer);
      return answer.status;
    });
    const tooMany = answers.length - 20;
    await vi.waitFor(() => expect(instead).toHaveLength(tooMany), 5000);
    allIn.resolve();
    const drawn = (await Promise.all(answers)).filter((status) => status === 200);
    expect(drawn).toHaveLength(20);
    expect(instead).toHaveLength(tooMany);
    expect(most).toBe(1);
    expect(instead[0].headers.get("Location")).toBe("/share.jpg");
    expect(cacheOf(instead[0])).toBe("no-store");
  });

  it("sends the site's picture when one fails, and tries again the next time", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    drawCard.mockRejectedValueOnce(new Error("out of memory"));
    drawCard.mockResolvedValue(new Uint8Array(3));
    expect((await site.get(pathOf(failing))).status).toBe(302);
    expect(logged).toHaveBeenCalledOnce();
    expect((await site.get(pathOf(failing))).status).toBe(200);
    logged.mockRestore();
  });
});
