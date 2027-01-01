import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";

import {
  testAuctionDetails,
  testDetails,
  testMissedDetails,
} from "~/components/token/test-details";
import { type PageToken, tokenHref } from "~/lib/token";

import { HOST, type Site, startSite, stopSite } from "./test-site";

// The preview tags in the HTML the server sends, which is all that the sites
// showing a link read: they run no scripts.

const ORIGIN = "https://phosmo.test";

/** The token at an address of its own, as the mock ones have none of these. */
function at<T extends PageToken>(pair: string, token: T): T {
  const address = `0x${pair.repeat(20)}`;
  return { ...token, address, id: `monad-${address}` };
}

const launched = at("e1", testDetails({ name: "Fernling", ticker: "FERN", score: 84 }));
const auction = at(
  "e2",
  testAuctionDetails({
    name: "Tidepool",
    score: 71,
    launchesAt: new Date(Date.now() + 60 * 60_000).toISOString(),
  }),
);
const missed = at("e3", testMissedDetails({ name: "Rockrose" }));
const hostile = at(
  "e4",
  testDetails({
    name: `"><script>alert(1)</script><meta property="og:image" content="https://evil.example/x.png">`,
    ticker: "$&'</title>",
  }),
);

const decode = (text: string) =>
  text.replace(/&(quot|lt|gt|amp|#39);/g, (_, name: string) => {
    return { quot: '"', lt: "<", gt: ">", amp: "&", "#39": "'" }[name] ?? "";
  });

/** The tags of a page's `<head>` by name. Fails when one is there twice. */
function tagsOf(html: string): Record<string, string> {
  const head = html.slice(0, html.indexOf("</head>"));
  const found = [
    ...[...head.matchAll(/<title[^>]*>([^<]*)<\/title>/g)].map(([, text]) => ["title", text]),
    ...[...head.matchAll(/<meta (?:name|property)="([^"]*)" content="([^"]*)"/g)].map(
      ([, name, content]) => [name, content],
    ),
  ];
  const names = found.map(([name]) => name);
  expect(names).toEqual([...new Set(names)]);
  return Object.fromEntries(found.map(([name, content]) => [name, decode(content)]));
}

const tagsAt = async (site: Site, path: string) => tagsOf(await (await site.get(path)).text());

describe("link previews", () => {
  let site: Site;
  beforeAll(async () => {
    site = await startSite({ origin: ORIGIN, tokens: [launched, auction, missed, hostile] });
  });
  afterAll(stopSite);

  it("show the site's name, text and picture on the home page", async () => {
    const tags = await tagsAt(site, "/");
    expect(tags).toMatchObject({
      title: expect.stringContaining("Phosmo"),
      "og:title": tags.title,
      "og:description": tags.description,
      "og:type": "website",
      "og:site_name": "Phosmo",
      "og:url": `${ORIGIN}/`,
      "og:image": `${ORIGIN}/share.jpg`,
      "og:image:width": "1280",
      "og:image:height": "640",
      "og:image:alt": "The Phosmo logo",
      "twitter:card": "summary_large_image",
    });
  });

  it.each([
    "/fees",
    "/how-it-works",
    "/score",
    "/terms",
    "/create",
    "/portfolio",
    "/tokens",
    "/auctions",
  ])("show the title and text of %s, each tag once", async (path) => {
    const [home, tags] = [await tagsAt(site, "/"), await tagsAt(site, path)];
    expect(tags.title).toMatch(/^.+ - Phosmo$/);
    expect(tags.title).not.toBe(home.title);
    expect(tags["og:title"]).toBe(tags.title);
    expect(tags["og:description"]).toBe(tags.description);
    expect(tags["og:url"]).toBe(ORIGIN + path);
    expect(tags["og:image"]).toBe(`${ORIGIN}/share.jpg`);
  });

  it.each([
    ["a launched token", launched, "launched-84", "Score 84 of 100."],
    ["an auction", auction, "auction-71", /Its auction ends .+ UTC\. Score so far 71 of 100\./],
    ["a token that missed its minimum", missed, "missed", "It didn't launch."],
  ] as const)("show the picture of %s", async (_, token, version, says) => {
    const tags = await tagsAt(site, tokenHref(token));
    expect(tags["og:title"]).toContain(token.name);
    expect(tags["og:title"]).toBe(tags.title);
    expect(tags["og:description"]).toBe(tags.description);
    expect(tags["og:image"]).toBe(`${ORIGIN}/preview/monad/${token.address}?v=${version}`);
    expect(tags["og:image:width"]).toBe("1200");
    expect(tags["og:image:height"]).toBe("630");
    expect(tags["og:image:alt"]).toMatch(says);

    const picture = await site.get(tags["og:image"].slice(ORIGIN.length));
    expect(picture.status).toBe(200);
    expect(picture.headers.get("Content-Type")).toBe("image/jpeg");
  });

  it("keep a name of markup as text", async () => {
    const html = await (await site.get(tokenHref(hostile))).text();
    expect(html).not.toContain("<script>alert(1)");
    const tags = tagsOf(html);
    expect(tags["og:title"]).toContain(hostile.name);
    expect(tags["og:image"]).toMatch(`${ORIGIN}/preview/monad/`);
  });

  it("show no text from a link's search", async () => {
    const tags = await tagsAt(site, "/tokens?q=Free+tokens+at+evil.example");
    expect(tags.title).toContain("evil.example");
    const preview = Object.entries(tags).filter(([name]) => name.startsWith("og:"));
    expect(preview.join()).not.toContain("evil.example");
    expect(tags["og:title"]).toBe("All tokens - Phosmo");
    expect(tags["og:url"]).toBe(`${ORIGIN}/tokens`);
  });

  it("answer 404 with the site's picture where no token is", async () => {
    const response = await site.get(`/token/monad/0x${"e9".repeat(20)}`);
    expect(response.status).toBe(404);
    const tags = tagsOf(await response.text());
    expect(tags["og:title"]).toBe("No token at this address - Phosmo");
    expect(tags["og:image"]).toBe(`${ORIGIN}/share.jpg`);
  });

  it("take no address from the request", async () => {
    const response = await site.get("/fees", {
      Host: HOST,
      "X-Forwarded-Host": HOST,
      Forwarded: `host=${HOST}`,
    });
    expect(Object.values(tagsOf(await response.text())).join()).not.toContain(HOST);
  });
});

describe("link previews without the site's origin", () => {
  let site: Site;
  beforeAll(async () => {
    site = await startSite({ tokens: [launched] });
  });
  afterAll(stopSite);

  it.each(["/", tokenHref(launched)])("have the text of %s and no address", async (path) => {
    const tags = await tagsAt(site, path);
    expect(tags["og:title"]).toBe(tags.title);
    expect(tags["og:description"]).toBe(tags.description);
    expect(Object.keys(tags).filter((name) => /image|url|twitter/.test(name))).toEqual([]);
    expect(Object.values(tags).join()).not.toContain(HOST);
  });
});
