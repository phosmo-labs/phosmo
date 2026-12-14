import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { launchHref } from "~/lib/token";

import { DiscoverHero } from "./discover-hero";

describe("<DiscoverHero />", () => {
  test("the page's heading and its two ways in", () => {
    render(() => <DiscoverHero exploreHref="#tokens" />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByText("Monad")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Launch a token" })).toHaveAttribute(
      "href",
      launchHref,
    );
    expect(screen.getByRole("link", { name: "Explore tokens" })).toHaveAttribute("href", "#tokens");
  });
});
