import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { Address, shortenAddress } from "./address";
import { Amount } from "./amount";
import { PriceChange } from "./price";

const address = "0x71c4b2e19f3a8d0c6e55a2b9d1f04e7c3a9a2f00";

describe("<Address />", () => {
  test("cut in the middle, full in the title, with a named copy button", () => {
    render(() => <Address value={address} />);
    expect(screen.getByText("0x71c4…2f00")).toHaveAttribute("title", address);
    const copy = screen.getByRole("button", { name: "Copy address" });
    // The icon says it, so it has no tip.
    expect(copy).not.toHaveAttribute("aria-describedby");
  });

  test("short values stay whole", () => {
    expect(shortenAddress("0x1234")).toBe("0x1234");
  });
});

describe("<Amount /> and <PriceChange />", () => {
  test("an amount keeps the exact value in <data>", () => {
    const { container } = render(() => (
      <Amount value={1_250_999_990_000_000_000_000n} symbol="MON" />
    ));
    const data = container.querySelector("data");
    expect(data).toHaveAttribute("value", "1250.99999");
    expect(data).toHaveTextContent("1,250.9999 MON");
  });

  test("a change says its direction without colour", () => {
    const { container } = render(() => <PriceChange value={-0.031} />);
    const data = container.querySelector("data");
    expect(data).toHaveAttribute("data-direction", "down");
    expect(data).toHaveTextContent("-3.1%");
  });
});
