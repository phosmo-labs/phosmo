import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { Address, copyToClipboard, shortenAddress } from "./address";
import { Amount } from "./amount";
import { PriceChange } from "./price";
import { toast, Toaster } from "./toast";

const address = "0x71c4b2e19f3a8d0c6e55a2b9d1f04e7c3a9a2f00";

/** jsdom has no clipboard. */
function clipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}
afterEach(() => {
  toast.dismiss();
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("copyToClipboard", () => {
  test("says so in a toast, since a menu item has nowhere to show a check mark", async () => {
    clipboard(async () => {});
    render(() => <Toaster />);
    copyToClipboard(address, "address");
    expect(await screen.findByText("Address copied")).toBeInTheDocument();
  });

  test("says so when it can't", async () => {
    render(() => <Toaster />);
    copyToClipboard(address, "address");
    expect(await screen.findByText("Couldn't copy the address")).toBeInTheDocument();
  });
});

describe("<Address />", () => {
  test("cut in the middle, full in the title, with a named copy button", () => {
    render(() => <Address value={address} />);
    const text = screen.getByText("0x71c4…2f00");
    expect(text).toHaveAttribute("title", address);
    const copy = screen.getByRole("button", { name: "Copy address" });
    expect(copy).not.toContainElement(text);
    // The icon says it, so it has no tip.
    expect(copy).not.toHaveAttribute("aria-describedby");
  });

  test("whole: the text is part of the button, and of its name", () => {
    render(() => <Address value={address} kind="token address" whole />);
    const copy = screen.getByRole("button", { name: /^Copy token address ?0x71c4…2f00$/ });
    expect(copy).toContainElement(screen.getByText("0x71c4…2f00"));
  });

  test.each([false, true])(
    "a press copies the full value and marks it, whole: %s",
    async (whole) => {
      const writeText = vi.fn(async () => {});
      clipboard(writeText);
      render(() => (
        <>
          <Address value={address} kind="token address" whole={whole} />
          <Toaster />
        </>
      ));
      const copy = screen.getByRole("button", { name: /^Copy token address/ });
      expect(copy).not.toHaveAttribute("data-copied");
      fireEvent.click(copy);
      flush();
      // Never busy, however short: that flashed the disabled cursor.
      expect(copy).not.toHaveAttribute("aria-disabled");
      expect(await screen.findByText("Token address copied")).toHaveAttribute("role", "status");
      expect(writeText).toHaveBeenCalledWith(address);
      expect(copy).toHaveAttribute("data-copied");
      expect(document.querySelector("[data-sonner-toast]")).toBeNull();
    },
  );

  test("the check mark gives way to the copy icon again", async () => {
    vi.useFakeTimers();
    try {
      clipboard(async () => {});
      render(() => <Address value={address} />);
      const copy = screen.getByRole("button", { name: /^Copy address/ });
      fireEvent.click(copy);
      await vi.advanceTimersByTimeAsync(0);
      flush();
      expect(copy).toHaveAttribute("data-copied");
      await vi.advanceTimersByTimeAsync(2000);
      flush();
      expect(copy).not.toHaveAttribute("data-copied");
    } finally {
      vi.useRealTimers();
    }
  });

  test("says so when it can't copy", async () => {
    // As on a phone off a secure origin: no clipboard at all.
    render(() => (
      <>
        <Address value={address} />
        <Toaster />
      </>
    ));
    const copy = screen.getByRole("button", { name: /^Copy address/ });
    fireEvent.click(copy);
    expect(await screen.findByText("Couldn't copy the address")).toBeInTheDocument();
    expect(copy).not.toHaveAttribute("data-copied");
  });

  test("is plain text where a press belongs to something else", () => {
    render(() => <Address value={address} copyable={false} />);
    expect(screen.getByText("0x71c4…2f00")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  test("with an explorer the text is a link, and the button still copies", async () => {
    const writeText = vi.fn(async () => {});
    clipboard(writeText);
    const explorer = { name: "Monadscan", href: `https://monadscan.com/address/${address}` };
    render(() => <Address value={address} explorer={explorer} />);
    const link = screen.getByRole("link", {
      name: "0x71c4…2f00 on Monadscan (opens in a new tab)",
    });
    expect(link).toHaveAttribute("href", explorer.href);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
    const copy = screen.getByRole("button", { name: "Copy address" });
    expect(link).not.toContainElement(copy);
    fireEvent.click(copy);
    expect(await screen.findByText("Address copied")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(address);
  });

  test("short values stay whole", () => {
    expect(shortenAddress("0x1234")).toBe("0x1234");
  });
});

describe("<Amount /> and <PriceChange />", () => {
  test("an amount keeps the exact value in <data>", () => {
    const { container } = render(() => (
      <Amount value={1_250_999_990_000_000_000_000n} symbol="MON" />
    ));
    const data = container.querySelector("data");
    expect(data).toHaveAttribute("value", "1250.99999");
    expect(data).toHaveTextContent("1,250.9999 MON");
  });

  test("a change says its direction without colour", () => {
    const { container } = render(() => <PriceChange value={-0.031} />);
    const data = container.querySelector("data");
    expect(data).toHaveAttribute("data-direction", "down");
    expect(data).toHaveTextContent("-3.1%");
  });
});
