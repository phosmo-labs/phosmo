import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { Field, FieldContent, FieldLabel } from "./field";
import { Switch } from "./switch";

describe("<Switch />", () => {
  test("named by its field and toggled by a press", () => {
    render(() => (
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel>Show testnet seeds</FieldLabel>
        </FieldContent>
        <Switch />
      </Field>
    ));
    const control = screen.getByRole("switch", { name: "Show testnet seeds" });
    expect(control).not.toBeChecked();
    fireEvent.click(control);
    flush();
    expect(control).toBeChecked();
    expect(control).toHaveAttribute("data-checked");
  });
});
