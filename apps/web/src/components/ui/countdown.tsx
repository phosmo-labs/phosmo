import type { JSX } from "@solidjs/web";
import { createSignal, onSettled, Show } from "solid-js";

import { cn } from "~/lib/cn";
import { formatClock, formatDateTime, formatDuration, nextTick } from "~/lib/format";

// Time left until a moment, like a launch or a vesting step: the two largest
// units ("3d 4h", "12m 30s"), only the largest in a list ("3d"), or a clock
// for a countdown of minutes or a few hours ("12:41", "2:47:10"). It ticks
// each minute, and each second in the last hour or as a clock. The caller adds the
// context ("left", "until launch"), or passes a `prefix` that goes away with
// the time once it ends ("Ends in 3d", then "Closed"), or a `suffix` ("3d left").

export type CountdownProps = {
  /** The moment it counts down to. In its last hour the element gets `data-soon`, to stand out in a list. */
  to: Date | number | string;
  /** Shown once that moment has passed, in place of the prefix and the time; "Ended" by default. An element to style it apart. */
  ended?: JSX.Element;
  /** Words before the time while it counts, like "Ends in ". */
  prefix?: string;
  /** Words after the time while it counts, like " left"; an element to style them apart. */
  suffix?: JSX.Element;
  /** 1 keeps only the largest unit ("14h"), for a list; 2 by default ("14h 22m"). */
  units?: 1 | 2;
  /** A clock, "12:41" (with hours "1:02:09"), in place of units: a short countdown in full view. */
  clock?: boolean;
  class?: string;
};

const HOUR = 3_600_000;

export function Countdown(props: CountdownProps) {
  const end = () => new Date(props.to).getTime();
  const [now, setNow] = createSignal(Date.now());
  // The server's time zone isn't the reader's: the full date waits for the
  // browser. So does the end: when it passes while the page is on its way, the
  // browser would look for markup the server never sent.
  const [local, setLocal] = createSignal(false);
  const left = () => Math.max(0, end() - now());

  onSettled(() => {
    setLocal(true);
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(Date.now());
      const rest = end() - Date.now();
      // Keeps checking once ended, in case `to` moves.
      timer = setTimeout(tick, rest > 0 ? nextTick(rest, props.clock) : 60_000);
    };
    tick();
    return () => clearTimeout(timer);
  });

  return (
    <time
      datetime={new Date(end()).toISOString()}
      data-soon={left() > 0 && left() <= HOUR ? "" : undefined}
      title={local() ? formatDateTime(new Date(end())) : undefined}
      class={cn("whitespace-nowrap tabular-nums", props.class)}
    >
      <Show when={left() > 0 || !local()} fallback={props.ended ?? "Ended"}>
        {props.prefix}
        <span aria-hidden="true">
          {props.clock ? formatClock(left()) : formatDuration(left(), false, props.units)}
        </span>
        <span class="sr-only">{formatDuration(left(), true, props.units)}</span>
        {props.suffix}
      </Show>
    </time>
  );
}
