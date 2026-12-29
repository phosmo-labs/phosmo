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
import { Field, FieldDescription, FieldLabel } from "~/components/ui/field";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import { START_MARKET_CAP } from "~/lib/launch-rules";
import { paths } from "~/router";

// How the token launches, in one slim row, with a dialog that says what the
// two types mean. Auctions have no contract yet, so theirs can't be picked and
// the draft doesn't hold the choice. Once they open, nothing may be picked for
// the founder any more (docs/open-tasks.md, "Auction launch").

type TypeFacts = {
  name: string;
  Icon: typeof Zap;
  /** The colour it has everywhere: on Discover's cards and the token page. */
  color: string;
  later?: boolean;
  points: string[];
};

const launchTypes: TypeFacts[] = [
  {
    name: "Instant launch",
    Icon: Zap,
    color: "text-signal-instant",
    points: [
      `Anyone can trade it from its first block, starting at a market cap of about $${formatCount(START_MARKET_CAP)}.`,
      "You and your co-founders can buy first, as part of the launch.",
      "For about 15 seconds buying costs extra, to make it a bad deal for bots.",
    ],
  },
  {
    name: "Auction launch",
    Icon: Timer,
    color: "text-signal-auction",
    later: true,
    points: [
      "Tokens are sold bit by bit over one hour. The price follows demand and can't fall.",
      "You set the least it has to raise. If it misses that, every bid can be claimed back.",
      "Then the money raised opens the pool at the final price, and anyone can trade.",
    ],
  },
];

export function LaunchTypeSection() {
  return (
    <Card class={cn(sectionCard, "md:py-5")}>
      {/* The text has the whole width on a phone, and stands beside the control from the tablet up. */}
      <Field class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-(--card-inset) md:gap-y-0.5">
        <h2 class="flex">
          <FieldLabel class={sectionTitle}>Launch type</FieldLabel>
        </h2>
        <SegmentedControl value="instant" class="md:row-span-2">
          <SegmentedControlItem value="instant">Instant</SegmentedControlItem>
          <SegmentedControlItem value="auction" disabled>
            Auction
          </SegmentedControlItem>
        </SegmentedControl>
        <div class="text-sm text-text-muted max-md:col-span-2">
          <FieldDescription class="inline">
            Trades from its first block. Auctions come later.
          </FieldDescription>{" "}
          <LaunchTypesDialog />
        </div>
      </Field>
    </Card>
  );
}

function LaunchTypesDialog() {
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
          <DialogDescription>Phosmo opens with instant launches.</DialogDescription>
        </DialogHeader>
        <div class="flex flex-col gap-3">
          <For each={launchTypes}>{(facts) => <TypeCard facts={facts} />}</For>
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
function TypeCard(props: { facts: TypeFacts }) {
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
        <Show when={props.facts.later}>
          <Badge>Coming later</Badge>
        </Show>
      </div>
      <ul class="flex list-disc flex-col gap-1.5 pl-4 text-sm text-text-muted marker:text-text-disabled">
        <For each={props.facts.points}>{(point) => <li class="pl-1">{point}</li>}</For>
      </ul>
    </section>
  );
}
