import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { BottomTabBar, BottomTabBarItem } from "./bottom-tab-bar";
import { NavLink } from "./nav-link";
import { Tabs, TabsList, TabsPanel, TabsTab } from "./tabs";

describe("<Tabs />", () => {
  test("a named tab list; arrow keys select the next tab and show its panel", () => {
    render(() => (
      <Tabs defaultValue="presale">
        <TabsList aria-label="Launch type">
          <TabsTab value="presale">Presale</TabsTab>
          <TabsTab value="quick">Quick</TabsTab>
        </TabsList>
        <TabsPanel value="presale">Raising toward a target.</TabsPanel>
        <TabsPanel value="quick">Launches straight away.</TabsPanel>
      </Tabs>
    ));
    expect(screen.getByRole("tablist", { name: "Launch type" })).toBeInTheDocument();
    const presale = screen.getByRole("tab", { name: "Presale" });
    expect(presale).toHaveAttribute("aria-selected", "true");
    presale.focus();
    fireEvent.keyDown(presale, { key: "ArrowRight" });
    flush();
    const quick = screen.getByRole("tab", { name: "Quick" });
    expect(quick).toHaveAttribute("aria-selected", "true");
    expect(quick).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Launches straight away.");
  });

  test("segmented is the same tabs with a filled look", () => {
    render(() => (
      <Tabs defaultValue="presale">
        <TabsList aria-label="Launch type" variant="segmented" size="sm">
          <TabsTab value="presale">Presale</TabsTab>
          <TabsTab value="quick">Quick</TabsTab>
        </TabsList>
      </Tabs>
    ));
    const list = screen.getByRole("tablist", { name: "Launch type" });
    expect(list).toHaveAttribute("data-variant", "segmented");
    expect(screen.getAllByRole("tab")).toHaveLength(2);
  });
});

describe("<NavLink /> and <BottomTabBar />", () => {
  test("plain links the router can mark", () => {
    render(() => <NavLink href="/portfolio">Portfolio</NavLink>);
    const link = screen.getByRole("link", { name: "Portfolio" });
    expect(link).toHaveAttribute("href", "/portfolio");
  });

  test("a named nav of links, with icons hidden from screen readers", () => {
    render(() => (
      <BottomTabBar aria-label="Main">
        <BottomTabBarItem href="/" icon={<svg data-testid="icon" />}>
          Discover
        </BottomTabBarItem>
      </BottomTabBar>
    ));
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toHaveAttribute("data-pinned");
    expect(screen.getByRole("link", { name: "Discover" })).toHaveAttribute("href", "/");
    expect(screen.getByTestId("icon").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  test("not pinned, it sits in place", () => {
    render(() => <BottomTabBar aria-label="Main" pinned={false} />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).not.toHaveAttribute("data-pinned");
    expect(nav).not.toHaveClass("fixed");
  });

  // iPhone Safari tints the strip behind its toolbar from the bar's own
  // background, and skips an element with a backdrop-filter.
  test("blurs on a layer behind its items, never on the nav; solid has no blur", () => {
    render(() => <BottomTabBar aria-label="Main" />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toHaveClass("bg-surface/80", "before:backdrop-blur-(--bar-blur)");
    expect(nav.className).not.toMatch(/(^|\s)backdrop-blur/);

    render(() => <BottomTabBar aria-label="Solid" solid />);
    const solid = screen.getByRole("navigation", { name: "Solid" });
    expect(solid).toHaveAttribute("data-solid");
    expect(solid).toHaveClass("bg-surface");
    expect(solid.className).not.toMatch(/blur|\/80/);
  });
});
