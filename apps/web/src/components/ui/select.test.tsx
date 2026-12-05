import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import { Field, FieldLabel } from "./field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

const sorts = [
  { value: "trending", label: "Trending" },
  { value: "newest", label: "Newest" },
];

describe("<Select />", () => {
  test("the field names the trigger; choosing an item shows it there", () => {
    const onValueChange = vi.fn();
    render(() => (
      <Field>
        <FieldLabel>Sort by</FieldLabel>
        <Select items={sorts} defaultValue="trending" onValueChange={onValueChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="trending">Trending</SelectItem>
            <SelectItem value="newest">Newest</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    ));
    const trigger = screen.getByRole("combobox", { name: "Sort by" });
    expect(trigger).toHaveTextContent("Trending");
    fireEvent.click(trigger);
    flush();
    fireEvent.click(screen.getByRole("option", { name: "Newest" }));
    flush();
    expect(onValueChange).toHaveBeenCalledWith("newest", expect.anything());
    expect(trigger).toHaveTextContent("Newest");
  });
});
