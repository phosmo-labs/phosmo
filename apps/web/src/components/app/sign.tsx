import Droplets from "@lucide/solid/icons/droplets";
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

export type SignLook = { Icon: typeof Lock; color: string };

export const signs = {
  locks: { Icon: Lock, color: "text-signal-locks" },
  support: { Icon: Droplets, color: "text-signal-support" },
  instant: { Icon: Zap, color: "text-signal-instant" },
  auction: { Icon: Timer, color: "text-signal-auction" },
} satisfies Record<SignKey, SignLook>;

/** Decorative: the words beside it say the same. */
export function Sign(props: { of: SignKey | SignLook; class?: string }) {
  const look = () => (typeof props.of === "string" ? signs[props.of] : props.of);
  const Icon = dynamic(() => look().Icon);
  return <Icon aria-hidden="true" class={cn("shrink-0", look().color, props.class)} />;
}
