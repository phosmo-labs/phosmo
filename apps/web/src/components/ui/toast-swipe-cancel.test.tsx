import { fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { toast, Toaster } from "./toast";

afterEach(() => {
  toast.dismiss();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("endCancelledSwipes", () => {
  // solid-sonner listens for pointerup only; a swipe the browser cancels
  // would leave the toast on the screen for good.
  test.each([
    { swipe: 100, closes: true },
    { swipe: 10, closes: false },
  ])("ends a swipe the browser cancels like a lift ($swipe px)", async ({ swipe, closes }) => {
    vi.spyOn(HTMLElement.prototype, "setPointerCapture").mockImplementation(() => {});
    render(() => <Toaster />);
    toast("Committed 100 MON", { duration: Number.POSITIVE_INFINITY });
    flush();
    const item = (await screen.findByText("Committed 100 MON")).closest("[data-sonner-toast]")!;
    const pointer = { pointerId: 1, pointerType: "touch", button: 0 };
    // Slow, so only the distance decides whether it's swiped away.
    vi.useFakeTimers({ toFake: ["Date"] });
    fireEvent.pointerDown(item, { ...pointer, clientX: 0, clientY: 0 });
    vi.setSystemTime(Date.now() + 1000);
    fireEvent.pointerMove(item, { ...pointer, clientX: swipe, clientY: 0 });
    fireEvent.pointerCancel(item, pointer);
    flush();
    expect(item).toHaveAttribute("data-swiping", closes ? "true" : "false");
    expect(item).toHaveAttribute("data-swipe-out", String(closes));
    if (closes) await waitFor(() => expect(item).not.toBeInTheDocument());
  });
});
