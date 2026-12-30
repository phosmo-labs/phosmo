import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vite-plus/test";

import { founderTone, SplitBar, SplitSwatch } from "./split-bar";

describe("SplitBar", () => {
  it("draws each part as wide as its share, in the colour of what it is", () => {
    const { container } = render(() => (
      <SplitBar
        parts={[
          { share: 0.4, tone: "pool" },
          { share: 0.6, tone: "rest" },
        ]}
      />
    ));
    const [pool, rest] = container.querySelectorAll<HTMLElement>("[aria-hidden] > span");
    expect(pool).toHaveClass("bg-split-pool");
    expect(pool.style.flexGrow).toBe("0.4");
    expect(rest).toHaveClass("bg-split-rest");
    expect(rest.style.flexGrow).toBe("0.6");
  });

  it("has the same colour beside a part's name", () => {
    const { container } = render(() => <SplitSwatch tone="wallet" />);
    expect(container.firstElementChild).toHaveClass("bg-split-wallet");
  });

  it("never gives two founders side by side the same shade", () => {
    const tones = Array.from({ length: 5 }, (_, i) => founderTone(i));
    expect(tones.slice(1).every((tone, i) => tone !== tones[i])).toBe(true);
  });
});
