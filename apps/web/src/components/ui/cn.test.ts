import { describe, expect, it } from "vite-plus/test";

import { cn } from "./cn";

// The formatter sorts the arguments of `cn(...)` (sortTailwindcss), so compare
// class sets, not strings.
const classes = (value: string) => value.split(" ").toSorted();

describe("cn", () => {
  it("keeps a semantic text colour next to a font size", () => {
    // The default config can't tell custom `text-*` names apart: a colour
    // token named like a size would be dropped. This guards the token names.
    expect(classes(cn("text-muted text-sm"))).toEqual(["text-muted", "text-sm"]);
    expect(classes(cn("text-xs text-text-muted"))).toEqual(["text-text-muted", "text-xs"]);
  });

  it("lets a later class win within the same group", () => {
    expect(classes(cn("bg-surface px-2", "bg-surface-2"))).toEqual(["bg-surface-2", "px-2"]);
    expect(cn("rounded-md", "rounded-lg")).toBe("rounded-lg");
  });

  it("joins conditionals like clsx", () => {
    expect(classes(cn("a", false, undefined, { b: true, c: false }, ["d"]))).toEqual([
      "a",
      "b",
      "d",
    ]);
  });
});
