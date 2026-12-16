import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from "vite-plus/test";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "./hover-card";

function scoreCard() {
  render(() => (
    <HoverCard>
      <HoverCardTrigger href="/score">Score 84</HoverCardTrigger>
      <HoverCardContent>
        <p>Rates how safely a launch is set up.</p>
        <a href="/score">How the score works</a>
      </HoverCardContent>
    </HoverCard>
  ));
}

describe("<HoverCard />", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("the trigger stays a link, and resting on it opens the card after the delay", () => {
    scoreCard();
    const link = screen.getByRole("link", { name: "Score 84" });
    expect(link).toHaveAttribute("href", "/score");
    expect(screen.queryByRole("link", { name: "How the score works" })).toBeNull();

    fireEvent.pointerEnter(link, { pointerType: "mouse" });
    flush();
    vi.advanceTimersByTime(399);
    flush();
    expect(screen.queryByRole("link", { name: "How the score works" })).toBeNull();
    vi.advanceTimersByTime(1);
    flush();
    expect(screen.getByRole("link", { name: "How the score works" })).toHaveAttribute(
      "href",
      "/score",
    );
  });

  test("mounts on the client with no Solid diagnostic", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());
    scoreCard();
    flush();
    expect(warn.mock.calls.map(([message]) => String(message))).not.toContainEqual(
      expect.stringMatching(/^\[[A-Z_]+\]/),
    );
  });
});
