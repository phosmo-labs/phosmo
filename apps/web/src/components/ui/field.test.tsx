import { render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "./field";
import { Input } from "./input";
import { Textarea } from "./textarea";

describe("<Field />", () => {
  test("the label names the input and the description describes it", () => {
    render(() => (
      <Field>
        <FieldLabel>Seed name</FieldLabel>
        <Input />
        <FieldDescription>Shown on the card.</FieldDescription>
      </Field>
    ));
    expect(screen.getByRole("textbox", { name: "Seed name" })).toHaveAccessibleDescription(
      "Shown on the card.",
    );
  });

  test("invalid shows the error at once and marks the input", () => {
    render(() => (
      <Field invalid>
        <FieldLabel>Website</FieldLabel>
        <Input />
        <FieldError match>Enter a full address.</FieldError>
      </Field>
    ));
    const input = screen.getByRole("textbox", { name: "Website" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a full address.");
  });

  test("a required error shows only after a submit attempt", () => {
    render(() => (
      <form>
        <Field>
          <FieldLabel>Seed name</FieldLabel>
          <Input required />
          <FieldError match="valueMissing">Give the seed a name.</FieldError>
        </Field>
      </form>
    ));
    expect(screen.queryByText("Give the seed a name.")).toBeNull();
    // requestSubmit runs the browser's validation; a bare submit event doesn't.
    screen.getByRole("textbox").closest("form")!.requestSubmit();
    flush();
    expect(screen.getByText("Give the seed a name.")).toBeVisible();
    expect(screen.getByText("Seed name")).toHaveAttribute("data-required");
  });

  test("a disabled field disables its control", () => {
    render(() => (
      <Field disabled>
        <FieldLabel>Chain</FieldLabel>
        <Textarea />
      </Field>
    ));
    expect(screen.getByRole("textbox", { name: "Chain" })).toBeDisabled();
  });

  test("a field set is a group named by its legend", () => {
    render(() => (
      <FieldSet disabled>
        <FieldLegend>Notify me about</FieldLegend>
        <Input aria-label="Email" />
      </FieldSet>
    ));
    expect(screen.getByRole("group", { name: "Notify me about" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Email" })).toBeDisabled();
  });
});
