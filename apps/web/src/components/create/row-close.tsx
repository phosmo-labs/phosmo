import X from "@lucide/solid/icons/x";

import { IconButton } from "~/components/ui/icon-button";

/**
 * The X at the end of a row in a list of wallets: removes it, or closes the
 * field that adds one. Every X in a card stands in one column: on the card's
 * edge, or on a phone in the middle above the steppers' plus. It is quieter
 * than those keys, so its shape is smaller, but as easy to touch.
 */
export function RowClose(props: {
  label: string;
  /** It takes the row out, so it turns red under the pointer. */
  removes?: boolean;
  onClick: () => void;
}) {
  return (
    <IconButton
      label={props.label}
      variant={props.removes ? "ghost-danger" : "ghost"}
      size="sm"
      class="self-center text-text-muted after:absolute after:-inset-0.5 max-md:mx-1 max-md:after:-inset-1.5"
      onClick={() => props.onClick()}
    >
      <X aria-hidden="true" />
    </IconButton>
  );
}

/** The same room, in a row that has nothing to remove. */
export const rowCloseGap = "w-8 max-md:w-10";
