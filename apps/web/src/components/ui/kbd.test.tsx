import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { Kbd } from "./kbd";

describe("<Kbd />", () => {
  test("renders a kbd element with its key", () => {
    render(() => <Kbd>/</Kbd>);
    const key = screen.getByText("/");
    expect(key.tagName).toBe("KBD");
    expect(key).toHaveAttribute("data-slot", "kbd");
  });
});
