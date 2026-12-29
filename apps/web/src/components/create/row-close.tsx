import X from "@lucide/solid/icons/x";

import { IconButton } from "~/components/ui/icon-button";

/**
 * The X at the end of a row in a list of wallets: removes it, or closes the
 * field that adds one. It ends on the card's edge, so every X in a card stands
 * in one column, on a phone the one of the steppers' plus below it.
 */
export function RowClose(props: { label: string; onClick: () => void }) {
  return (
    <IconButton
      label={props.label}
      variant="ghost"
      size="sm"
      class="self-center text-text-muted after:absolute after:-inset-0.5 max-md:size-10"
      onClick={() => props.onClick()}
    >
      <X aria-hidden="true" />
    </IconButton>
  );
}

/** The same room, in a row that has nothing to remove. */
export const rowCloseGap = "w-8 max-md:w-10";
