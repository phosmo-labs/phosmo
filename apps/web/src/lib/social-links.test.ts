import { describe, expect, it } from "vite-plus/test";

import { toLink } from "./social-links";

describe("toLink", () => {
  it.each(["@pocketcomet", "pocketcomet", " x.com/pocketcomet ", "https://x.com/pocketcomet/"])(
    "reads the X account in %s",
    (text) => expect(toLink("x", text)).toBe("https://x.com/pocketcomet"),
  );

  it("takes the old address, and drops what a shared link carries", () => {
    expect(toLink("x", "https://www.twitter.com/pocketcomet?s=21")).toBe(
      "https://x.com/pocketcomet",
    );
  });

  it("takes an X community", () => {
    expect(toLink("x", "x.com/i/communities/1234567890")).toBe(
      "https://x.com/i/communities/1234567890",
    );
  });

  it.each([
    "pocketcomet.fun",
    "x.com",
    "x.com/pocketcomet/status/1",
    "@a_name_that_is_too_long",
    "https://x.com.example.com/pocketcomet",
    "https://x.com@example.com/pocketcomet",
  ])("finds no X account in %s", (text) => expect(toLink("x", text)).toBeUndefined());

  it.each([
    ["t.me/pocketcomet", "https://t.me/pocketcomet"],
    ["@pocketcomet", "https://t.me/pocketcomet"],
    ["https://t.me/+AbCdEf123456", "https://t.me/+AbCdEf123456"],
  ])("reads the Telegram link in %s", (text, link) => expect(toLink("telegram", text)).toBe(link));

  it("finds no Telegram link on another site", () => {
    expect(toLink("telegram", "example.com/pocketcomet")).toBeUndefined();
  });

  it.each([
    ["pocketcomet.fun", "https://pocketcomet.fun/"],
    ["http://pocketcomet.fun/about", "http://pocketcomet.fun/about"],
  ])("reads the website in %s", (text, link) => expect(toLink("website", text)).toBe(link));

  it.each([
    "javascript:alert(1)",
    "data:text/html,hi",
    "localhost:3000",
    "pocketcomet",
    "two words.com",
    "https://phosmo.example@evil.example/",
    "example.",
    "",
  ])("finds no website in %j", (text) => expect(toLink("website", text)).toBeUndefined());
});
