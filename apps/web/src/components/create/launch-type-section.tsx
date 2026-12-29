import Timer from "@lucide/solid/icons/timer";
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
  /** Its light on the row, from where its button is: at the bottom on a phone, else at the end. */
  light: string;
  /** What it means, in the row once it is picked. */
  line: string;
  points: string[];
};

const facts: Record<LaunchType, TypeFacts> = {
  instant: {
    short: "Instant",
    name: "Instant launch",
    Icon: Zap,
    color: "text-signal-instant",
    light:
      "[--glow-at:27%_calc(100%-2.25rem)] [--signal:var(--color-signal-instant-glow)] md:[--glow-at:calc(100%-11rem)_50%]",
    line: "Trades from its first block.",
    points: [
      `Anyone can trade it from its first block, starting at a market cap of about $${formatCount(START_MARKET_CAP)}.`,
      "You and your co-founders can buy first, as part of the launch.",
      "For about 15 seconds buying costs extra, to make it a bad deal for bots.",
    ],
  },
  auction: {
    short: "Auction",
    name: "Auction launch",
    Icon: Timer,
    color: "text-signal-auction",
    light:
      "[--glow-at:73%_calc(100%-2.25rem)] [--signal:var(--color-signal-auction-glow)] md:[--glow-at:calc(100%-5rem)_50%]",
    line: "Sold over one hour, then it trades.",
    points: [
      "Tokens are sold bit by bit over one hour. The price follows demand and can't fall.",
      "You set the least it has to raise. If it misses that, every bid can be claimed back.",
      "Then the money raised opens the pool at the final price, and anyone can trade.",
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
        picked() && ["signal-lit", picked()?.color, picked()?.light],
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
          class="max-md:w-full"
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Launch types</DialogTitle>
          <DialogDescription>
            {later("auction")
              ? "Phosmo opens with instant launches."
              : "Two ways for a token to start trading."}
          </DialogDescription>
        </DialogHeader>
        <div class="flex flex-col gap-3">
          <For each={allTypes}>
            {(type) => <TypeCard facts={facts[type]} later={later(type)} />}
          </For>
        </div>
        <p class="text-sm text-text-muted">
          Both cost the same and lock the pool for good.{" "}
          <TextLink href={paths["how-it-works"]()} class="text-sm">
            How it works
          </TextLink>
        </p>
      </DialogContent>
    </Dialog>
  );
}

/** One type as a card: its icon in its colour, its name and what it means. */
function TypeCard(props: { facts: TypeFacts; later: boolean }) {
  const Icon = dynamic(() => props.facts.Icon);
  return (
    <section class="flex flex-col gap-3 rounded-xl border border-border bg-surface-2 p-4">
      <div class="flex items-center gap-2.5">
        <span
          class={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full signal-disc [--color-bg:var(--color-surface-2)]",
            props.facts.color,
          )}
        >
          <Icon aria-hidden="true" class="size-4" />
        </span>
        <h3 class="min-w-0 flex-1 text-base font-semibold">{props.facts.name}</h3>
        <Show when={props.later}>
          <Badge>Coming later</Badge>
        </Show>
      </div>
      <ul class="flex list-disc flex-col gap-1.5 pl-4 text-sm text-text-muted marker:text-text-disabled">
        <For each={props.facts.points}>{(point) => <li class="pl-1">{point}</li>}</For>
      </ul>
    </section>
  );
}
