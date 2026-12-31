import type { JSX } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { isAddress } from "viem";

import { Button } from "~/components/ui/button";
import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { cn } from "~/lib/cn";
import { newWalletError } from "~/lib/launch-draft";

import { useLaunchForm } from "./create-state";
import { RowClose } from "./row-close";

type AddWalletProps = {
  /** What a new one becomes: a founder, or a wallet that only gets a part of the fee. */
  to: "founders" | "wallets";
  /** The button that opens the field, its icon included. */
  children: JSX.Element;
  /** Beside the button. */
  note: JSX.Element;
  /** The note comes first, with the button at the end of the line. */
  noteFirst?: boolean;
  onAdd: (address: string) => void;
};

/** A button that turns into a field for a wallet's address: a co-founder's, or one that gets a part of the fee. */
export function AddWallet(props: AddWalletProps) {
  const form = useLaunchForm();
  const [open, setOpen] = createSignal(false);
  const [text, setText] = createSignal("");
  const [error, setError] = createSignal<string | undefined>(undefined);
  let box: HTMLDivElement | undefined;

  const show = (next: boolean) => {
    setText("");
    setError(undefined);
    setOpen(next);
    flush();
    box?.querySelector<HTMLElement>(next ? "input" : "button")?.focus();
  };
  const add = () => {
    const address = text().trim();
    const wrong = newWalletError(form.draft, address, isAddress, form.issuer());
    if (wrong) {
      setError(wrong);
      box?.querySelector("input")?.focus();
      return;
    }
    show(false);
    props.onAdd(address);
  };

  return (
    <div ref={(el) => (box = el)}>
      <Show
        when={open()}
        fallback={
          <div class="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              data-adds={props.to}
              class={cn("max-md:h-10 [&_svg]:size-4", props.noteFirst && "order-1")}
              onClick={() => show(true)}
            >
              {props.children}
            </Button>
            {props.note}
          </div>
        }
      >
        <form
          novalidate
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <Field invalid={Boolean(error())}>
            <FieldLabel>Wallet address</FieldLabel>
            <div class="flex gap-2">
              <Input
                class="font-mono"
                placeholder="0x…"
                autocomplete="off"
                autocapitalize="none"
                spellcheck={false}
                value={text()}
                onValueChange={(value) => {
                  setText(value);
                  setError(undefined);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") show(false);
                }}
              />
              <Button type="submit" variant="secondary">
                Add
              </Button>
              <RowClose label="Cancel" onClick={() => show(false)} />
            </div>
            <Show when={error()}>{(wrong) => <FieldError match>{wrong()}</FieldError>}</Show>
          </Field>
        </form>
      </Show>
    </div>
  );
}
