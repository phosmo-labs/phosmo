import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { NetworkMonad } from "./web3-icons";

describe("web3 icons", () => {
  test("branded renders an image named by its label", () => {
    render(() => <NetworkMonad label="Monad" />);
    const icon = screen.getByRole("img", { name: "Monad" });
    expect(icon.tagName).toBe("IMG");
    expect(icon.getAttribute("src")).toMatch(/^data:image\/svg\+xml,%3Csvg/);
  });

  test("mono paints through a mask and can be named", () => {
    render(() => <NetworkMonad variant="mono" label="Monad" class="size-8" />);
    const icon = screen.getByRole("img", { name: "Monad" });
    expect(icon.tagName).toBe("SPAN");
    expect(icon).toHaveClass("bg-current", "size-8");
    expect(icon.style.getPropertyValue("mask-image")).toMatch(/^url\("data:image\/svg\+xml/);
  });

  test("without a label it is decorative", () => {
    const { container } = render(() => <NetworkMonad />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  test("variant is typed to what the logo ships", () => {
    // @ts-expect-error Monad ships no background variant.
    render(() => <NetworkMonad variant="background" label="Monad" />);
    expect(screen.getByRole("img", { name: "Monad" }).tagName).toBe("IMG");
  });
});
