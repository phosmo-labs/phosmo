import type { StartRequestEvent } from "@solidjs/vite-plugin";
import { createRequestEvent } from "@solidjs/web";
import { describe, expect, it } from "vite-plus/test";

import { securityHeaders } from "./security-headers";

/** Sends one request through the middleware, with `response` as what the app answers. */
async function send(response: Response) {
  const event = createRequestEvent(new Request("https://phosmo.test/")) as StartRequestEvent;
  const seen: StartRequestEvent["nonce"][] = [];
  const { headers } = await securityHeaders(event, async () => {
    // What the render would see.
    seen.push(event.nonce);
    return response;
  });
  return { headers, nonce: seen[0] };
}

const page = () =>
  new Response("<!doctype html>", { headers: { "Content-Type": "text/html; charset=utf-8" } });

const policyOf = (headers: Headers) => headers.get("Content-Security-Policy") ?? "";

describe("securityHeaders", () => {
  it("lets no other site frame a page", async () => {
    const { headers } = await send(page());
    expect(policyOf(headers)).toContain("frame-ancestors 'none'");
  });

  it("allows only inline scripts with the nonce the render got", async () => {
    const { headers, nonce } = await send(page());
    expect(nonce).toEqual({ script: expect.stringMatching(/.{16,}/), style: false });
    const script = typeof nonce === "object" ? nonce?.script : nonce;
    expect(policyOf(headers)).toContain(`script-src 'self' 'nonce-${script}';`);
    expect(policyOf(headers)).not.toMatch(/script-src[^;]*unsafe/);
  });

  it("takes a new nonce for each request", async () => {
    const [a, b] = [await send(page()), await send(page())];
    expect(a.nonce).not.toEqual(b.nonce);
  });

  it("gives an answer that isn't a page only what applies to it", async () => {
    const { headers } = await send(Response.json({ ok: true }));
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.has("Content-Security-Policy")).toBe(false);
  });
});
