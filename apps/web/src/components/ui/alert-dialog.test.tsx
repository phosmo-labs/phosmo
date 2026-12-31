import { fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog";

function Delete(props: {
  onDelete?: () => Promise<void>;
  onOpenChange?: (open: boolean, details: { returnValue?: string }) => void;
}) {
  return (
    <AlertDialog onOpenChange={props.onOpenChange}>
      <AlertDialogTrigger>Start over</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Start over?</AlertDialogTitle>
          <AlertDialogDescription>This deletes your draft.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>Keep it</AlertDialogClose>
          <AlertDialogClose value="confirm" variant="danger" action={props.onDelete}>
            Delete draft
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

function open() {
  fireEvent.click(button("Start over"));
  flush();
  return screen.getByRole("alertdialog", { name: "Start over?" });
}

describe("<AlertDialog />", () => {
  test("asks by name, says what is lost, and has no X", () => {
    render(() => <Delete />);
    const dialog = open();
    expect(dialog).toHaveAccessibleDescription("This deletes your draft.");
    const answers = within(dialog).getAllByRole("button");
    expect(answers.map((answer) => answer.textContent)).toEqual(["Keep it", "Delete draft"]);
  });

  test("the safe answer comes first and has the focus; the other one is red", async () => {
    render(() => <Delete />);
    open();
    await waitFor(() => expect(button("Keep it")).toHaveFocus());
    expect(button("Keep it")).toHaveAttribute("data-variant", "secondary");
    expect(button("Delete draft")).toHaveAttribute("data-variant", "danger");
  });

  test("each answer closes it, says which it was, and gives focus back", () => {
    const onOpenChange = vi.fn();
    render(() => <Delete onOpenChange={onOpenChange} />);
    for (const [name, returnValue] of [
      ["Keep it", undefined],
      ["Delete draft", "confirm"],
    ] as const) {
      open();
      fireEvent.click(button(name));
      flush();
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(button("Start over")).toHaveFocus();
      expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
      expect(onOpenChange.mock.lastCall?.[1].returnValue || undefined).toBe(returnValue);
    }
  });

  test("an answer that fails leaves the question open", async () => {
    const { promise, reject } = Promise.withResolvers<void>();
    render(() => <Delete onDelete={() => promise} />);
    open();
    fireEvent.click(button("Delete draft"));
    flush();
    expect(button("Delete draft")).toHaveAttribute("aria-busy", "true");
    reject(new Error("Offline"));
    await promise.catch(() => {});
    await Promise.resolve();
    flush();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(button("Delete draft")).not.toHaveAttribute("aria-busy", "true");
  });
});
