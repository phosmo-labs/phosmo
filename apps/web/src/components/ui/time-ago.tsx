import { createSignal, onSettled } from "solid-js";

import { cn } from "~/lib/cn";
import { formatDateTime, formatTimeAgo } from "~/lib/format";

// How long ago something happened, like a launch or an activity row: its
// largest unit ("2d ago", "5m ago", or "2d" where space is short), ticking
// each minute. Countdown's counterpart for the past.

export type TimeAgoProps = {
  /** The moment it counts from. */
  from: Date | number | string;
  /** Only the age, "6d", for a dense card; screen readers still hear "6 days ago". */
  short?: boolean;
  class?: string;
};

export function TimeAgo(props: TimeAgoProps) {
  const start = () => new Date(props.from).getTime();
  const [now, setNow] = createSignal(Date.now());
  // The server's time zone isn't the reader's: the full date waits for the browser.
  const [local, setLocal] = createSignal(false);
  const ago = () => now() - start();

  onSettled(() => {
    setLocal(true);
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  });

  return (
    <time
      datetime={new Date(start()).toISOString()}
      title={local() ? formatDateTime(new Date(start())) : undefined}
      class={cn("whitespace-nowrap tabular-nums", props.class)}
    >
      <span aria-hidden="true">{formatTimeAgo(ago(), false, props.short)}</span>
      <span class="sr-only">{formatTimeAgo(ago(), true)}</span>
    </time>
  );
}
