import { render, screen } from "@solidjs/testing-library";
import { expect, test } from "vite-plus/test";

import { Logo } from "./logo";

test("a second logo reuses the first one's shapes", () => {
  render(() => (
    <>
      <Logo />
      <Logo reuse />
    </>
  ));
  const [drawn, reused] = screen.getAllByRole("link", { name: "Phosmo" });
  expect(drawn?.querySelectorAll("path")).toHaveLength(7);
  expect(reused?.querySelectorAll("path")).toHaveLength(0);

  const target = reused?.querySelector("use")?.getAttribute("href")?.slice(1);
  expect(target).toBeTruthy();
  expect(drawn?.querySelector("g[id]")?.id).toBe(target);
});
