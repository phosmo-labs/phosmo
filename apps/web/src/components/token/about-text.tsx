import { For, Show } from "solid-js";

import { formatCount } from "~/lib/format";
import { asMissed, type PageToken } from "~/lib/token";

import { smallPrint } from "./section-card";

/** How often the founders changed the text: "Edited twice". */
export function editsText(edits: number): string {
  if (edits === 0) return "Not edited";
  if (edits === 1) return "Edited once";
  return edits === 2 ? "Edited twice" : `Edited ${formatCount(edits)} times`;
}

/** The founders' own words about the token. */
export function AboutText(props: { token: PageToken }) {
  return (
    <>
      <div class="flex max-w-prose flex-col gap-3 text-base text-text">
        <For
          each={props.token.about}
          fallback={<p class="text-text-muted">The founders didn't add a description.</p>}
        >
          {(paragraph) => <p class="wrap-anywhere">{paragraph}</p>}
        </For>
      </div>
      <p class={smallPrint}>
        <Show
          when={asMissed(props.token)}
          fallback={
            <>
              Founders can edit this text after launch, and every edit stays visible. The launch
              terms on this page can't change.
            </>
          }
        >
          Shown as it was when the countdown started. {props.token.ticker} didn't launch, so it
          can't be edited.
        </Show>
      </p>
    </>
  );
}
