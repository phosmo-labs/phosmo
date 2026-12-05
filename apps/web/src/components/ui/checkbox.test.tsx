import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import { Checkbox } from "./checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel } from "./field";
import { Label } from "./label";

describe("<Checkbox />", () => {
  test("a horizontal Field names and describes it, and its label toggles it", () => {
    const onCheckedChange = vi.fn();
    render(() => (
      <Field orientation="horizontal">
        <Checkbox onCheckedChange={onCheckedChange} />
        <FieldContent>
          <FieldLabel>I understand</FieldLabel>
          <FieldDescription>Commitments lock at go-live.</FieldDescription>
        </FieldContent>
      </Field>
    ));
    const checkbox = screen.getByRole("checkbox", { name: "I understand" });
    expect(checkbox).toHaveAccessibleDescription("Commitments lock at go-live.");
    expect(checkbox).not.toBeChecked();
    fireEvent.click(screen.getByText("I understand"));
    flush();
    expect(checkbox).toBeChecked();
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  test("indeterminate is mixed", () => {
    render(() => <Checkbox aria-label="All" defaultChecked="indeterminate" />);
    expect(screen.getByRole("checkbox", { name: "All" })).toHaveAttribute("aria-checked", "mixed");
  });

  test("a Label names it and a press on its text toggles it", () => {
    render(() => (
      <Label>
        <Checkbox />
        Presales ending soon
      </Label>
    ));
    fireEvent.click(screen.getByText("Presales ending soon"));
    flush();
    expect(screen.getByRole("checkbox", { name: "Presales ending soon" })).toBeChecked();
  });
});
