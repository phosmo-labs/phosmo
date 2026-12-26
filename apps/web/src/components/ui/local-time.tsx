import { createSignal, onSettled, Show } from "solid-js";

import { cn } from "~/lib/cn";
import { formatDateTime, formatTime } from "~/lib/format";

// A time of day in the reader's own time zone, like a launch at "14:32". The
// server doesn't know that zone, so its page keeps the room for the digits
// and the browser fills them in: nothing moves, and nothing wrong shows first.

export type LocalTimeProps = {
  at: Date | number | string;
  class?: string;
};

export function LocalTime(props: LocalTimeProps) {
  const at = () => new Date(props.at);
  const [local, setLocal] = createSignal(false);
  onSettled(() => {
    setLocal(true);
  });
  return (
    <time
      datetime={at().toISOString()}
      title={local() ? formatDateTime(at()) : undefined}
      class={cn("whitespace-nowrap tabular-nums", props.class)}
    >
      <Show when={local()} fallback={<span class="invisible">00:00</span>}>
        {formatTime(at())}
      </Show>
    </time>
  );
}
