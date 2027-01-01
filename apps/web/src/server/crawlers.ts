// Pages stream: the frame goes out at once, and what waits for data follows in
// scripts that put it in place, the page's own title and preview tags included.
// X, Telegram and Discord read the first HTML and run no scripts, so a link to a
// token would show the site's own preview. They get the page once it is whole.

import type { StartMiddleware } from "@solidjs/vite-plugin";

/** Search engines and the services that fetch a link to show it in a post or a chat. */
const crawler =
  /bot\b|crawl|spider|facebookexternalhit|facebot|whatsapp|telegram|discord|slack|linkedin|preview|embed|cardyb|mastodon|vkshare/i;

export const wholePageForCrawlers: StartMiddleware = (event, next) => {
  // The start of it is enough: a browser's is about 150 long.
  const agent = event.request.headers.get("user-agent")?.slice(0, 500) ?? "";
  if (crawler.test(agent)) event.renderMode = "async";
  return next();
};
