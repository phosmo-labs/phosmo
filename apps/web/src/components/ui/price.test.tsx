import { render } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { PriceChange } from "./price";

describe("<PriceChange />", () => {
  test("carries the direction in a sign and an arrow, not colour alone", () => {
    const { container } = render(() => <PriceChange value={0.217} />);
    const change = container.querySelector("data");
    expect(change).toHaveAttribute("data-direction", "up");
    expect(change).toHaveTextContent("+21.7%");
    expect(change?.querySelector("svg")).not.toBeNull();
  });

  test("a triangle points down for a fall and is left out when flat", () => {
    const { container } = render(() => (
      <>
        <PriceChange value={-0.042} icon="triangle" />
        <PriceChange value={0} icon="triangle" />
      </>
    ));
    const [down, flat] = container.querySelectorAll("data");
    expect(down).toHaveAttribute("data-direction", "down");
    expect(down).toHaveTextContent("-4.2%");
    expect(down.querySelector("svg")).toHaveClass("rotate-180");
    expect(flat.querySelector("svg")).toBeNull();
  });
});
