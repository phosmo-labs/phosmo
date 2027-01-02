import BotOff from "@lucide/solid/icons/bot-off";
import CircleDollarSign from "@lucide/solid/icons/circle-dollar-sign";
import Target from "@lucide/solid/icons/target";
import TrendingUp from "@lucide/solid/icons/trending-up";
import Undo2 from "@lucide/solid/icons/undo-2";
import Users from "@lucide/solid/icons/users";
import { dynamic, type JSX } from "@solidjs/web";
import { For } from "solid-js";

import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import { START_MARKET_CAP } from "~/lib/launch-rules";
import type { LaunchType } from "~/lib/token";

import { type SignLook, signs } from "./sign";

// What a sign means, as a card in its light: the icon, the name, one line in
// its colour and a few facts. Create shows the two launch types side by side
// with it, and a token's page the one it has. Founders and buyers read the
// same facts, so none says "you".

type SignFacts = SignLook & {
  name: string;
  /** Its colour as light (`signal-lit`). */
  glow: string;
  line: string;
  /** A few words each, to stay on one line. */
  points: { Icon: SignLook["Icon"]; text: string }[];
};

export const launchTypes: Record<LaunchType, SignFacts> = {
  instant: {
    ...signs.instant,
    name: "Instant launch",
    glow: "[--signal:var(--color-signal-instant-glow)]",
    line: "Trades from its first block.",
    points: [
      {
        Icon: CircleDollarSign,
        text: `Starts at about $${formatCount(START_MARKET_CAP)} market cap`,
      },
      { Icon: Users, text: "Founders can buy before anyone else" },
      { Icon: BotOff, text: "Early buys cost extra, against bots" },
    ],
  },
  auction: {
    ...signs.auction,
    name: "Auction launch",
    glow: "[--signal:var(--color-signal-auction-glow)]",
    line: "Sold over one hour, then it trades.",
    points: [
      { Icon: TrendingUp, text: "The price never falls while it runs" },
      { Icon: Target, text: "Founders can set a minimum to raise" },
      { Icon: Undo2, text: "Below that, bids can be claimed back" },
    ],
  },
};

/** The light and the colour, for the box that `SignCardBody` is in. */
export const signCard = (facts: SignFacts) =>
  cn("border-transparent signal-lit [--glow-at:2rem_2rem]", facts.color, facts.glow);

export function SignCardBody(props: {
  facts: SignFacts;
  /** Its name, as the heading that fits where the card is. */
  title: JSX.Element;
  /** Instead of the facts' own line, for a token that says more exactly. */
  line?: string;
  /** Across from the icon: a badge, or the X. */
  corner?: JSX.Element;
}) {
  const Icon = dynamic(() => props.facts.Icon);
  return (
    <>
      <div class="flex items-start justify-between gap-3">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-current/15 inset-ring inset-ring-current/30">
          <Icon aria-hidden="true" class={cn("size-5 dark:fill-current/30", props.facts.fill)} />
        </span>
        {props.corner}
      </div>
      <div>
        {props.title}
        <p class="text-sm">{props.line ?? props.facts.line}</p>
      </div>
      <ul class="flex flex-col gap-2.5 border-t border-border pt-4 text-sm text-text">
        <For each={props.facts.points}>
          {(point) => (
            <li class="flex gap-2.5">
              <point.Icon
                aria-hidden="true"
                class={cn("mt-0.5 size-4 shrink-0", props.facts.color)}
              />
              {point.text}
            </li>
          )}
        </For>
      </ul>
    </>
  );
}
