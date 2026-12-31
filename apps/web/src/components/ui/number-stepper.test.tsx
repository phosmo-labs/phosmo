import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vite-plus/test";

import { NumberStepper } from "./number-stepper";

function Share(props: { start: number | null; full?: boolean }) {
  const [value, setValue] = createSignal(() => props.start);
  return (
    <>
      <NumberStepper
        label="Your share"
        value={value()}
        onValueChange={setValue}
        min={0}
        max={20}
        step={0.5}
        percent
        full={props.full}
      />
      <output>{String(value())}</output>
    </>
  );
}

const value = () => screen.getByRole("status").textContent;
const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  flush();
};
const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Your share" });
const type = (text: string) => {
  field().focus();
  fireEvent.input(field(), { target: { value: text } });
  flush();
  field().blur();
  flush();
};

describe("NumberStepper", () => {
  it("moves by half a percent, to the next whole step", () => {
    render(() => <Share start={2.3} />);
    press("More, Your share");
    expect(value()).toBe("2.5");
    press("More, Your share");
    expect(value()).toBe("3");
    press("Less, Your share");
    press("Less, Your share");
    press("Less, Your share");
    expect(value()).toBe("1.5");
  });

  it("keeps a typed value as it is, with its unit beside it", () => {
    render(() => <Share start={null} />);
    type("2.25");
    expect(value()).toBe("2.25");
    expect(field().value).toBe("2.25%");
  });

  it("offers no minus while nothing is filled in, since that is 0", () => {
    render(() => <Share start={null} />);
    const less = screen.getByRole("button", { name: "Less, Your share" });
    expect(less).toBeDisabled();
    press("More, Your share");
    expect(value()).toBe("0.5");
    expect(less).toBeEnabled();
  });

  it("goes by the arrow keys too", () => {
    render(() => <Share start={5} />);
    field().focus();
    fireEvent.keyDown(field(), { key: "ArrowUp" });
    flush();
    expect(value()).toBe("5.5");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    flush();
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    flush();
    expect(value()).toBe("4.5");
  });

  it("stops at its ends, and where there is no room left", () => {
    const { unmount } = render(() => <Share start={0} />);
    expect(screen.getByRole("button", { name: "Less, Your share" })).toBeDisabled();
    unmount();
    render(() => <Share start={3} full />);
    expect(screen.getByRole("button", { name: "More, Your share" })).toBeDisabled();
    field().focus();
    fireEvent.keyDown(field(), { key: "ArrowUp" });
    flush();
    expect(value()).toBe("3");
  });
});
