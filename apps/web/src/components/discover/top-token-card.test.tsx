import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { spoken, testToken } from "./test-token";
import { TopTokenCard } from "./top-token-card";

describe("<TopTokenCard />", () => {
  test("less than a grid card: the bare 24h volume, compact holders, the founders", () => {
    const { container } = render(() => <TopTokenCard token={testToken()} />);
    expect(screen.getByRole("link", { name: /^Fernling/ })).toHaveAttribute(
      "href",
      "/token/monad/0x5f1e9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8a77aa",
    );
    const text = spoken(container);
    expect(text).toContain("24h volume 48.2K MON");
    expect(text).toContain("Holders: 2.3K");
    expect(text).toContain("Founders: mossy.eth and 1 more");
    expect(text).not.toContain("Market cap");
  });
});
