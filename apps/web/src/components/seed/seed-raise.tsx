import { Match, Switch } from "solid-js";

import {
  RaiseBar,
  type RaiseBarSize,
  raiseStage,
  type RaiseStage,
} from "~/components/ui/raise-bar";
import { cn } from "~/lib/cn";
import { formatAmount, formatCount } from "~/lib/format";
import { monNumber, percentOfMinimum, raised, type Seed } from "~/lib/seed";

// A seed's raise wherever a list shows it: the bar (RaiseBar, with the
// minimum explained in a tip on desktop) and the percent of the minimum in
// the bar's colours. Touch gets no tip: the seed page explains the line.

type RaiseSeed = Pick<Seed, "stage" | "committed" | "minimum" | "maximum">;

const whole = (value: bigint) => `${formatAmount(value, { fractionDigits: 0 })} MON`;

const failed = (seed: RaiseSeed) => seed.stage === "missed" || seed.stage === "refunding";

/** Where the raise stands against its minimum and maximum. */
export function seedRaiseStage(seed: RaiseSeed): RaiseStage {
  return raiseStage(monNumber(seed.committed), monNumber(seed.minimum), monNumber(seed.maximum));
}

/** What the bar says to a screen reader. */
export function raiseLabel(seed: RaiseSeed): string {
  if (seed.stage === "upcoming") return `Not open yet, ${whole(seed.minimum)} minimum`;
  return `${whole(seed.committed)} committed, ${formatCount(percentOfMinimum(seed))}% of the ${whole(seed.minimum)} minimum`;
}

/** The tip on the minimum line: the minimum, whether it was met, and what that means. */
export function MinimumTip(props: { seed: RaiseSeed }) {
  const left = () => props.seed.minimum - props.seed.committed;
  const room = () => props.seed.maximum - props.seed.committed;
  return (
    <Switch>
      <Match when={props.seed.stage === "upcoming"}>
        <strong>Minimum {whole(props.seed.minimum)}</strong>
        If backers commit at least this much before the window closes, the token launches. If not,
        everyone is refunded in full.
      </Match>
      <Match when={props.seed.stage === "missed"}>
        <strong>Minimum {whole(props.seed.minimum)}, missed</strong>
        The window closed below it, so every backer is refunded in full.
      </Match>
      <Match when={props.seed.stage === "refunding"}>
        <strong>Minimum {whole(props.seed.minimum)}, reached</strong>
        The launch failed anyway, so every backer is refunded in full.
      </Match>
      <Match when={props.seed.stage === "launched"}>
        <strong>Minimum {whole(props.seed.minimum)}, reached</strong>
        The token launched with {whole(raised(props.seed))} raised.
      </Match>
      <Match when={left() > 0n}>
        <strong>Minimum {whole(props.seed.minimum)}</strong>
        {whole(left())} to go. If the window closes below it, everyone is refunded in full.
      </Match>
      <Match when={room() <= 0n}>
        <strong>Maximum {whole(props.seed.maximum)}, reached</strong>
        The token launches when the window closes. Commits past the maximum go back to their
        backers.
      </Match>
      <Match when>
        <strong>Minimum {whole(props.seed.minimum)}, reached</strong>
        The token launches when the window closes. {whole(room())} of room left before the{" "}
        {whole(props.seed.maximum)} maximum.
      </Match>
    </Switch>
  );
}

export function SeedRaiseBar(props: {
  seed: RaiseSeed;
  size?: RaiseBarSize;
  /** The tip on the minimum line; off in the phone's list. */
  tip?: boolean;
  class?: string;
}) {
  return (
    <RaiseBar
      aria-label="Raise"
      value={props.seed.stage === "upcoming" ? 0 : monNumber(props.seed.committed)}
      minimum={monNumber(props.seed.minimum)}
      maximum={monNumber(props.seed.maximum)}
      muted={failed(props.seed)}
      size={props.size}
      getValueLabel={() => raiseLabel(props.seed)}
      minimumTip={props.tip === false ? undefined : <MinimumTip seed={props.seed} />}
      class={props.class}
    />
  );
}

const percentColors = {
  below: "text-text",
  past: "text-accent-text",
  full: "text-raise-full",
} satisfies Record<RaiseStage, string>;

/** "140%" of the minimum, in the bar's colour: text below it, blue past it, lilac at the maximum, grey once failed. */
export function RaisePercent(props: { seed: RaiseSeed; class?: string }) {
  return (
    <span
      class={cn(
        "font-semibold",
        failed(props.seed) ? "text-text-disabled" : percentColors[seedRaiseStage(props.seed)],
        props.class,
      )}
    >
      {formatCount(percentOfMinimum(props.seed))}%
    </span>
  );
}
