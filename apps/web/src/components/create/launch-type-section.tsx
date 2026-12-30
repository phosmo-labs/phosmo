import BotOff from "@lucide/solid/icons/bot-off";
import CircleDollarSign from "@lucide/solid/icons/circle-dollar-sign";
import Target from "@lucide/solid/icons/target";
import Timer from "@lucide/solid/icons/timer";
import TrendingUp from "@lucide/solid/icons/trending-up";
import Undo2 from "@lucide/solid/icons/undo-2";
import Users from "@lucide/solid/icons/users";
import Zap from "@lucide/solid/icons/zap";
import { dynamic } from "@solidjs/web";
import { For, Show } from "solid-js";

import { TextLink } from "~/components/app/info-page";
import { sectionCard, sectionTitle } from "~/components/token/section-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "~/components/ui/field";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import { START_MARKET_CAP } from "~/lib/launch-rules";
import type { LaunchType } from "~/lib/token";
import { paths } from "~/router";

import { useLaunchForm } from "./create-state";

// How the token launches, in one slim row, with a dialog that says what the
// two types mean. The row takes the colour of the type that is picked. While
// only one is open it is picked already; with a choice to make nothing is,
// and the launch button leads here until the founder has decided.

type TypeFacts = {
  /** On its button. */
  short: string;
  name: string;
  Icon: typeof Zap;
  /** The colour it has everywhere: on Discover's cards and the token page. */
  color: string;
  /** Where its button is on the row, for the light: at the bottom on a phone, else at the end. */
  light: string;
  /** Its colour as light (`signal-lit`). */
  glow: string;
  /** What it means, in the row once it is picked and on its card. */
  line: string;
  /** What a founder gets with it: a few words each, for its card. */
  points: { Icon: typeof Zap; text: string }[];
};

const facts: Record<LaunchType, TypeFacts> = {
  instant: {
    short: "Instant",
    name: "Instant launch",
    Icon: Zap,
    color: "text-signal-instant",
    glow: "[--signal:var(--color-signal-instant-glow)]",
    light: "[--glow-at:27%_calc(100%-2.25rem)] md:[--glow-at:calc(100%-11rem)_50%]",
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
    short: "Auction",
    name: "Auction launch",
    Icon: Timer,
    color: "text-signal-auction",
    glow: "[--signal:var(--color-signal-auction-glow)]",
    light: "[--glow-at:73%_calc(100%-2.25rem)] md:[--glow-at:calc(100%-5rem)_50%]",
    line: "Sold over one hour, then it trades.",
    points: [
      { Icon: TrendingUp, text: "In that hour the price never falls" },
      { Icon: Target, text: "You set the least it has to raise" },
      { Icon: Undo2, text: "Below that, bids can be claimed back" },
    ],
  },
};

const allTypes: LaunchType[] = ["instant", "auction"];

export function LaunchTypeSection() {
  const form = useLaunchForm();
  const isOpen = (type: LaunchType) => form.types().includes(type);
  const error = () => form.errorAt("type");
  const line = () => {
    const type = form.type();
    if (!type) return "Pick how trading starts.";
    return isOpen("auction") ? facts[type].line : `${facts[type].line} Auctions come later.`;
  };
  const picked = () => {
    const type = form.type();
    return type && facts[type];
  };
  return (
    <Card
      class={cn(
        sectionCard,
        "md:py-5",
        picked() && [
          "border-transparent signal-lit",
          picked()?.color,
          picked()?.glow,
          picked()?.light,
        ],
      )}
    >
      <Field
        invalid={Boolean(error())}
        class="grid grid-cols-[minmax(0,1fr)] items-center gap-3 px-(--card-inset) md:grid-cols-[minmax(0,1fr)_auto] md:gap-4"
      >
        <div class="flex flex-col gap-0.5">
          <h2 class="flex">
            <FieldLabel class={sectionTitle}>Launch type</FieldLabel>
          </h2>
          <div class="text-sm text-text-muted">
            <Show
              when={error()}
              fallback={<FieldDescription class="inline">{line()}</FieldDescription>}
            >
              {(text) => (
                <FieldError match class="inline">
                  {text()}.
                </FieldError>
              )}
            </Show>{" "}
            <LaunchTypesDialog />
          </div>
        </div>
        <SegmentedControl
          data-field="type"
          value={form.type() ?? null}
          onValueChange={(type) => type && form.setType(type as LaunchType)}
          class="bg-well inset-ring inset-ring-well-edge aria-invalid:inset-ring-transparent max-md:w-full"
        >
          <For each={allTypes}>
            {(type) => {
              const { Icon, short, color } = facts[type];
              return (
                <SegmentedControlItem value={type} disabled={!isOpen(type)} class="group/type">
                  <Icon
                    aria-hidden="true"
                    class={cn("group-data-checked/type:fill-current/30", color)}
                  />
                  {short}
                </SegmentedControlItem>
              );
            }}
          </For>
        </SegmentedControl>
      </Field>
    </Card>
  );
}

function LaunchTypesDialog() {
  const form = useLaunchForm();
  const later = (type: LaunchType) => !form.types().includes(type);
  return (
    <Dialog>
      <DialogTrigger
        render={(part) => (
          <Button
            {...part}
            variant="link"
            class="relative inline text-sm text-text underline decoration-border-strong underline-offset-4 not-unavailable:hover:decoration-current pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-3"
          >
            How they differ
          </Button>
        )}
      />
      <DialogContent class="w-[min(42rem,calc(100%-2rem))]">
        <DialogHeader>
          <DialogTitle>Launch types</DialogTitle>
          <DialogDescription>
            {later("auction")
              ? "Phosmo opens with instant launches."
              : "Two ways for a token to start trading."}
          </DialogDescription>
        </DialogHeader>
        <div class="grid gap-3 sm:grid-cols-2">
          <For each={allTypes}>
            {(type) => <TypeCard facts={facts[type]} later={later(type)} />}
          </For>
        </div>
        <p class="text-sm text-text-muted">
          Both cost the same and lock the pool for good.{" "}
          <TextLink href={paths["how-it-works"]()} newTab class="text-sm">
            How it works
          </TextLink>
        </p>
      </DialogContent>
    </Dialog>
  );
}

/** One type as a card in its light: what it is in a line, and what comes with it. */
function TypeCard(props: { facts: TypeFacts; later: boolean }) {
  const Icon = dynamic(() => props.facts.Icon);
  return (
    <section
      class={cn(
        "flex flex-col gap-4 rounded-xl border border-transparent signal-lit p-4 [--glow-at:2rem_2rem] [--lit-surface:light-dark(var(--color-surface),var(--color-surface-2))]",
        props.facts.color,
        props.facts.glow,
      )}
    >
      <div class="flex items-start justify-between gap-3">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-current/15 inset-ring inset-ring-current/30">
          <Icon aria-hidden="true" class="size-5 fill-current/30" />
        </span>
        <Show when={props.later}>
          <Badge>Coming later</Badge>
        </Show>
      </div>
      <div>
        <h3 class="text-base font-semibold text-text">{props.facts.name}</h3>
        <p class="text-sm">{props.facts.line}</p>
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
    </section>
  );
}
