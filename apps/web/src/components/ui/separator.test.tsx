import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { Separator } from "./separator";
import { Skeleton } from "./skeleton";

describe("<Separator />", () => {
  test("is a horizontal separator by default", () => {
    render(() => <Separator />);
    const separator = screen.getByRole("separator");
    expect(separator).toHaveAttribute("data-orientation", "horizontal");
  });

  test("vertical sets aria-orientation", () => {
    render(() => <Separator orientation="vertical" />);
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
  });

  test("decorative is hidden from screen readers", () => {
    render(() => <Separator decorative />);
    expect(screen.queryByRole("separator")).toBeNull();
  });
});

describe("<Skeleton />", () => {
  test("is hidden from screen readers and merges classes", () => {
    const { container } = render(() => <Skeleton class="h-4 w-32" />);
    const skeleton = container.querySelector("[data-slot=skeleton]");
    expect(skeleton).toHaveAttribute("aria-hidden", "true");
    expect(skeleton).toHaveClass("animate-pulse", "h-4", "w-32");
  });
});
