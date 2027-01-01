import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import { Pagination } from "./pagination";

const href = (page: number) => `/tokens?page=${page}`;

/** What the row shows on a wide screen or a phone, left to right: the numbers, and "…" for a gap. */
const row = (screenWidth: "wide" | "phone") => {
  const hidden = screenWidth === "wide" ? "min-[30rem]:hidden" : "max-[30rem]:hidden";
  return screen
    .getAllByRole("listitem")
    .slice(1, -1)
    .filter((item) => !item.classList.contains(hidden))
    .map((item) => item.textContent)
    .join(" ");
};

describe("the numbers", () => {
  test.each([
    [1, 2, "1 2", "1 2"],
    [3, 5, "1 2 3 4 5", "1 2 3 4 5"],
    [2, 7, "1 2 3 4 5 6 7", "1 2 3 … 7"],
    [4, 7, "1 2 3 4 5 6 7", "1 … 4 … 7"],
    [1, 12, "1 2 3 4 5 … 12", "1 2 3 … 12"],
    [4, 12, "1 2 3 4 5 … 12", "1 … 4 … 12"],
    [5, 12, "1 … 4 5 6 … 12", "1 … 5 … 12"],
    [12, 12, "1 … 8 9 10 11 12", "1 … 10 11 12"],
  ])("page %i of %i: %s, on a phone %s", (page, pages, wide, phone) => {
    render(() => <Pagination page={page} pages={pages} href={href} />);
    expect(row("wide")).toBe(wide);
    expect(row("phone")).toBe(phone);
  });
});

test("the row follows the page, its gaps too", () => {
  const [page, setPage] = createSignal(1);
  render(() => <Pagination page={page()} pages={12} href={href} />);
  setPage(4);
  flush();
  expect(row("wide")).toBe("1 2 3 4 5 … 12");
  expect(row("phone")).toBe("1 … 4 … 12");
  setPage(11);
  flush();
  expect(row("wide")).toBe("1 … 8 9 10 11 12");
  expect(row("phone")).toBe("1 … 10 11 12");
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
