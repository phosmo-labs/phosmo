import type { StartRequestEvent } from "@solidjs/vite-plugin";
import { createRequestEvent } from "@solidjs/web";
import { describe, expect, it } from "vite-plus/test";

import { singleSlashes } from "./single-slashes";

/** Where a request for this path ends up: redirected, or at the page. */
async function ask(path: string) {
  const request = new Request(`https://phosmo.test${path}`);
  const event = createRequestEvent(request) as StartRequestEvent;
  const response = await singleSlashes(event, async () => new Response("page"));
  return { status: response.status, location: response.headers.get("Location") };
}

describe("singleSlashes", () => {
  it.each(["/", "/tokens?q=a//b", "/token/monad/0x0b9c"])("lets %s through", async (path) => {
    expect(await ask(path)).toEqual({ status: 200, location: null });
  });

  it.each([
    ["//example.com/", "/example.com/"],
    ["/\\example.com/", "/example.com/"],
    ["/tokens//?q=fern", "/tokens/?q=fern"],
    [`/a${"/".repeat(16_000)}b`, "/a/b"],
  ])("sends %s to a path on this site", async (path, location) => {
    expect(await ask(path)).toEqual({ status: 308, location });
  });
});
