import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vite-plus/test";

import { MAX_FEE_WALLETS } from "~/lib/launch-rules";

import { SplitBar, SplitSwatch } from "./split-bar";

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
    const { container } = render(() => <SplitSwatch tone="founders" />);
    expect(container.firstElementChild).toHaveClass("bg-split-person-1");
  });

  it("never shows one colour twice, however many people share", () => {
    const people = Array.from({ length: MAX_FEE_WALLETS }, (_, tone) => ({ share: 1, tone }));
    const { container } = render(() => (
      <SplitBar parts={[{ share: 1, tone: "pool" }, ...people, { share: 1, tone: "rest" }]} />
    ));
    const colours = [...container.querySelectorAll("[aria-hidden] > span")].map(
      (part) => /bg-split-[\w-]+/.exec(part.className)?.[0],
    );
    expect(colours).not.toContain(undefined);
    expect(new Set(colours).size).toBe(MAX_FEE_WALLETS + 2);
  });
});
