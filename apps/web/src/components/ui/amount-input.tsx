import type { JSX } from "@solidjs/web";
import { createInputController } from "@ui-sdk/solid/input";
import { children, omit, Show } from "solid-js";

import { Button } from "./button";
import { type ControlSize, Input, InputGroup, type InputProps, InputGroupText } from "./input";

// A token amount as a decimal string ("12.5"), never a JS number: 18-decimal
// amounts don't fit one. Parse it to a bigint where it leaves the UI.

export type AmountInputProps = Omit<
  InputProps,
  "value" | "defaultValue" | "onValueChange" | "size" | "type" | "inputmode" | "controller"
> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Digits allowed after the point; the token's decimals. */
  decimals?: number;
  /** Shows a Max button that fills in this amount, like the wallet balance. */
  max?: string;
  /** The token after the amount, like "MON" or a logo and symbol. */
  symbol?: JSX.Element;
  size?: ControlSize;
};

const pattern = (decimals: number) =>
  decimals > 0 ? new RegExp(`^\\d*(\\.\\d{0,${decimals}})?$`) : /^\d*$/;

export function AmountInput(props: AmountInputProps) {
  const rest = omit(
    props,
    "class",
    "size",
    "value",
    "defaultValue",
    "onValueChange",
    "decimals",
    "max",
    "symbol",
    "placeholder",
  );
  const controller = createInputController();
  // Resolved once, so a logo isn't built twice (see EmptyState).
  const symbol = children(() => props.symbol);
  const valid = (value: string) => pattern(props.decimals ?? 18).test(value);

  return (
    <InputGroup size={props.size} class={props.class}>
      <Input
        {...rest}
        controller={controller}
        type="text"
        inputmode="decimal"
        autocomplete="off"
        spellcheck={false}
        placeholder={props.placeholder ?? "0"}
        value={props.value}
        defaultValue={props.defaultValue}
        class="tabular-nums"
        onValueChange={(value, details) => {
          if (valid(value)) return props.onValueChange?.(value);
          details.cancel();
          // A decimal keypad types the locale's separator, "," in much of
          // Europe: take it as the point once this change is undone.
          const dotted = value.replace(",", ".");
          if (dotted !== value && valid(dotted)) queueMicrotask(() => controller.setValue(dotted));
        }}
      />
      <Show when={props.max}>
        {(max) => (
          <Button
            variant="ghost"
            size="sm"
            disabled={!!props.disabled}
            class="-mr-1.5 h-7 shrink-0 px-2 text-xs text-accent-text"
            onClick={() => controller.setValue(max())}
          >
            Max
          </Button>
        )}
      </Show>
      <Show when={symbol()}>
        <InputGroupText class="font-medium text-text">{symbol()}</InputGroupText>
      </Show>
    </InputGroup>
  );
}
