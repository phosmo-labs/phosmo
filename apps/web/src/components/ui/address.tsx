import Check from "@lucide/solid/icons/check";
import Copy from "@lucide/solid/icons/copy";
import { createEffect, createSignal, Show } from "solid-js";

import { cn } from "~/lib/cn";

import { IconButton } from "./icon-button";
import { toast } from "./toast";

// A wallet, contract or transaction hash in mono, cut in the middle with "…"
// so both ends stay comparable, with a button that copies the full value, which
// is also in the title. Its icon turns into a check mark: the answer is where
// the eye already is, so no toast says it again.

export type AddressProps = {
  value: string;
  /** Show the whole value, wrapping, instead of 0x71c4…9a2f. */
  full?: boolean;
  /** Can be copied; on by default. Off inside a link or another button. */
  copyable?: boolean;
  /**
   * The text is part of the button, for an address in a line of facts, where a
   * button of its own would be a box among words. Otherwise only the icon is.
   */
  whole?: boolean;
  /** What the button calls the value; "address" by default. */
  kind?: string;
  /** Text size: sm (default), xs inside a dense card, or that of the line it stands in. */
  size?: "xs" | "sm" | "inherit";
  class?: string;
};

const sizes = {
  xs: "text-xs",
  sm: "text-sm",
  inherit: "",
} satisfies Record<NonNullable<AddressProps["size"]>, string>;

// A box as tall as a capital, standing on the baseline: what is centred on it is
// centred on the letters, at any size. The middle of the line is up to a pixel
// lower. What it holds is out of the flow, so it neither makes the row taller
// nor lends the box its own baseline.
const onLetters = "relative h-[1cap] shrink-0";
const centred = "absolute top-1/2 left-0 -translate-y-1/2";

/** How long the check mark stands in for the copy icon. */
const COPIED_MS = 2000;

export function shortenAddress(value: string) {
  return value.length > 13 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
}

/** Copies text and says so in a toast. */
export function copyToClipboard(text: string, what: string) {
  void writeClipboard(text, what).then(
    (copied) => copied && toast(`${what[0].toUpperCase()}${what.slice(1)} copied`),
  );
}

/** Copies text, with a toast only when it can't: a phone off a secure origin has no clipboard. */
async function writeClipboard(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    toast.error(`Couldn't copy the ${what}`);
    return false;
  }
}

export function Address(props: AddressProps) {
  return (
    <Show
      when={props.copyable ?? true}
      fallback={
        <span class={cn("inline-flex min-w-0", sizes[props.size ?? "sm"], props.class)}>
          <AddressText value={props.value} full={props.full} />
        </span>
      }
    >
      <CopyableAddress {...props} />
    </Show>
  );
}

/**
 * The outer span's line is the text font's, and the mono sits on its baseline:
 * on a line of its own it stands a pixel lower than its row.
 */
function AddressText(props: Pick<AddressProps, "value" | "full">) {
  return (
    <span class="min-w-0">
      <span
        title={props.full ? undefined : props.value}
        class={cn("font-mono leading-none", props.full ? "break-all" : "whitespace-nowrap")}
      >
        {props.full ? props.value : shortenAddress(props.value)}
      </span>
    </span>
  );
}

function CopyableAddress(props: AddressProps) {
  const kind = () => props.kind ?? "address";
  // When it was last copied, and 0 again once the check mark has stood its time.
  const [copiedAt, setCopiedAt] = createSignal(0);
  createEffect(copiedAt, (at) => {
    if (!at) return;
    const timer = setTimeout(() => setCopiedAt(0), COPIED_MS);
    return () => clearTimeout(timer);
  });
  const copy = async () => {
    if (await writeClipboard(props.value, kind())) setCopiedAt(Date.now());
  };
  return (
    <span
      class={cn(
        "relative inline-flex min-w-0 items-baseline gap-1",
        sizes[props.size ?? "sm"],
        props.class,
      )}
    >
      <Show
        when={props.whole}
        fallback={
          <>
            <AddressText value={props.value} full={props.full} />
            <span class={cn(onLetters, "w-8")}>
              {/* Not the button itself: a press moves that with translate too. */}
              <span class={centred}>
                <IconButton
                  label={`Copy ${kind()}`}
                  variant="ghost"
                  size="sm"
                  onClick={copy}
                  data-copied={copiedAt() ? "" : undefined}
                  class="group/copy text-text-muted hover:text-text [&_svg]:size-3.5"
                >
                  <CopyMark class="size-3.5" />
                </IconButton>
              </span>
            </span>
          </>
        }
      >
        <button
          type="button"
          onClick={copy}
          data-copied={copiedAt() ? "" : undefined}
          // A finger needs more than the line's height: the press reaches past it.
          class="group/copy relative inline-flex min-w-0 cursor-pointer items-baseline gap-[0.4em] rounded-xs text-left transition-colors duration-fast ease-out after:absolute after:-inset-x-1.5 after:-inset-y-1.5 hover:text-text"
        >
          <span class="sr-only">Copy {kind()} </span>
          <AddressText value={props.value} full={props.full} />
          <span class={cn(onLetters, "w-[0.875em]")}>
            <CopyMark class={cn(centred, "size-[0.875em]")} />
          </span>
        </button>
      </Show>
      {/* The check mark in words, for a screen reader. */}
      <span role="status" class="sr-only">
        {copiedAt() ? `${kind()[0].toUpperCase()}${kind().slice(1)} copied` : ""}
      </span>
    </span>
  );
}

/** The copy icon, and the check mark that stands in for it while its button is `data-copied`. */
function CopyMark(props: { class: string }) {
  return (
    <span
      aria-hidden="true"
      class={cn(
        "relative block shrink-0 *:absolute *:inset-0 *:size-full *:transition-[opacity,scale] *:duration-fast *:ease-out",
        props.class,
      )}
    >
      <Copy class="group-data-copied/copy:scale-50 group-data-copied/copy:opacity-0" />
      <Check class="scale-50 text-success opacity-0 group-data-copied/copy:scale-100 group-data-copied/copy:opacity-100" />
    </span>
  );
}
