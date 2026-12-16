import Info from "@lucide/solid/icons/info";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, onTestFinished, test, vi } from "vite-plus/test";

import { IconButton } from "./icon-button";
import { InfoTip, Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

describe("<Tooltip />", () => {
  test("describes an IconButton and a toggleable one opens on press", () => {
    render(() => (
      <Tooltip toggleable>
        <TooltipTrigger
          render={(part) => (
            <IconButton {...part} label="About the score" variant="ghost">
              <Info aria-hidden="true" />
            </IconButton>
          )}
        />
        <TooltipContent>From 0 to 100.</TooltipContent>
      </Tooltip>
    ));
    const button = screen.getByRole("button", { name: "About the score" });
    expect(button).toHaveAccessibleDescription("From 0 to 100.");
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.click(button);
    flush();
    expect(screen.getByRole("tooltip")).toHaveTextContent("From 0 to 100.");
  });

  test("InfoTip: a named icon whose tip opens on a tap", () => {
    render(() => <InfoTip label="About the score">82 / 100</InfoTip>);
    const icon = screen.getByRole("button", { name: "About the score" });
    expect(icon).toHaveAccessibleDescription("82 / 100");
    fireEvent.click(icon);
    flush();
    expect(screen.getByRole("tooltip")).toHaveTextContent("82 / 100");
  });

  // ui-sdk 0.1.0-beta.24 made an owner lazily on an ancestor of the running
  // code, so every Tooltip mounted after hydration warned.
  test("mounts on the client with no Solid diagnostic", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());
    render(() => (
      <Tooltip>
        <TooltipTrigger>Score</TooltipTrigger>
        <TooltipContent>From 0 to 100.</TooltipContent>
      </Tooltip>
    ));
    flush();
    expect(warn.mock.calls.map(([message]) => String(message))).not.toContainEqual(
      expect.stringMatching(/^\[[A-Z_]+\]/),
    );
  });
});
