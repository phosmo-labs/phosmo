// What a shared link shows on X, Telegram or Discord: the picture's address and
// size, and what it says for someone who can't see it. The tags are in
// components/app/page-meta.tsx, a token's picture is drawn in src/server/preview/.

import { env } from "virtual:solid-env/client";

import { formatUtc } from "~/lib/format";
import type { PageToken } from "~/lib/token";

export type PreviewPicture = {
  /** Its path on this site. */
  path: string;
  width: number;
  height: number;
  alt: string;
};

/** Every page's picture, unless it has one of its own. */
export const sitePicture = {
  path: "/share.jpg",
  width: 1280,
  height: 640,
  alt: "The Phosmo logo",
} satisfies PreviewPicture;

/** What a token's picture measures: the size every site asks for. */
export const PREVIEW_SIZE = { width: 1200, height: 630 };

/**
 * A path as the whole address a preview needs, or nothing while the site's
 * origin isn't set (`VITE_SITE_ORIGIN`). It never comes from the request: its
 * `Host` header is whatever the sender wrote, and would put another site's
 * address into our tags.
 */
export function wholeUrl(path: string, origin = env.VITE_SITE_ORIGIN): string | undefined {
  return origin && new URL(origin + path).href;
}

/** A token's picture, drawn by routes/preview/[chain]/[address].ts. */
export function tokenPicture(token: PageToken): PreviewPicture {
  return {
    // `v` changes with what the picture shows, so a copy someone kept of the
    // auction's picture isn't shown for the launched token.
    path: `/preview/${token.chain}/${token.address}?v=${token.state}${token.state === "missed" ? "" : `-${token.score}`}`,
    ...PREVIEW_SIZE,
    alt: `${token.name} ($${token.ticker}) on Phosmo. ${says(token)}`,
  };
}

function says(token: PageToken): string {
  switch (token.state) {
    case "launched":
      return `Score ${token.score} of 100.`;
    case "auction":
      return `Its auction ends ${formatUtc(new Date(token.launchesAt))}. Score so far ${token.score} of 100.`;
    case "missed":
      return "It didn't launch.";
  }
}
