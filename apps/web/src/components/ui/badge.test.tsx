import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { Badge } from "./badge";
import { ChainBadge } from "./chain-badge";

describe("<Badge />", () => {
  test("renders its text with a variant", () => {
    render(() => <Badge variant="success">Launched</Badge>);
    const badge = screen.getByText("Launched");
    expect(badge).toHaveAttribute("data-variant", "success");
    expect(badge).toHaveClass("bg-success-subtle", "text-success");
  });
});

describe("<ChainBadge />", () => {
  test("shows the chain's logo, decorative, and its name", () => {
    render(() => <ChainBadge chain="monad" />);
    const badge = screen.getByText("Monad");
    expect(badge).toHaveAttribute("data-chain", "monad");
    expect(badge.querySelector("img")).toHaveAttribute("alt", "");
  });

  test("iconOnly names the logo instead", () => {
    render(() => <ChainBadge chain="monad" iconOnly />);
    expect(screen.queryByText("Monad")).toBeNull();
    expect(screen.getByRole("img", { name: "Monad" })).toBeInTheDocument();
  });
});
