import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import type { Token } from "~/lib/token";

import { NOW, spoken, testToken } from "./test-token";
import { TokenCard } from "./token-card";

function card(change: Partial<Token> = {}) {
  const { container } = render(() => <TokenCard token={testToken(change)} />);
  flush();
  return container;
}

describe("<TokenCard />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  test("the name links to the token page; every figure named for screen readers", () => {
    const container = card();
    const link = screen.getByRole("link", { name: /^Fernling/ });
    expect(link).toHaveAttribute("href", "/token/monad/0x5f1e9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8a77aa");
    expect(link).toHaveTextContent("Fernling$FERN");
    const text = spoken(container);
    expect(text).toContain("Score 84 of 100, Strong");
    expect(text).toContain("Market cap 231K MON");
    expect(text).toContain("24h change +21.7%");
    expect(text).toContain("Holders: 2,310");
    expect(text).toContain("Founders: mossy.eth and 1 more");
    expect(text).toContain("Launched 6 days ago");
  });

  test("the picture colour tints the card; without one it comes from the address", () => {
    const tinted = card().querySelector<HTMLElement>(".picture-glow");
    expect(tinted?.style.getPropertyValue("--picture")).toBe("#7fa23c");
    cleanup();
    const fromAddress = card({ color: undefined }).querySelector<HTMLElement>(".picture-glow");
    expect(fromAddress?.style.getPropertyValue("--picture")).toMatch(/^#[\da-f]{6}$/);
  });

  test("without a picture, the ticker's first letter; with one, the image", () => {
    const container = card();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector(".fallback-metal")?.textContent).toBe("F");
    cleanup();
    expect(card({ picture: "/mock-tokens/moss.jpg" }).querySelector("img")).toHaveAttribute(
      "src",
      "/mock-tokens/moss.jpg",
    );
  });

  test("an unnamed lead founder shows as a short address", () => {
    const container = card({
      founders: [{ address: "0x9c04e1b2c3d4e5f60718293a4b5c6d7e8f9071ab", lockDays: 180 }],
    });
    const text = spoken(container);
    expect(text).toContain("Founders: 0x9c04…71ab");
    expect(text).not.toMatch(/and \d+ more/);
  });

  test("the score is a button that leads nowhere itself; its card links to the score page", () => {
    card();
    // jsdom drops the spaces around the number in the accessible name.
    const score = screen.getByRole("button", { name: /^Score ?84 ?of 100, Strong$/ });
    expect(score).not.toHaveAttribute("href");
    expect(screen.queryByRole("link", { name: "How it works" })).toBeNull();
    fireEvent.pointerEnter(score, { pointerType: "mouse" });
    flush();
    vi.advanceTimersByTime(400);
    flush();
    expect(screen.getByRole("link", { name: "How it works" })).toHaveAttribute("href", "/score");
  });

  test("signals: one button of icons, named in short, with every signal in full in its tip", () => {
    card();
    const signals = screen.getByRole("button", {
      name: "Signals: founders locked, countdown, LP support",
    });
    expect(signals).toHaveAccessibleDescription(
      "Founders locked for 60 days or more. Launched after a countdown. LP support: part of the fee goes back into the pool.",
    );
    expect(signals.querySelectorAll("svg")).toHaveLength(3);
    cleanup();
    card({ countdown: false, lpSupport: false, founders: [] });
    expect(screen.queryByRole("button", { name: /^Signals/ })).toBeNull();
  });
});
