import Check from "@lucide/solid/icons/check";
import Copy from "@lucide/solid/icons/copy";
import { createEffect, createSignal, Show } from "solid-js";

import { cn } from "~/lib/cn";

import { toast } from "./toast";

// A wallet, contract or transaction hash in mono, cut in the middle with "…"
// so both ends stay comparable. A press anywhere on it copies the full value,
// which is also in the title, and its icon turns into a check mark: the answer
// is where the eye already is, so no toast says it again.

export type AddressProps = {
  value: string;
  /** Show the whole value, wrapping, instead of 0x71c4…9a2f. */
  full?: boolean;
  /** A press copies it; on by default. Off inside a link or another button. */
  copyable?: boolean;
  /** What the button calls the value; "address" by default. */
  kind?: string;
  /** Text size: sm (default), xs inside a dense card, or that of the line it stands in. */
  size?: "xs" | "sm" | "inherit";
  class?: string;
};

// The mono is wide: at the size of the line around it, a touch smaller matches.
const sizes = {
  xs: "text-xs",
  sm: "text-sm",
  inherit: "[&>*]:text-[0.9375em]",
} satisfies Record<NonNullable<AddressProps["size"]>, string>;

/** How long the check mark stands in for the copy icon. */
const COPIED_MS = 2000;

export function shortenAddress(value: string) {
  return value.length > 13 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
}

/** Copies text, and says so when it can't: a phone off a secure origin has no clipboard. */
export async function copyToClipboard(text: string, what: string) {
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
        <span class={cn("inline-flex min-w-0 items-center", props.class)}>
          <AddressText value={props.value} full={props.full} size={props.size} />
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
function AddressText(props: Pick<AddressProps, "value" | "full" | "size">) {
  return (
    <span class={sizes[props.size ?? "sm"]}>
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
    if (await copyToClipboard(props.value, kind())) setCopiedAt(Date.now());
  };
  return (
    <span class={cn("relative inline-flex min-w-0", props.class)}>
      <button
        type="button"
        onClick={copy}
        data-copied={copiedAt() ? "" : undefined}
        // A finger needs more than the line's height: the press reaches past it.
        class="group/copy relative inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-xs text-left transition-colors duration-fast ease-out after:absolute after:-inset-x-1.5 after:-inset-y-1.5 hover:text-text"
      >
        <span class="sr-only">Copy {kind()} </span>
        <AddressText value={props.value} full={props.full} size={props.size} />
        <span
          aria-hidden="true"
          class="grid shrink-0 text-text-muted transition-colors duration-fast ease-out *:col-start-1 *:row-start-1 *:size-4 *:transition-[opacity,scale] *:duration-fast *:ease-out group-hover/copy:text-text"
        >
          <Copy class="group-data-copied/copy:scale-50 group-data-copied/copy:opacity-0" />
          <Check class="scale-50 text-success opacity-0 group-data-copied/copy:scale-100 group-data-copied/copy:opacity-100" />
        </span>
      </button>
      {/* The check mark in words, for a screen reader. */}
      <span role="status" class="sr-only">
        {copiedAt() ? `${kind()[0].toUpperCase()}${kind().slice(1)} copied` : ""}
      </span>
    </span>
  );
}
