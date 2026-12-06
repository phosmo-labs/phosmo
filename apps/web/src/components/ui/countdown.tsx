import { createSignal, onSettled, Show } from "solid-js";

import { cn } from "~/lib/cn";
import { formatDateTime, formatDuration, nextTick } from "~/lib/format";

// Time left until a moment, like a presale's end or a vesting step: the two
// largest units ("3d 4h", "12m 30s"). It ticks each minute, and each second in
// the last hour. The caller adds the context ("left", "until launch").

export type CountdownProps = {
  /** The moment it counts down to. */
  to: Date | number | string;
  /** Shown once that moment has passed; "Ended" by default. */
  ended?: string;
  class?: string;
};

export function Countdown(props: CountdownProps) {
  const end = () => new Date(props.to).getTime();
  const [now, setNow] = createSignal(Date.now());
  // The server's time zone isn't the reader's: the full date waits for the browser.
  const [local, setLocal] = createSignal(false);
  const left = () => end() - now();

  onSettled(() => {
    setLocal(true);
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(Date.now());
      const rest = end() - Date.now();
      // Keeps checking once ended, in case `to` moves.
      timer = setTimeout(tick, rest > 0 ? nextTick(rest) : 60_000);
    };
    tick();
    return () => clearTimeout(timer);
  });

  return (
    <time
      datetime={new Date(end()).toISOString()}
      title={local() ? formatDateTime(new Date(end())) : undefined}
      class={cn("whitespace-nowrap tabular-nums", props.class)}
    >
      <Show when={left() > 0} fallback={props.ended ?? "Ended"}>
        <span aria-hidden="true">{formatDuration(left())}</span>
        <span class="sr-only">{formatDuration(left(), true)}</span>
      </Show>
    </time>
  );
}
