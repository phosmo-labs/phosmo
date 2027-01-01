import { render, screen } from "@solidjs/testing-library";
import { expect, test } from "vite-plus/test";

import lockupSource from "~/brand/lockup.svg?raw";

import { Logo } from "./logo";

test("references the external lockup SVG instead of inlining paths", () => {
  render(() => <Logo />);
  const link = screen.getByRole("link", { name: "Phosmo" });
  const uses = link.querySelectorAll("use");
  expect(uses).toHaveLength(1);
  expect(uses[0]?.getAttribute("href")).toMatch(/#lockup$/);
  expect(lockupSource).toContain('id="lockup"');
  expect(link.querySelectorAll("path")).toHaveLength(0);
});
