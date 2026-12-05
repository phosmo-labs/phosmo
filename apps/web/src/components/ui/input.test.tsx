import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { Input, InputClear, InputGroup, InputGroupText } from "./input";

describe("<Input />", () => {
  test("takes a size and native attributes", () => {
    render(() => <Input size="sm" aria-label="Ticker" placeholder="GLOW" />);
    const input = screen.getByRole("textbox", { name: "Ticker" });
    expect(input).toHaveAttribute("data-size", "sm");
    expect(input).toHaveAttribute("placeholder", "GLOW");
  });

  test("the clear button shows while there is text and empties the input", () => {
    render(() => (
      <InputGroup>
        <InputGroupText>@</InputGroupText>
        <Input type="search" aria-label="Search seeds" />
        <InputClear label="Clear search" />
      </InputGroup>
    ));
    const input = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search seeds" });
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    fireEvent.input(input, { target: { value: "glow" } });
    flush();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    flush();
    expect(input.value).toBe("");
    expect(input).toHaveFocus();
  });
});
