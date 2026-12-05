import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import { Field, FieldLabel } from "./field";
import { Label } from "./label";
import { Radio, RadioGroup } from "./radio-group";

describe("<RadioGroup />", () => {
  test("the field names the group; arrow keys move the choice", () => {
    const onValueChange = vi.fn();
    render(() => (
      <Field>
        <FieldLabel>Visibility</FieldLabel>
        <RadioGroup defaultValue="public" onValueChange={onValueChange}>
          <Label>
            <Radio value="public" />
            Public
          </Label>
          <Label>
            <Radio value="unlisted" />
            Unlisted
          </Label>
        </RadioGroup>
      </Field>
    ));
    expect(screen.getByRole("radiogroup", { name: "Visibility" })).toBeInTheDocument();
    const publicRadio = screen.getByRole("radio", { name: "Public" });
    expect(publicRadio).toBeChecked();
    fireEvent.keyDown(publicRadio, { key: "ArrowDown" });
    flush();
    expect(screen.getByRole("radio", { name: "Unlisted" })).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith("unlisted", expect.anything());
  });
});
