// /dev/ui: the UI workbench (dev only). Token scales with contrast values,
// theme / radius / motion / vision switches, and one section per component
// group as the components land. In a production build this route is the 404
// page, and the workbench code is dropped (checked by grepping dist/client
// for "phosmo-workbench").

import { Title } from "@solidjs/meta";
import type { RouteDefinition } from "@solidjs/router";
import { getRequestEvent, httpStatus, isServer, JSX } from "@solidjs/web";
import { createEffect, createSignal, For, onSettled, Show } from "solid-js";

import { Basics } from "~/components/workbench/basics";
import { Data } from "~/components/workbench/data";
import { Disclosure } from "~/components/workbench/disclosure";
import { Forms } from "~/components/workbench/forms";
import { Navigation } from "~/components/workbench/navigation";
import { Overlays } from "~/components/workbench/overlays";
import { cn } from "~/lib/cn";
import { applyTheme, themeFromCookieHeader, type Theme, type ThemePreference } from "~/lib/theme";
import NotFound from "~/routes/[...404]";

export const route = {
  preload: () => {
    if (!import.meta.env.DEV) httpStatus(404);
  },
} satisfies RouteDefinition;

export default import.meta.env.DEV ? Workbench : NotFound;

// ---------------------------------------------------------------------------
// Data

const steps = Array.from({ length: 12 }, (_, i) => i + 1);
const statusSteps = [3, 9, 11];

/** Foreground/background token pairs with the WCAG minimum they must meet. */
type Pair = { fg: string; bg: string; min?: number; note?: string };
const pairs: { group: string; items: Pair[] }[] = [
  {
    group: "Text",
    items: [
      { fg: "text", bg: "bg", min: 4.5 },
      { fg: "text", bg: "surface", min: 4.5 },
      { fg: "text-muted", bg: "bg", min: 4.5 },
      { fg: "text-muted", bg: "surface", min: 4.5 },
      { fg: "text", bg: "surface-2", min: 4.5 },
      { fg: "text", bg: "surface-active", min: 4.5 },
      { fg: "text-muted", bg: "surface-2", min: 4.5 },
      { fg: "text", bg: "surface-raised", min: 4.5, note: "segmented control" },
      { fg: "text", bg: "surface-hover", min: 4.5, note: "highlighted option" },
      { fg: "danger-text", bg: "surface", min: 4.5, note: "field errors in a card" },
      { fg: "text-disabled", bg: "bg", note: "disabled: no minimum" },
      { fg: "accent-text", bg: "bg", min: 4.5 },
      { fg: "danger-text", bg: "bg", min: 4.5 },
    ],
  },
  {
    group: "On fills",
    items: [
      { fg: "accent-fg", bg: "accent", min: 4.5 },
      { fg: "accent-fg", bg: "accent-pressed", min: 4.5 },
      { fg: "accent-fg", bg: "accent-hover", min: 4.5 },
      { fg: "accent-text", bg: "accent-subtle", min: 4.5 },
      { fg: "text-muted", bg: "accent-subtle", min: 4.5 },
      { fg: "danger-fg", bg: "danger", min: 4.5 },
      { fg: "danger-text", bg: "danger-subtle", min: 4.5 },
      { fg: "danger-text", bg: "danger-subtle-pressed", min: 4.5 },
      { fg: "warning-text", bg: "warning-subtle", min: 4.5 },
      { fg: "text-muted", bg: "warning-subtle", min: 4.5 },
      { fg: "success", bg: "success-subtle", min: 4.5 },
      { fg: "danger-fg", bg: "danger-hover", min: 4.5 },
      { fg: "danger-fg", bg: "danger-pressed", min: 4.5 },
    ],
  },
  {
    group: "Prices",
    items: [
      { fg: "price-up", bg: "bg", min: 4.5 },
      { fg: "price-down", bg: "bg", min: 4.5 },
      { fg: "price-up", bg: "price-up-subtle", min: 4.5 },
      { fg: "price-down", bg: "price-down-subtle", min: 4.5 },
      { fg: "price-up", bg: "surface-raised", min: 4.5 },
      { fg: "price-down", bg: "surface-raised", min: 4.5 },
    ],
  },
  {
    group: "How it launched",
    items: [
      { fg: "signal-auction", bg: "bg", min: 4.5, note: "words in the token header" },
      { fg: "signal-instant", bg: "bg", min: 4.5, note: "words in the token header" },
    ],
  },
  {
    group: "Non-text (3:1)",
    items: [
      { fg: "focus-ring", bg: "bg", min: 3 },
      { fg: "border-strong", bg: "bg", min: 3, note: "input borders, switch off" },
      { fg: "border-strong", bg: "surface", min: 3, note: "inputs in a card" },
      { fg: "danger", bg: "surface", min: 3, note: "invalid input border" },
      { fg: "accent", bg: "surface", min: 3, note: "checked box, radio, switch" },
      { fg: "border-button", bg: "bg", note: "labelled buttons: no minimum" },
      { fg: "border", bg: "bg", note: "dividers: no minimum" },
      { fg: "score-weak", bg: "score-track", min: 3 },
      { fg: "score-fair", bg: "score-track", min: 3 },
      { fg: "score-strong", bg: "score-track", min: 3 },
      { fg: "score-fair", bg: "surface-2", min: 3, note: "the icon of the no-lock note" },
      { fg: "signal-locks", bg: "surface-2", min: 3 },
      { fg: "signal-auction", bg: "surface-2", min: 3 },
      { fg: "signal-instant", bg: "surface-2", min: 3 },
      { fg: "signal-support", bg: "surface-2", min: 3 },
    ],
  },
];

// Full class names, never `var(--radius-${r})` or `rounded-${r}`: Tailwind only
// generates a utility, and only emits its theme variable, when it finds the
// complete class name in the source.
const radii = {
  xs: "rounded-xs",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};
const shadows = {
  xs: "shadow-xs",
  sm: "shadow-sm",
  md: "shadow-md",
  lg: "shadow-lg",
  xl: "shadow-xl",
};
const sizes = {
  xs: "text-xs",
  sm: "text-sm",
  base: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  "2xl": "text-2xl",
  "3xl": "text-3xl",
  "4xl": "text-4xl",
  "5xl": "text-5xl",
};
const componentGroups: { name: string; demo?: () => JSX.Element }[] = [
  { name: "Basics", demo: Basics },
  { name: "Forms", demo: Forms },
  { name: "Overlays", demo: Overlays },
  { name: "Navigation", demo: Navigation },
  { name: "Disclosure", demo: Disclosure },
  { name: "Data", demo: Data },
];

type Sheets = "detached" | "anchored" | "edge";

type Vision = "none" | "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia";
// Machado et al. (2009), severity 1, applied in linear RGB.
const visionMatrices: Record<Exclude<Vision, "none">, string> = {
  protanopia: "0.152 1.053 -0.205 0 0 0.115 0.786 0.099 0 0 -0.004 -0.048 1.052 0 0 0 0 0 1 0",
  deuteranopia: "0.367 0.861 -0.228 0 0 0.280 0.673 0.047 0 0 -0.012 0.043 0.969 0 0 0 0 0 1 0",
  tritanopia: "1.256 -0.077 -0.179 0 0 -0.078 0.931 0.148 0 0 0.005 0.691 0.304 0 0 0 0 0 1 0",
  achromatopsia: "0.213 0.715 0.072 0 0 0.213 0.715 0.072 0 0 0.213 0.715 0.072 0 0 0 0 0 1 0",
};

// ---------------------------------------------------------------------------
// Contrast, measured from computed colours so light-dark() resolves per panel

let canvas: CanvasRenderingContext2D | null | undefined;
function toRgb(color: string): [number, number, number] {
  canvas ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!canvas) return [0, 0, 0];
  canvas.clearRect(0, 0, 1, 1);
  canvas.fillStyle = color;
  canvas.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = canvas.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}
function luminance([r, g, b]: [number, number, number]) {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
/** Contrast between an element's background-color and its outline-color. */
function measure(el: HTMLElement) {
  const style = getComputedStyle(el);
  const [a, b] = [luminance(toRgb(style.backgroundColor)), luminance(toRgb(style.outlineColor))];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * The contrast between `bg` and `against` (CSS colours), shown as text. `version`
 * changes when the page theme does, so the value is measured again.
 */
function Contrast(props: { bg: string; against: string; min?: number; version: number }) {
  let carrier: HTMLSpanElement | undefined;
  let output: HTMLSpanElement | undefined;
  createEffect(
    () => ({ version: props.version, min: props.min }),
    ({ min }) => {
      if (!carrier || !output) return;
      const ratio = measure(carrier);
      output.textContent = ratio.toFixed(2);
      output.dataset.result = min === undefined ? "info" : ratio >= min ? "pass" : "fail";
    },
  );
  return (
    <>
      <span
        ref={carrier}
        class="hidden"
        style={{ "background-color": props.bg, "outline-color": props.against }}
      />
      <span
        ref={output}
        class="tabular-nums data-[result=fail]:font-semibold data-[result=fail]:text-danger-text"
      >
        –
      </span>
    </>
  );
}

// ---------------------------------------------------------------------------
// Page

function Workbench() {
  const initialTheme = (): ThemePreference => {
    if (isServer) {
      return themeFromCookieHeader(getRequestEvent()?.request.headers.get("cookie")) ?? "system";
    }
    const value = document.documentElement.dataset.theme;
    return value === "dark" || value === "light" ? value : "system";
  };
  const [theme, setTheme] = createSignal<ThemePreference>(initialTheme());
  const [sideBySide, setSideBySide] = createSignal(false);
  const [radius, setRadius] = createSignal("0.625rem");
  const [reducedMotion, setReducedMotion] = createSignal(false);
  const [sheets, setSheets] = createSignal<Sheets>("detached");
  const [transparency, setTransparency] = createSignal<"normal" | "reduced">("normal");
  const [vision, setVision] = createSignal<Vision>("none");
  const [version, setVersion] = createSignal(0);

  // The radius and motion switches act on <html>; undo them when leaving.
  onSettled(() => () => {
    delete document.documentElement.dataset.sheets;
    delete document.documentElement.dataset.transparency;
    delete document.documentElement.dataset.motion;
    const root = document.documentElement.style;
    root.removeProperty("--radius");
    for (const speed of ["fast", "normal", "slow"]) {
      root.removeProperty(`--transition-duration-${speed}`);
    }
  });

  const pickTheme = (next: ThemePreference) => {
    applyTheme(next);
    setTheme(next);
    setVersion((v) => v + 1);
  };
  const pickRadius = (next: string) => {
    document.documentElement.style.setProperty("--radius", next);
    setRadius(next);
  };
  // Style pass: sheets and drawers floating off their edge, anchored to it
  // with tighter corners there, or on it.
  const pickSheets = (next: Sheets) => {
    if (next === "detached") delete document.documentElement.dataset.sheets;
    else document.documentElement.dataset.sheets = next;
    setSheets(next);
  };
  // `transparency-reduce:` styles apply, as with the system setting.
  const pickTransparency = (next: "normal" | "reduced") => {
    if (next === "reduced") document.documentElement.dataset.transparency = next;
    else delete document.documentElement.dataset.transparency;
    setTransparency(next);
  };
  // Durations go to 0 and `motion-reduce:` styles apply, as with the system
  // setting; ui-sdk still reads the real media query.
  const pickMotion = (reduced: boolean) => {
    if (reduced) document.documentElement.dataset.motion = "reduced";
    else delete document.documentElement.dataset.motion;
    const root = document.documentElement.style;
    for (const speed of ["fast", "normal", "slow"]) {
      if (reduced) root.setProperty(`--transition-duration-${speed}`, "0ms");
      else root.removeProperty(`--transition-duration-${speed}`);
    }
    setReducedMotion(reduced);
  };

  return (
    <div data-phosmo-workbench="" class="min-h-dvh">
      <Title>UI workbench - Phosmo</Title>
      <svg class="absolute size-0" aria-hidden="true">
        <For each={Object.entries(visionMatrices)}>
          {([id, values]) => (
            <filter id={`vision-${id}`}>
              <feColorMatrix type="matrix" values={values} />
            </filter>
          )}
        </For>
      </svg>

      <header class="sticky top-0 z-sticky flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border bg-surface/90 px-6 py-3 backdrop-blur">
        <h1 class="text-sm font-semibold">UI workbench</h1>
        <Choices
          label="Theme"
          options={["system", "dark", "light"] as const}
          value={theme()}
          onChange={pickTheme}
        />
        <Choices
          label="Layout"
          options={["single", "side by side"] as const}
          value={sideBySide() ? "side by side" : "single"}
          onChange={(v) => setSideBySide(v === "side by side")}
        />
        <Choices
          label="Radius"
          options={["0.5rem", "0.5625rem", "0.625rem", "0.6875rem", "0.75rem"] as const}
          labels={{
            "0.5rem": "8px",
            "0.5625rem": "9px",
            "0.625rem": "10px",
            "0.6875rem": "11px",
            "0.75rem": "12px",
          }}
          value={radius()}
          onChange={pickRadius}
        />
        <Choices
          label="Sheets"
          options={["detached", "anchored", "edge"] as const}
          value={sheets()}
          onChange={pickSheets}
        />
        <Choices
          label="Transparency"
          options={["normal", "reduced"] as const}
          value={transparency()}
          onChange={pickTransparency}
        />
        <Choices
          label="Motion"
          options={["normal", "reduced"] as const}
          value={reducedMotion() ? "reduced" : "normal"}
          onChange={(v) => pickMotion(v === "reduced")}
        />
        <Choices
          label="Vision"
          options={["none", "protanopia", "deuteranopia", "tritanopia", "achromatopsia"] as const}
          labels={{
            none: "normal",
            protanopia: "protan",
            deuteranopia: "deutan",
            tritanopia: "tritan",
            achromatopsia: "mono",
          }}
          value={vision()}
          onChange={setVision}
        />
      </header>

      <div style={{ filter: vision() === "none" ? undefined : `url(#vision-${vision()})` }}>
        <Show when={sideBySide()} fallback={<Panel version={version()} />}>
          <div class="grid lg:grid-cols-2">
            <For each={["dark", "light"] as Theme[]}>
              {(panelTheme) => (
                <div data-theme={panelTheme} class="bg-bg text-text">
                  <Panel version={version()} label={panelTheme} />
                </div>
              )}
            </For>
          </div>
        </Show>
      </div>
    </div>
  );
}

function Choices<T extends string>(props: {
  label: string;
  options: readonly T[];
  labels?: Partial<Record<T, string>>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={props.label} class="flex items-center gap-2 text-xs">
      <span class="text-text-muted">{props.label}</span>
      <div class="flex rounded-md border border-border p-0.5">
        <For each={props.options}>
          {(option) => (
            <button
              type="button"
              aria-pressed={props.value === option ? "true" : "false"}
              class="rounded-sm px-2 py-1 text-text-muted transition-colors duration-fast hover:text-text aria-pressed:bg-surface-active aria-pressed:text-text"
              onClick={() => props.onChange(option)}
            >
              {props.labels?.[option] ?? option}
            </button>
          )}
        </For>
      </div>
    </div>
  );
}

function Section(props: { title: string; id?: string; children: JSX.Element }) {
  return (
    <section id={props.id} class="flex flex-col gap-3">
      <h2 class="text-lg font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function Panel(props: { version: number; label?: string }) {
  return (
    <main class="flex flex-col gap-10 p-6">
      <Show when={props.label}>
        {(label) => <p class="text-xs tracking-wide text-text-muted uppercase">{label()}</p>}
      </Show>

      <Section title="Scales">
        <p class="text-sm text-text-muted">
          Contrast of each step against neutral 1 (the page background). Components never use these
          directly, only the semantic tokens below.
        </p>
        <Scale name="accent" steps={steps} version={props.version} />
        <Scale name="neutral" steps={steps} version={props.version} />
        <div class="grid gap-4 sm:grid-cols-3">
          <For each={["up", "down", "danger"]}>
            {(name) => <Scale name={name} steps={statusSteps} version={props.version} />}
          </For>
        </div>
      </Section>

      <Section title="Semantic tokens">
        <div class="grid gap-6 md:grid-cols-2">
          <For each={pairs}>
            {(group) => (
              <div class="flex flex-col gap-1">
                <h3 class="text-sm font-semibold text-text-muted">{group.group}</h3>
                <For each={group.items}>
                  {(pair) => <PairRow pair={pair} version={props.version} />}
                </For>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section title="Score bar">
        <div class="flex flex-col gap-2">
          <For
            each={
              [
                ["weak", 28],
                ["fair", 57],
                ["strong", 86],
              ] as const
            }
          >
            {([level, value]) => (
              <div class="flex items-center gap-3">
                <div class="h-2 w-48 overflow-hidden rounded-full bg-score-track">
                  <div
                    class={cn(
                      "h-full rounded-full",
                      level === "weak" && "bg-score-weak",
                      level === "fair" && "bg-score-fair",
                      level === "strong" && "bg-score-strong",
                    )}
                    style={{ width: `${value}%` }}
                  />
                </div>
                <span class="text-sm text-text-muted tabular-nums">
                  {value} / 100 · {level}
                </span>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section title="Type">
        <div class="flex flex-col gap-2">
          <For each={Object.entries(sizes)}>
            {([size, utility]) => (
              <div class="flex items-baseline gap-4">
                <span class="w-12 shrink-0 text-xs text-text-muted">{size}</span>
                <span class={utility}>Seed raise 12,480.25 MON</span>
              </div>
            )}
          </For>
        </div>
        <div class="flex flex-wrap gap-6 text-base">
          <span class="font-normal">Regular 400</span>
          <span class="font-medium">Medium 500</span>
          <span class="font-semibold">Semibold 600</span>
          <span class="font-bold">Bold 700</span>
        </div>
        <table class="w-fit text-sm">
          <tbody>
            <For each={["1,111.11", "22,222.22", "333.33", "4,444,444.44"]}>
              {(n) => (
                <tr>
                  <td class="pr-6 text-text-muted">tabular</td>
                  <td class="text-right">{n} MON</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
        <div class="flex flex-col gap-1 font-mono text-sm">
          <span>0x71C7656EC7ab88b098defB751B7401B5f6d8976F</span>
          <span>0x71C7…976F · tx 0x9f2e…a01c</span>
          <span class="font-medium">function commit(uint256 amount) external payable;</span>
          <span class="text-text-muted">i j ! ? ; : … g 0O 1lI 6 9 @ *</span>
        </div>
      </Section>

      <Section title="Radius">
        <div class="flex flex-wrap gap-4">
          <For each={Object.entries(radii)}>
            {([name, utility]) => (
              <div
                class={cn(
                  "flex size-20 items-center justify-center border border-border bg-surface-2 text-xs text-text-muted",
                  utility,
                )}
              >
                {name}
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section title="Elevation">
        <div class="flex flex-wrap gap-6">
          <For each={Object.entries(shadows)}>
            {([name, utility]) => (
              <div
                class={cn(
                  "flex size-24 items-center justify-center rounded-lg bg-surface-2 text-xs text-text-muted",
                  utility,
                )}
              >
                {name}
              </div>
            )}
          </For>
        </div>
      </Section>

      <For each={componentGroups}>
        {(group) => {
          const Demo = group.demo;
          return (
            <Section title={group.name} id={group.name.toLowerCase().replaceAll(" ", "-")}>
              {Demo ? <Demo /> : <p class="text-sm text-text-disabled">No components yet.</p>}
            </Section>
          );
        }}
      </For>
    </main>
  );
}

function Scale(props: { name: string; steps: number[]; version: number }) {
  return (
    <div class="flex flex-col gap-1">
      <span class="text-xs text-text-muted">{props.name}</span>
      <div class="flex gap-1">
        <For each={props.steps}>
          {(step) => (
            <div class="flex min-w-0 flex-1 flex-col gap-1">
              <div
                class="h-10 rounded-sm"
                style={{ "background-color": `var(--${props.name}-${step})` }}
              />
              <div class="flex justify-between text-[11px] text-text-muted">
                <span>{step}</span>
                <Contrast
                  bg={`var(--${props.name}-${step})`}
                  against="var(--neutral-1)"
                  version={props.version}
                />
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

function PairRow(props: { pair: Pair; version: number }) {
  return (
    <div class="flex items-center gap-3 text-sm">
      <span
        class="flex h-8 w-20 shrink-0 items-center justify-center rounded-md border border-border font-semibold"
        style={{
          "background-color": `var(--color-${props.pair.bg})`,
          color: `var(--color-${props.pair.fg})`,
        }}
      >
        Aa 12
      </span>
      <span class="min-w-0 flex-1">
        {props.pair.fg} <span class="text-text-muted">on</span> {props.pair.bg}
        <Show when={props.pair.note}>
          {(note) => <span class="block text-xs text-text-muted">{note()}</span>}
        </Show>
      </span>
      <span class="text-xs text-text-muted">
        <Show when={props.pair.min}>{(min) => <>≥ {min()} · </>}</Show>
      </span>
      <Contrast
        bg={`var(--color-${props.pair.bg})`}
        against={`var(--color-${props.pair.fg})`}
        min={props.pair.min}
        version={props.version}
      />
    </div>
  );
}
