import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import { Pagination } from "./pagination";

const href = (page: number) => `/tokens?page=${page}`;

/** What the row shows, left to right: the numbers, and "…" for a gap. */
const row = () =>
  screen
    .getAllByRole("listitem")
    .slice(2, -1)
    .map((item) => item.textContent)
    .join(" ");

describe("the numbers", () => {
  test.each([
    [1, 2, "1 2"],
    [3, 7, "1 2 3 4 5 6 7"],
    [1, 12, "1 2 3 4 5 … 12"],
    [5, 12, "1 … 4 5 6 … 12"],
    [8, 12, "1 … 7 8 9 … 12"],
    [12, 12, "1 … 8 9 10 11 12"],
  ])("page %i of %i: %s", (page, pages, numbers) => {
    render(() => <Pagination page={page} pages={pages} href={href} />);
    expect(row()).toBe(numbers);
  });
});

describe("<Pagination />", () => {
  test("every page is a link, and the ones beside this one are at its ends", () => {
    render(() => <Pagination page={2} pages={5} href={href} />);
    expect(screen.getByRole("navigation", { name: "Pages" })).toBeInTheDocument();
    for (const page of [1, 2, 3, 4, 5]) {
      expect(screen.getByRole("link", { name: `Page ${page}` })).toHaveAttribute(
        "href",
        href(page),
      );
    }
    expect(screen.getByRole("link", { name: "Previous page" })).toHaveAttribute("href", href(1));
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute("href", href(3));
    expect(screen.getByText("Page 2 of 5")).toBeInTheDocument();
    expect(screen.getByRole("link", { current: "page" })).toHaveAccessibleName("Page 2");
  });

  test("a step that leads nowhere stays, turned off, and comes back", () => {
    const [page, setPage] = createSignal(1);
    render(() => <Pagination page={page()} pages={3} href={href} />);
    const previous = screen.getByRole("link", { name: "Previous page" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(previous).not.toHaveAttribute("href");
    setPage(3);
    flush();
    expect(previous).toHaveAttribute("href", href(2));
    expect(screen.getByRole("link", { name: "Next page" })).not.toHaveAttribute("href");
  });

  test("a click is passed on, for the focus", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    render(() => <Pagination page={1} pages={3} href={href} onClick={onClick} />);
    fireEvent.click(screen.getByRole("link", { name: "Page 2" }));
    fireEvent.click(screen.getByRole("link", { name: "Next page" }));
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});
