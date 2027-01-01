import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "./menu";

describe("<Menu />", () => {
  test("an item runs onAction with its value and closes the menu", () => {
    const onAction = vi.fn();
    render(() => (
      <Menu onAction={onAction}>
        <MenuTrigger>Wallet</MenuTrigger>
        <MenuContent>
          <MenuItem value="copy">Copy address</MenuItem>
          <MenuItem value="disconnect" destructive>
            Disconnect
          </MenuItem>
        </MenuContent>
      </Menu>
    ));
    const trigger = screen.getByRole("button", { name: "Wallet" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    // It stays in place when pressed: it would sink on some presses only.
    expect(trigger).toHaveAttribute("data-press", "still");
    fireEvent.click(trigger);
    flush();
    const disconnect = screen.getByRole("menuitem", { name: "Disconnect" });
    expect(disconnect).toHaveAttribute("data-destructive");
    expect(screen.getByRole("menuitem", { name: "Copy address" })).not.toHaveAttribute(
      "data-destructive",
    );
    fireEvent.click(disconnect);
    flush();
    expect(onAction).toHaveBeenCalledWith("disconnect", expect.anything());
    expect(screen.queryByRole("menu")).toBeNull();
  });

  test("checkbox and radio items keep the menu open and report their state", async () => {
    const [shown, setShown] = createSignal(["monad"]);
    const onSort = vi.fn();
    render(() => (
      <Menu>
        <MenuTrigger>Filter</MenuTrigger>
        <MenuContent>
          <MenuGroup>
            <MenuLabel>Networks</MenuLabel>
            <MenuCheckboxItem
              value="base"
              checked={shown().includes("base")}
              onCheckedChange={(checked) =>
                setShown((list) => (checked ? [...list, "base"] : list))
              }
            >
              Base
            </MenuCheckboxItem>
          </MenuGroup>
          <MenuRadioGroup defaultValue="trending" onValueChange={onSort}>
            <MenuLabel>Sort by</MenuLabel>
            <MenuRadioItem value="trending">Trending</MenuRadioItem>
            <MenuRadioItem value="newest">Newest</MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
    ));
    fireEvent.click(screen.getByRole("button", { name: "Filter" }));
    flush();
    // ui-sdk links the label after it mounts.
    expect(await screen.findByRole("group", { name: "Networks" })).toBeInTheDocument();
    const base = screen.getByRole("menuitemcheckbox", { name: "Base" });
    expect(base).toHaveAttribute("aria-checked", "false");
    fireEvent.click(base);
    flush();
    expect(shown()).toEqual(["monad", "base"]);
    expect(base).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Newest" }));
    flush();
    expect(onSort).toHaveBeenCalledWith("newest", expect.anything());
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });
});
