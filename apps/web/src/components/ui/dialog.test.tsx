import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

function Commit(props: { onCommit?: () => Promise<void>; onOpenChange?: (open: boolean) => void }) {
  return (
    <Dialog onOpenChange={props.onOpenChange}>
      <DialogTrigger variant="primary">Commit</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Commit to Fernweh</DialogTitle>
          <DialogDescription>Refunded in full if the seed misses its target.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose variant="ghost">Cancel</DialogClose>
          <DialogClose variant="primary" action={props.onCommit}>
            Confirm
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function open() {
  fireEvent.click(screen.getByRole("button", { name: "Commit" }));
  flush();
  return screen.getByRole("dialog", { name: "Commit to Fernweh" });
}

describe("<Dialog />", () => {
  test("the trigger is a Phosmo button that opens a named, described dialog", () => {
    render(() => <Commit />);
    const trigger = screen.getByRole("button", { name: "Commit" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("data-variant", "primary");
    const dialog = open();
    expect(dialog).toHaveAccessibleDescription("Refunded in full if the seed misses its target.");
  });

  test("Cancel and the X close it and return focus to the trigger", () => {
    const onOpenChange = vi.fn();
    render(() => <Commit onOpenChange={onOpenChange} />);
    for (const name of ["Cancel", "Close"]) {
      open();
      fireEvent.click(screen.getByRole("button", { name }));
      flush();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.getByRole("button", { name: "Commit" })).toHaveFocus();
    }
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  test("a pending action keeps it open until the Promise settles", async () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    render(() => <Commit onCommit={() => promise} />);
    open();
    const confirm = screen.getByRole("button", { name: "Confirm" });
    fireEvent.click(confirm);
    flush();
    expect(confirm).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    resolve();
    await promise;
    await Promise.resolve();
    flush();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
