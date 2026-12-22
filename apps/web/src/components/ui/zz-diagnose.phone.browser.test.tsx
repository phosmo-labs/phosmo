// Temporary: records what a flick does on the CI runner.
import { expect, test } from "vite-plus/test";

import { drag, finger, flick, openSheet, overlay, wait } from "./browser-testing";

const kinds = {
  "flick 90": (g: { x: number; y: number }) => flick(g, 90),
  "flick 180": (g: { x: number; y: number }) => flick(g, 180),
  "touch drag 180": async (g: { x: number; y: number }) => {
    await drag(g, { by: 180 });
    await finger.up();
  },
  "touch drag 30": async (g: { x: number; y: number }) => {
    await drag(g, { by: 30 });
    await finger.up();
  },
};
for (const name of ["Drawer", "Menu"] as const)
  for (const [kind, run] of Object.entries(kinds))
    test(`${name} ${kind}`, async () => {
      const { sheet, grip } = await openSheet(name);
      const host = sheet.parentElement!;
      const t0 = performance.now();
      const log: string[] = [];
      const note = (what: string) =>
        log.push(`${Math.round(performance.now() - t0)}:${what}@${Math.round(host.scrollTop)}`);
      for (const type of [
        "scroll",
        "scrollend",
        "touchstart",
        "touchmove",
        "touchend",
        "touchcancel",
      ])
        document.addEventListener(type, () => note(type), { capture: true, passive: true });
      new MutationObserver(() => note(`open=${sheet.dataset.open !== undefined}`)).observe(sheet, {
        attributes: true,
        attributeFilter: ["data-open", "data-closed", "data-dragging"],
      });
      note(`start h${Math.round(sheet.offsetHeight)} dpr${devicePixelRatio} ${navigator.platform}`);
      const result = await run(grip);
      note(`sent ${JSON.stringify(result ?? null)}`);
      await wait(2500);
      note(overlay() ? "still open" : "CLOSED");
      expect(log.join(" ")).toBe("");
    }, 15000);
