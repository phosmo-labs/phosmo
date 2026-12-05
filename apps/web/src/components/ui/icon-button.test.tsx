import Copy from "@lucide/solid/icons/copy";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, test, vi } from "vite-plus/test";

import { IconButton } from "./icon-button";

describe("<IconButton />", () => {
  test("is named by its label and keeps the icon out of the name", () => {
    const onClick = vi.fn();
    render(() => (
      <IconButton label="Copy address" variant="ghost" size="sm" onClick={onClick}>
        <Copy />
      </IconButton>
    ));
    const button = screen.getByRole("button", { name: "Copy address" });
    expect(button).toHaveClass("size-8", "px-0");
    expect(button).not.toHaveClass("h-8", "px-3");
    expect(button.querySelector("svg:not([data-slot=spinner])")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
