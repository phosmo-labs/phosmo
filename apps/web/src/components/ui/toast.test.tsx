import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { toast, Toaster } from "./toast";

afterEach(() => {
  toast.dismiss();
});

describe("<Toaster />", () => {
  test("shows a toast's title, description and action in a top-layer wrapper", async () => {
    const onUndo = vi.fn();
    render(() => <Toaster />);
    toast.success("Committed 100 MON", {
      description: "Fernweh · 42% funded",
      action: { label: "Undo", onClick: onUndo },
    });
    flush();
    const title = await screen.findByText("Committed 100 MON");
    expect(screen.getByText("Fernweh · 42% funded")).toBeInTheDocument();
    expect(title.closest("[data-sonner-toast]")).toHaveAttribute("data-type", "success");
    expect(title.closest("[popover]")).toHaveAttribute("popover", "manual");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    flush();
    expect(onUndo).toHaveBeenCalled();
  });
});
