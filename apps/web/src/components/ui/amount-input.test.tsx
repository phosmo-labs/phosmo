import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test, vi } from "vite-plus/test";

import { AmountInput } from "./amount-input";

// Through the prototype's value setter, as a browser does when you type.
const type = (input: HTMLInputElement, value: string) => {
  fireEvent.input(input, { target: { value } });
  flush();
};

describe("<AmountInput />", () => {
  test("a decimal keypad input with the token after it", () => {
    render(() => <AmountInput aria-label="Amount" symbol="MON" />);
    const input = screen.getByRole("textbox", { name: "Amount" });
    expect(input).toHaveAttribute("inputmode", "decimal");
    expect(input).toHaveAttribute("placeholder", "0");
    expect(screen.getByText("MON")).toBeInTheDocument();
  });

  test("keeps decimal strings and refuses anything else", () => {
    const onValueChange = vi.fn();
    render(() => <AmountInput aria-label="Amount" decimals={2} onValueChange={onValueChange} />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Amount" });
    type(input, "12.5");
    flush();
    expect(onValueChange).toHaveBeenLastCalledWith("12.5");
    type(input, "12.5x");
    flush();
    expect(input.value).toBe("12.5");
    type(input, "12.555");
    flush();
    expect(input.value).toBe("12.5");
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  test('takes "," as the decimal point', async () => {
    const onValueChange = vi.fn();
    render(() => <AmountInput aria-label="Amount" onValueChange={onValueChange} />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Amount" });
    type(input, "3,25");
    flush();
    await Promise.resolve();
    expect(input.value).toBe("3.25");
    expect(onValueChange).toHaveBeenLastCalledWith("3.25");
  });

  test("Max fills in the maximum", () => {
    const onValueChange = vi.fn();
    render(() => <AmountInput aria-label="Amount" max="1250.5" onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Max" }));
    flush();
    expect(screen.getByRole("textbox", { name: "Amount" })).toHaveValue("1250.5");
    expect(onValueChange).toHaveBeenLastCalledWith("1250.5");
  });

  test("builds a logo symbol once", () => {
    let built = 0;
    const Logo = () => {
      built++;
      return <span>MON</span>;
    };
    render(() => <AmountInput aria-label="Amount" symbol={<Logo />} />);
    expect(built).toBe(1);
    expect(screen.getByText("MON")).toBeInTheDocument();
  });
});
