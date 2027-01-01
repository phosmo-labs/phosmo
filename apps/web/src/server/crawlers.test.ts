import type { StartRequestEvent } from "@solidjs/vite-plugin";
import { createRequestEvent } from "@solidjs/web";
import { describe, expect, it } from "vite-plus/test";

import { wholePageForCrawlers } from "./crawlers";

async function renderModeFor(agent?: string) {
  const request = new Request("https://phosmo.test/", {
    headers: agent === undefined ? {} : { "User-Agent": agent },
  });
  const event = createRequestEvent(request) as StartRequestEvent;
  await wholePageForCrawlers(event, async () => new Response());
  return event.renderMode;
}

describe("wholePageForCrawlers", () => {
  it.each([
    "Twitterbot/1.0",
    "TelegramBot (like TwitterBot)",
    "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "WhatsApp/2.23.20.0",
    "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
    "LinkedInBot/1.0 (compatible; Mozilla/5.0)",
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    // Messages on iPhone and Mac.
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
  ])("renders the whole page before it answers %s", async (agent) => {
    expect(await renderModeFor(agent)).toBe("async");
  });

  it.each([
    "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
    "",
    undefined,
  ])("streams to %s", async (agent) => {
    expect(await renderModeFor(agent)).toBeUndefined();
  });
});
