import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { toast, Toaster } from "./toast";

afterEach(() => {
  toast.dismiss();
  vi.restoreAllMocks();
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

  // iOS 26 Safari stops the page above its tab bar while anything is in the
  // top layer, so the wrapper is there only while a toast shows.
  test("joins the top layer only while a toast shows", async () => {
    const show = vi.spyOn(HTMLElement.prototype, "showPopover");
    const hide = vi.spyOn(HTMLElement.prototype, "hidePopover");
    render(() => <Toaster />);
    flush();
    expect(show).not.toHaveBeenCalled();

    toast("Committed 100 MON");
    flush();
    await screen.findByText("Committed 100 MON");
    await waitFor(() => expect(show).toHaveBeenCalledTimes(1));
    expect(show.mock.contexts[0]).toHaveAttribute("popover", "manual");
    expect(hide).not.toHaveBeenCalled();

    toast.dismiss();
    flush();
    await waitFor(() => expect(hide).toHaveBeenCalledTimes(1));
    expect(show).toHaveBeenCalledTimes(1);
  });
});
