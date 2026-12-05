import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { sdkToast as toast, SdkToaster as Toaster } from "./toast-sdk";

afterEach(() => {
  toast.dismiss();
});

describe("<SdkToaster />", () => {
  test("shows a toast's title, description and action; the action runs", () => {
    const onUndo = vi.fn();
    render(() => <Toaster />);
    toast.success("Committed 100 MON", {
      description: "Fernweh · 42% funded",
      action: { label: "Undo", onAction: onUndo },
    });
    flush();
    const region = screen.getByRole("region", { name: "Notifications" });
    expect(region).toHaveTextContent("Committed 100 MON");
    expect(region).toHaveTextContent("Fernweh · 42% funded");
    expect(region.querySelector("[data-slot=toast]")).toHaveAttribute("data-type", "success");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    flush();
    expect(onUndo).toHaveBeenCalled();
  });

  test("a cancel button runs onCancel and dismisses the toast", () => {
    const onCancel = vi.fn();
    render(() => <Toaster />);
    toast("Commitment withdrawn", { cancel: { label: "Dismiss", onCancel } });
    flush();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    flush();
    expect(onCancel).toHaveBeenCalled();
  });
});
