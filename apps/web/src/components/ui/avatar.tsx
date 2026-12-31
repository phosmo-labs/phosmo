import {
  AvatarFallback as SdkAvatarFallback,
  AvatarImage as SdkAvatarImage,
  Avatar as SdkAvatar,
} from "@ui-sdk/solid/avatar";
import { createMemo, For, Match, Show, Switch } from "solid-js";

import { cn } from "~/lib/cn";

// A person or wallet: founders, profiles, backers. Without a picture it shows a
// mirrored square pattern made from the address, the same on every visit: it
// tells lookalike addresses apart. `look="shapes"` shows one bold shape from
// the address on a disc of its hue instead, which still reads at 16 or 18px
// and when dimmed; `look="gradient"` a gradient, calmer, with initials on top
// when there is a name.
//
// Every face has a faint edge inside it (`avatar-edge`), translucent black in
// light and white in dark: it shows where a picture comes close to what is
// behind it (a white one on a pale card) and fades into one that already
// stands apart, as a token picture's edge does. It is drawn on `after:`, over
// the picture; a class may give that layer a background, as the dimmed faces
// on the cards do, and the edge stays on top of it.

export type AvatarSize = "sm" | "md" | "lg";

export type AvatarLook = "gradient" | "shapes" | "squares";

export type AvatarProps = {
  src?: string;
  /** Handle or name: the image's alt text and the initials. */
  name?: string;
  /** The wallet address the gradient comes from. */
  address?: string;
  size?: AvatarSize;
  /** The name already shows beside it: hide the avatar from screen readers. */
  decorative?: boolean;
  /** Without a picture: squares (default), one shape, or a gradient that carries initials. */
  look?: AvatarLook;
  class?: string;
};

const sizes = {
  sm: "size-6",
  md: "size-8 text-xs",
  lg: "size-10 text-sm",
} satisfies Record<AvatarSize, string>;

// FNV-1a: a stable number from the address, spread over the hue circle.
function hash(text: string) {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

/**
 * The hue an address draws in, 0 to 359: the squares' hue. A token without
 * a picture takes it too, so its colour is as stable as its address.
 */
export function addressHue(address: string) {
  return hash(address.toLowerCase()) % 360;
}

// Two hues 60 to 150 degrees apart, blended through the hues between them
// (in oklch, so the middle stays vivid), in one of eight directions: two
// addresses rarely look alike. Lightness low enough for white initials to
// keep 4.5:1.
export function avatarGradient(seed: string) {
  const text = seed.toLowerCase();
  const value = hash(text);
  const bits = hash(`${text}#gradient`);
  const from = value % 360;
  const to = (from + 60 + (bits % 91)) % 360;
  const angle = ((bits >>> 8) % 8) * 45;
  return {
    "background-image": `linear-gradient(in oklch ${angle}deg, oklch(54% 0.15 ${from}), oklch(42% 0.15 ${to}))`,
  };
}

// A 4 × 4 grid mirrored left to right, so it reads as a shape: each of the 8
// cells on the left takes one of three shades of the address's hue.
export function avatarSquares(seed: string) {
  const text = seed.toLowerCase();
  const hue = addressHue(text);
  const bits = hash(`${text}#squares`);
  const shades = [
    `oklch(42% 0.14 ${hue})`,
    `oklch(56% 0.15 ${hue})`,
    `oklch(72% 0.12 ${(hue + 30) % 360})`,
  ];
  const cells: { x: number; y: number; fill: string }[] = [];
  for (let i = 0; i < 8; i++) {
    const fill = shades[((bits >>> (i * 2)) & 3) % 3];
    const x = i % 2;
    const y = Math.floor(i / 2);
    cells.push({ x, y, fill }, { x: 3 - x, y, fill });
  }
  return cells;
}

// Sixteen bold shapes on a 24-unit grid, centred on 12,12, each with the
// turns that read as a different shape: 41 in all. A lopsided one sits where
// its box's centre, its centre of mass and the centre of the smallest circle
// around it average out: each alone looks off. Where the three lie far apart no
// place looks right, so those shapes are full ones: a disc with a slice off
// rather than a half, an arch with legs, a crescent that wraps far around. None
// looks like a control (a plus, a cross, a minus, a play), since a face often
// sits beside buttons.
const shapes: { d: string; turns: number[]; evenodd?: true }[] = [
  { d: "M12 5.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13Z", turns: [0] },
  {
    d: "M12 4.75a7.25 7.25 0 1 0 0 14.5a7.25 7.25 0 1 0 0-14.5Zm0 3.75a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7Z",
    turns: [0],
    evenodd: true,
  },
  {
    d: "M8.75 6h6.5A2.75 2.75 0 0 1 18 8.75v6.5A2.75 2.75 0 0 1 15.25 18h-6.5A2.75 2.75 0 0 1 6 15.25v-6.5A2.75 2.75 0 0 1 8.75 6Z",
    turns: [0],
  },
  { d: "M12 4.25 19.75 12 12 19.75 4.25 12Z", turns: [0] },
  { d: "M12 3.85 19.5 16.6h-15Z", turns: [0, 180] },
  { d: "M5.68 16.2A7 7 0 1 1 18.32 16.2Z", turns: [0, 90, 180, 270] },
  {
    d: "M12 4.25Q14.25 9.75 19.75 12Q14.25 14.25 12 19.75Q9.75 14.25 4.25 12Q9.75 9.75 12 4.25Z",
    turns: [0],
  },
  { d: "M12 4.75l6.3 3.63v7.24L12 19.25l-6.3-3.63V8.38Z", turns: [0, 90] },
  { d: "M5.5 5.5h13L12 12l6.5 6.5h-13L12 12Z", turns: [0, 90] },
  {
    d: "M8 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7Zm8 0a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7Z",
    turns: [0, 45, 90, 135],
  },
  {
    d: "M5.5 17.2v-5a6.5 6.5 0 0 1 13 0v5h-3.75v-5a2.75 2.75 0 0 0-5.5 0v5Z",
    turns: [0, 90, 180, 270],
  },
  { d: "M11.55 5.85h6.6v6.6a6.6 6.6 0 1 1-6.6-6.6Z", turns: [0, 90, 180, 270] },
  {
    d: "M12 5.3a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2ZM14.86 10.25a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2ZM9.14 10.25a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2Z",
    turns: [0, 180],
  },
  { d: "M4.75 12A9 9 0 0 1 19.25 12A9 9 0 0 1 4.75 12Z", turns: [0, 45, 90, 135] },
  { d: "M6.8 17.2v-11a11 11 0 0 1 11 11Z", turns: [0, 90, 180, 270] },
  {
    d: "M17.82 6.41A7.25 7.25 0 1 0 17.82 17.59A5.6 5.6 0 1 1 17.82 6.41Z",
    turns: [0, 90, 180, 270],
  },
];

/**
 * One shape from the address, in near white on a disc of the address's hue:
 * the same in both themes, as a face should be. The disc's lightness keeps
 * every hue clear of a pale band and of a dark one.
 */
export function avatarShape(seed: string) {
  const text = seed.toLowerCase();
  const bits = hash(`${text}#shape`);
  const shape = shapes[bits % shapes.length];
  const hue = addressHue(text);
  return {
    d: shape.d,
    evenodd: shape.evenodd ?? false,
    turn: shape.turns[(bits >>> 4) % shape.turns.length],
    disc: `oklch(58% 0.15 ${hue})`,
    mark: `oklch(97% 0.02 ${hue})`,
  };
}

function AvatarShape(props: { seed: string }) {
  const shape = createMemo(() => avatarShape(props.seed));
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" class="absolute inset-0 size-full">
      <rect width="24" height="24" fill={shape().disc} />
      <path
        d={shape().d}
        fill={shape().mark}
        fill-rule={shape().evenodd ? "evenodd" : undefined}
        transform={`rotate(${shape().turn} 12 12)`}
      />
    </svg>
  );
}

export function initials(name: string) {
  const words = name
    .replace(/^@/, "")
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

export function Avatar(props: AvatarProps) {
  const label = () => props.name ?? props.address ?? "";
  const seed = () => props.address ?? props.name ?? "";
  return (
    <SdkAvatar
      aria-hidden={props.decorative ? "true" : undefined}
      class={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-full bg-surface-2 select-none after:pointer-events-none after:absolute after:inset-0 after:rounded-full after:shadow-[inset_0_0_0_1px_var(--color-avatar-edge)]",
        sizes[props.size ?? "md"],
        props.class,
      )}
    >
      <Show when={props.src}>
        <SdkAvatarImage
          src={props.src}
          alt={props.decorative ? "" : label()}
          class="size-full object-cover"
        />
      </Show>
      <SdkAvatarFallback
        delay={props.src ? 600 : undefined}
        style={avatarGradient(seed())}
        class="text-white relative flex size-full items-center justify-center font-semibold"
      >
        <Switch>
          <Match when={(props.look ?? "squares") === "squares"}>
            <svg
              aria-hidden="true"
              viewBox="0 0 4 4"
              shape-rendering="crispEdges"
              class="absolute inset-0 size-full"
            >
              <For each={avatarSquares(seed())} keyed={false}>
                {(cell) => (
                  <rect x={cell().x} y={cell().y} width="1" height="1" fill={cell().fill} />
                )}
              </For>
            </svg>
          </Match>
          <Match when={props.look === "shapes"}>
            <AvatarShape seed={seed()} />
          </Match>
          <Match when={props.name && props.size !== "sm"}>
            <span aria-hidden="true">{initials(props.name ?? "")}</span>
          </Match>
        </Switch>
        <Show when={!props.decorative && label()}>
          <span class="sr-only">{label()}</span>
        </Show>
      </SdkAvatarFallback>
    </SdkAvatar>
  );
}

export type AvatarStackProps = {
  people: { key: string; src?: string; name?: string; address?: string }[];
  /** How many show before "+N"; 3 by default. */
  max?: number;
  size?: AvatarSize;
  look?: AvatarLook;
  /** What the group is, like "Founders". */
  label: string;
  class?: string;
};

/**
 * Overlapping avatars, each above the one before, then "+N" for the rest. Each
 * ring takes the colour behind it (`--avatar-ring`).
 */
export function AvatarStack(props: AvatarStackProps) {
  const max = () => props.max ?? 3;
  const shown = () => props.people.slice(0, max());
  const more = () => props.people.length - shown().length;
  const ring = "ring-2 ring-(--avatar-ring,var(--color-surface))";
  return (
    <ul aria-label={props.label} class={cn("flex items-center -space-x-2", props.class)}>
      <For each={shown()} keyed={(person) => person.key}>
        {(person) => (
          <li class="flex">
            <Avatar
              src={person().src}
              name={person().name}
              address={person().address}
              size={props.size}
              look={props.look}
              class={ring}
            />
          </li>
        )}
      </For>
      <Show when={more() > 0}>
        <li
          class={cn(
            "relative inline-flex shrink-0 items-center justify-center rounded-full bg-surface-2 font-medium text-text-muted tabular-nums",
            sizes[props.size ?? "md"],
            props.size === "sm" && "text-[0.625rem]",
            ring,
          )}
        >
          <span aria-hidden="true">+{more()}</span>
          <span class="sr-only">and {more()} more</span>
        </li>
      </Show>
    </ul>
  );
}
