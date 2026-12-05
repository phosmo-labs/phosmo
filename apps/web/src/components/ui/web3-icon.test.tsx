import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { networkMonad } from "./icons";
import { Web3Icon } from "./web3-icon";

describe("<Web3Icon />", () => {
  test("renders the logo as an image named by its label", () => {
    render(() => <Web3Icon svg={networkMonad} label="Monad" />);
    const icon = screen.getByRole("img", { name: "Monad" });
    expect(icon.getAttribute("src")).toMatch(/^data:image\/svg\+xml,%3Csvg/);
  });

  test("without a label it is decorative", () => {
    const { container } = render(() => <Web3Icon svg={networkMonad} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });
});
