import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, onTestFinished, test, vi } from "vite-plus/test";

import { Button } from "./button";

describe("<Button />", () => {
  test("renders a native button named by its text, with defaults", () => {
    render(() => <Button>Commit</Button>);
    const button = screen.getByRole("button", { name: "Commit" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("data-variant", "primary");
    expect(button).toHaveAttribute("data-size", "md");
    expect(button).not.toHaveAttribute("aria-disabled");
    expect(button).not.toHaveAttribute("aria-busy");
    expect(screen.getByRole("button").querySelector("[data-slot=spinner]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  test("runs onClick", () => {
    const onClick = vi.fn();
    render(() => <Button onClick={onClick}>Commit</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  test("a disabled button doesn't run onClick", () => {
    const onClick = vi.fn();
    render(() => (
      <Button disabled onClick={onClick}>
        Commit
      </Button>
    ));
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test("loading keeps focus and name, says busy, and ignores presses", () => {
    const onClick = vi.fn();
    render(() => (
      <Button loading onClick={onClick}>
        Commit
      </Button>
    ));
    const button = screen.getByRole("button", { name: "Commit" });
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("data-loading");
    button.focus();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test("a returned Promise makes it pending until it settles", async () => {
    let resolve!: () => void;
    render(() => <Button onClick={() => new Promise<void>((r) => (resolve = r))}>Commit</Button>);
    const button = screen.getByRole("button");
    fireEvent.click(button);
    flush();
    expect(button).toHaveAttribute("data-pending");
    resolve();
    await Promise.resolve();
    await Promise.resolve();
    flush();
    expect(button).not.toHaveAttribute("data-pending");
  });

  test("href renders a link", () => {
    render(() => <Button href="/create">Create</Button>);
    const link = screen.getByRole("link", { name: "Create" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/create");
  });

  test("variant and size map to classes, and class merges last", () => {
    render(() => (
      <Button variant="danger" size="sm" class="px-6">
        Delete
      </Button>
    ));
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("data-variant", "danger");
    expect(button).toHaveClass("bg-danger", "h-8", "px-6");
    expect(button).not.toHaveClass("px-3");
  });

  test("link drops the box and outline adds a border", () => {
    render(() => (
      <>
        <Button variant="link" size="lg">
          Terms
        </Button>
        <Button variant="outline">Cancel</Button>
      </>
    ));
    const link = screen.getByRole("button", { name: "Terms" });
    expect(link).toHaveClass("h-auto", "px-0");
    expect(link).not.toHaveClass("h-12", "px-5");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass(
      "border-border-button",
      "bg-surface",
    );
  });

  test('a press sinks by default; "fill" only darkens, "still" keeps the hover fill', () => {
    render(() => (
      <>
        <Button>Commit</Button>
        <Button press="fill">Claim</Button>
        <Button press="still">Menu</Button>
      </>
    ));
    const sink = screen.getByRole("button", { name: "Commit" });
    expect(sink).toHaveAttribute("data-press", "sink");
    expect(sink).toHaveClass("motion-safe:not-unavailable:not-data-pending:active:translate-y-px");
    const fill = screen.getByRole("button", { name: "Claim" });
    expect(fill).toHaveAttribute("data-press", "fill");
    expect(fill).toHaveClass("not-unavailable:active:bg-accent-pressed");
    expect(fill.className).not.toContain("translate-y-px");
    const still = screen.getByRole("button", { name: "Menu" });
    expect(still).toHaveAttribute("data-press", "still");
    expect(still).toHaveClass("not-unavailable:active:bg-accent-hover");
    expect(still.className).not.toContain("translate-y-px");
  });

  test("an edge and highlight by default; flat drops them", () => {
    render(() => (
      <>
        <Button variant="secondary">Share</Button>
        <Button variant="secondary" flat>
          Watch
        </Button>
      </>
    ));
    const edged = screen.getByRole("button", { name: "Share" });
    expect(edged).not.toHaveAttribute("data-flat");
    expect(edged).toHaveClass("edge-neutral", "not-unavailable:hover:edge-hover");
    const flat = screen.getByRole("button", { name: "Watch" });
    expect(flat).toHaveAttribute("data-flat");
    expect(flat.className).not.toMatch(/\bedge-/);
  });

  // ui-sdk 0.1.0-beta.24 made an owner lazily on an ancestor of the running
  // code, so every Button mounted after hydration warned.
  test("mounts on the client with no Solid diagnostic", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());
    render(() => <Button>Commit</Button>);
    flush();
    expect(warn.mock.calls.map(([message]) => String(message))).not.toContainEqual(
      expect.stringMatching(/^\[[A-Z_]+\]/),
    );
  });
});
