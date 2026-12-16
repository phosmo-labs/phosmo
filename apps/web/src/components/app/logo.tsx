import { For } from "solid-js";

import { lockupFin, lockupViewBox, lockupWordmark } from "~/brand/marks";
import { cn } from "~/lib/cn";
import { paths } from "~/router";

// The lockup in the header, linking home: the fin, then the wordmark, in the
// text colour of either theme. The marks are brand files (~/brand).

export function Logo(props: { class?: string }) {
  return (
    <a
      href={paths()}
      aria-label="Phosmo"
      class={cn("inline-flex shrink-0 items-center rounded-sm text-text", props.class)}
    >
      <svg
        viewBox={lockupViewBox}
        aria-hidden="true"
        class="h-4.5 w-auto fill-current"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d={lockupFin} />
        <For each={lockupWordmark}>{(d) => <path d={d} />}</For>
      </svg>
    </a>
  );
}
