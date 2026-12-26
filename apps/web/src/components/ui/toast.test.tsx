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

  test("clears a bar at the bottom at any width, not only Sonner's mobile one", async () => {
    render(() => <Toaster />);
    toast("Token address copied");
    flush();
    const title = await screen.findByText("Token address copied");
    const style = title.closest<HTMLElement>("[data-sonner-toaster]")?.style;
    for (const offset of ["--offset-bottom", "--mobile-offset-bottom"]) {
      expect(style?.getPropertyValue(offset)).toContain("var(--bottom-bar-offset, 0px)");
    }
  });

  // iOS 26 Safari stops the page above its tab bar while anything is in the
  // top layer, so the wrapper joins it only to stay above another popup there.
  // jsdom's popovers never match :popover-open, so that query is stubbed.
  function setup() {
    const show = vi.spyOn(HTMLElement.prototype, "showPopover");
    const hide = vi.spyOn(HTMLElement.prototype, "hidePopover");
    const popups: Element[] = [];
    const query = document.querySelectorAll.bind(document);
    vi.spyOn(document, "querySelectorAll").mockImplementation(((selector: string) =>
      selector === ":popover-open, :modal" ? popups : query(selector)) as typeof query);
    render(() => (
      <>
        <Toaster />
        <div data-testid="popup" />
      </>
    ));
    flush();
    const popup = screen.getByTestId("popup");
    const toggle = (open: boolean) => {
      popups.splice(0, popups.length, ...(open ? [popup] : []));
      popup.dispatchEvent(new Event("toggle"));
    };
    return { show, hide, toggle, popups };
  }

  async function showToast() {
    toast("Committed 100 MON");
    flush();
    await screen.findByText("Committed 100 MON");
  }

  test("keeps a toast in the page while no other popup is in the top layer", async () => {
    const { show } = setup();
    await showToast();
    expect(show).not.toHaveBeenCalled();
  });

  test("joins the top layer while a toast shows over another popup", async () => {
    const { show, hide, toggle } = setup();
    toggle(true);
    expect(show).not.toHaveBeenCalled();
    await showToast();
    await waitFor(() => expect(show).toHaveBeenCalledTimes(1));
    expect(show.mock.contexts[0]).toHaveAttribute("popover", "manual");

    toast.dismiss();
    flush();
    await waitFor(() => expect(hide).toHaveBeenCalledTimes(1));
  });

  test("follows a popup that opens and closes while a toast shows", async () => {
    const { show, hide, toggle } = setup();
    await showToast();
    toggle(true);
    expect(show).toHaveBeenCalledTimes(1);
    toggle(false);
    expect(hide).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Committed 100 MON")).toBeInTheDocument();
  });

  // ui-sdk takes a closed popup out of the page, and a popover removed while
  // open closes without a toggle event.
  test("leaves the top layer when the popup leaves the page", async () => {
    const { show, hide, toggle, popups } = setup();
    await showToast();
    toggle(true);
    expect(show).toHaveBeenCalledTimes(1);
    const [popup] = popups.splice(0);
    popup.remove();
    await waitFor(() => expect(hide).toHaveBeenCalledTimes(1));
  });

  // iOS 26 Safari keeps the band after a popover leaves the top layer, until
  // the element leaves the page.
  test("steps out of the page and back once its last toast after the top layer goes", async () => {
    const { toggle } = setup();
    await showToast();
    const wrapper = screen.getByText("Committed 100 MON").closest<HTMLElement>("[popover]")!;
    const parent = wrapper.parentNode;
    const stepOut = vi.spyOn(wrapper, "replaceWith");
    toggle(true);
    toggle(false);
    expect(stepOut).not.toHaveBeenCalled();

    toast.dismiss();
    flush();
    await waitFor(() => expect(stepOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(wrapper.parentNode).toBe(parent));
  });

  test("stays in the page when it never joined the top layer", async () => {
    setup();
    await showToast();
    const wrapper = screen.getByText("Committed 100 MON").closest<HTMLElement>("[popover]")!;
    const stepOut = vi.spyOn(wrapper, "replaceWith");
    toast.dismiss();
    flush();
    await waitFor(() => expect(wrapper.querySelector("[data-sonner-toaster]")).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(stepOut).not.toHaveBeenCalled();
  });
});
