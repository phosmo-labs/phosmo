// The whole server for a test: the middleware, the routes and the pages, as a
// request meets them.

/// <reference types="@solidjs/vite-plugin/virtual-modules" />

import { vi } from "vite-plus/test";

import type { PageToken } from "~/lib/token";

type Setup = {
  /** `VITE_SITE_ORIGIN`. */
  origin?: string;
  /** Tokens it has besides the mock ones. */
  tokens?: PageToken[];
};

export type Site = {
  get: (path: string, headers?: Record<string, string>) => Promise<Response>;
};

/** What reads a link for a preview, by its `User-Agent`. */
const CRAWLER = "Twitterbot/1.0";

/** Where the requests go, as their `Host` says: nothing in an answer may take it over. */
export const HOST = "host-header.example";

/** Starts one, its modules loaded anew. Call `stopSite` after the last test. */
export async function startSite({ origin, tokens = [] }: Setup = {}): Promise<Site> {
  vi.resetModules();
  vi.doMock("virtual:solid-env/client", () => ({
    env: { VITE_APP_NAME: "Phosmo", VITE_FEATURE_AUCTIONS: true, VITE_SITE_ORIGIN: origin },
  }));
  vi.doMock("~/server/tokens-mock", async (original) => {
    const real = await original<typeof import("~/server/tokens-mock")>();
    return {
      ...real,
      // Later than the first bytes of a page, as a database answers.
      tokenDetails: async (id: string) => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        return (
          tokens.find((token) => token.id === id) ??
          real.tokenDetails(id) ??
          real.auctionDetails(id) ??
          real.missedDetails(id)
        );
      },
    };
  });
  const { handleRequest } = await import("virtual:solid-ssr-handler");
  return {
    get: (path, headers) =>
      handleRequest(
        new Request(`https://${HOST}${path}`, {
          headers: { Accept: "text/html", "User-Agent": CRAWLER, ...headers },
        }),
      ),
  };
}

/** Test files share their modules (`isolate: false`): the next one gets the real ones. */
export function stopSite() {
  vi.doUnmock("virtual:solid-env/client");
  vi.doUnmock("~/server/tokens-mock");
  vi.resetModules();
}
