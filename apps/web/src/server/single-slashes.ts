// No page has two slashes in a row in its path, and such a path does harm: as
// a link, "//name" leads to another site, and the router's link marking takes
// a tenth of a second on a path with thousands of slashes.

import type { StartMiddleware } from "@solidjs/vite-plugin";

/** Sends a path with repeated slashes to the same one with single slashes. */
export const singleSlashes: StartMiddleware = async (event, next) => {
  const { pathname, search } = new URL(event.request.url);
  if (!pathname.includes("//")) return next();
  const Location = pathname.replace(/\/{2,}/g, "/") + search;
  return new Response(null, { status: 308, headers: { Location } });
};
