import { describe, expect, it } from "vite-plus/test";
import { cn } from "./cn";

describe("cn", () => {
  it("keeps a semantic text colour next to a font size", () => {
    // The default config can't tell custom `text-*` names apart: a colour
    // token named like a size would be dropped. This guards the token names.
    expect(cn("text-muted text-sm")).toBe("text-muted text-sm");
    expect(cn("text-text-muted text-xs")).toBe("text-text-muted text-xs");
  });

  it("lets a later class win within the same group", () => {
    expect(cn("bg-surface px-2", "bg-surface-2")).toBe("px-2 bg-surface-2");
    expect(cn("rounded-md", "rounded-lg")).toBe("rounded-lg");
  });

  it("joins conditionals like clsx", () => {
    expect(cn("a", false, undefined, { b: true, c: false }, ["d"])).toBe("a b d");
  });
});
