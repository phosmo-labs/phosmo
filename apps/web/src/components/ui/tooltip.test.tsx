import Info from "@lucide/solid/icons/info";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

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
});
