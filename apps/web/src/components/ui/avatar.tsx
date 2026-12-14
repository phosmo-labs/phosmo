import {
  AvatarFallback as SdkAvatarFallback,
  AvatarImage as SdkAvatarImage,
  Avatar as SdkAvatar,
} from "@ui-sdk/solid/avatar";
import { For, Show } from "solid-js";

import { cn } from "~/lib/cn";

// A person or wallet: founders, profiles, backers. Without a picture it shows a
// mirrored square pattern made from the address, the same on every visit: it
// tells lookalike addresses apart. `look="gradient"` shows a gradient from the
// address instead, calmer, with initials on top when there is a name.

export type AvatarSize = "sm" | "md" | "lg";

export type AvatarLook = "gradient" | "squares";

export type AvatarProps = {
  src?: string;
  /** Handle or name: the image's alt text and the initials. */
  name?: string;
  /** The wallet address the gradient comes from. */
  address?: string;
  size?: AvatarSize;
  /** The name already shows beside it: hide the avatar from screen readers. */
  decorative?: boolean;
  /** Without a picture: squares (default), or a gradient that carries initials. */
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
        "relative inline-flex shrink-0 overflow-hidden rounded-full bg-surface-2 select-none",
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
        <Show
          when={props.look !== "gradient"}
          fallback={
            <Show when={props.name && props.size !== "sm"}>
              <span aria-hidden="true">{initials(props.name ?? "")}</span>
            </Show>
          }
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 4 4"
            shape-rendering="crispEdges"
            class="absolute inset-0 size-full"
          >
            <For each={avatarSquares(seed())} keyed={false}>
              {(cell) => <rect x={cell().x} y={cell().y} width="1" height="1" fill={cell().fill} />}
            </For>
          </svg>
        </Show>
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
