import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { spoken, testToken } from "./test-token";
import { TopTokenCard } from "./top-token-card";

describe("<TopTokenCard />", () => {
  test("less than a grid card: the bare 24h volume, compact holders, the founders", () => {
    const { container } = render(() => <TopTokenCard token={testToken()} />);
    expect(screen.getByRole("link", { name: /^Fernling/ })).toHaveAttribute(
      "href",
      "/token/monad-0xabc",
    );
    const text = spoken(container);
    expect(text).toContain("24h volume 48.2K MON");
    expect(text).toContain("Holders: 2.3K");
    expect(text).toContain("Founders: mossy.eth and 1 more");
    expect(text).not.toContain("Market cap");
  });
});
