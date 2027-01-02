import Droplet from "@lucide/solid/icons/droplet";
import Lock from "@lucide/solid/icons/lock";
import Timer from "@lucide/solid/icons/timer";
import Zap from "@lucide/solid/icons/zap";
import { dynamic } from "@solidjs/web";

import { cn } from "~/lib/cn";
import type { LaunchType } from "~/lib/token";

// The signs a token carries on its card and its page, each an icon in the one
// colour it has everywhere: the founders' locks, LP support and how it
// launched. The pages that explain them show the same ones, so a reader knows
// them again.

export type SignKey = "locks" | "support" | LaunchType;

export type SignLook = {
  Icon: typeof Lock;
  color: string;
  /** What fills the icon in light, so that it has its colour at 12px too. */
  fill?: string;
  /** In its place on the coloured band of a card, where a soft fill turns grey. */
  bandFill?: string;
};

export const signs = {
  // Only its body: with the shackle filled too, a lock turns into a blob.
  locks: {
    Icon: Lock,
    color: "text-signal-locks",
    fill: "[&>rect]:fill-signal-locks-fill/35",
    bandFill: "[&>rect]:fill-signal-locks-fill",
  },
  // One drop, not two: at 12px a second one is a smudge beside the first.
  support: {
    Icon: Droplet,
    color: "text-signal-support",
    fill: "fill-signal-support-fill/35",
    bandFill: "fill-signal-support-fill",
  },
  instant: { Icon: Zap, color: "text-signal-instant", fill: "fill-signal-instant-fill" },
  auction: { Icon: Timer, color: "text-signal-auction", fill: "fill-signal-auction-fill" },
} satisfies Record<SignKey, SignLook>;

/** Decorative: the words beside it say the same. */
export function Sign(props: { of: SignKey | SignLook; onBand?: boolean; class?: string }) {
  const look = (): SignLook => (typeof props.of === "string" ? signs[props.of] : props.of);
  const Icon = dynamic(() => look().Icon);
  return (
    <Icon
      aria-hidden="true"
      class={cn(
        "shrink-0",
        look().color,
        (props.onBand && look().bandFill) || look().fill,
        props.class,
      )}
    />
  );
}
