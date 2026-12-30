import { render, screen } from "@solidjs/testing-library";
import { describe, expect, it } from "vite-plus/test";

import { Fact, Facts } from "./info-page";

describe("<Fact />", () => {
  it("shows a token's sign after the name, and a note with it, but reads only the words", () => {
    render(() => (
      <Facts>
        <Fact name="Auction launch" sign="auction" note="Coming later">
          Tokens are sold in an auction first.
        </Fact>
        <Fact name="Founder share">Less scores higher.</Fact>
      </Facts>
    ));
    const [auction, share] = screen.getAllByRole("term");
    expect(auction).toHaveTextContent("Auction launch Coming later");
    const sign = auction.querySelector("svg");
    expect(sign).toHaveClass("text-signal-auction");
    expect(sign).toHaveAttribute("aria-hidden", "true");
    expect(auction.firstChild?.textContent).toBe("Auction launch");
    expect(share.querySelector("svg")).toBeNull();
  });
});
