import Copy from "@lucide/solid/icons/copy";
import { Show } from "solid-js";

import { cn } from "~/lib/cn";

import { IconButton } from "./icon-button";
import { toast } from "./toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

// A wallet, contract or transaction hash in mono, cut in the middle with "…"
// so both ends stay comparable, with a copy button. The full value is in the
// title and goes to the clipboard.

export type AddressProps = {
  value: string;
  /** Show the whole value, wrapping, instead of 0x71c4…9a2f. */
  full?: boolean;
  /** The copy button; on by default. */
  copyable?: boolean;
  /** What the copy button and its toast call the value; "address" by default. */
  kind?: string;
  /** Text size: sm (default), or xs inside a dense card. */
  size?: "xs" | "sm";
  class?: string;
};

export function shortenAddress(value: string) {
  return value.length > 13 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
}

/** Copies text and says so in a toast; a phone off a secure origin has no clipboard. */
export function copyToClipboard(text: string, what: string) {
  const copied = navigator.clipboard?.writeText(text) ?? Promise.reject(new Error("No clipboard"));
  copied.then(
    () => toast(`${what[0].toUpperCase()}${what.slice(1)} copied`),
    () => toast.error(`Couldn't copy the ${what}`),
  );
}

export function Address(props: AddressProps) {
  const kind = () => props.kind ?? "address";
  return (
    <span class={cn("inline-flex min-w-0 items-center gap-1", props.class)}>
      <span
        title={props.full ? undefined : props.value}
        class={cn(
          "font-mono",
          props.size === "xs" ? "text-xs" : "text-sm",
          props.full && "break-all",
        )}
      >
        {props.full ? props.value : shortenAddress(props.value)}
      </span>
      <Show when={props.copyable ?? true}>
        <Tooltip>
          <TooltipTrigger
            onClick={() => copyToClipboard(props.value, kind())}
            render={(part) => (
              <IconButton {...part} label={`Copy ${kind()}`} variant="ghost" size="sm">
                <Copy aria-hidden="true" />
              </IconButton>
            )}
          />
          <TooltipContent>Copy {kind()}</TooltipContent>
        </Tooltip>
      </Show>
    </span>
  );
}
