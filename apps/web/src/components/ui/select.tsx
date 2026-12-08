import Check from "@lucide/solid/icons/check";
import ChevronDown from "@lucide/solid/icons/chevron-down";
import type { ComponentProps, JSX } from "@solidjs/web";
import {
  SelectContent as SdkSelectContent,
  SelectItemIndicator as SdkSelectItemIndicator,
  SelectItemText as SdkSelectItemText,
  SelectItem as SdkSelectItem,
  SelectTrigger as SdkSelectTrigger,
  SelectValue as SdkSelectValue,
  Select as SdkSelect,
} from "@ui-sdk/solid/select";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { type ControlSize, controlBase, controlSizes } from "./input";
import { floating, floatingMotion, item, sheet, type SheetLook } from "./popup";

// One choice from a list that opens in a popup, like the Discover sort.
// Select > SelectTrigger > SelectValue, then SelectContent > SelectItem.
// In a Field, the FieldLabel names the trigger.

/**
 * The root: `value`/`defaultValue`/`onValueChange`, `placeholder`, `name`.
 * Beside its trigger on a phone too; `presentation="auto"` makes a long list
 * a sheet there.
 */
export const Select = SdkSelect;

export type SelectTriggerProps = Omit<ComponentProps<typeof SdkSelectTrigger>, "class" | "size"> & {
  size?: ControlSize;
  class?: string;
};

export function SelectTrigger(props: SelectTriggerProps) {
  const rest = omit(props, "class", "size", "children");
  return (
    <SdkSelectTrigger
      {...rest}
      data-size={props.size ?? "md"}
      class={cn(
        controlBase,
        controlSizes[props.size ?? "md"],
        "flex cursor-pointer items-center justify-between gap-2 text-left not-data-disabled:hover:bg-surface-hover data-placeholder:text-text-muted popup-open:bg-surface-hover",
        props.class,
      )}
    >
      {props.children}
      <ChevronDown
        aria-hidden="true"
        class="size-4 shrink-0 text-text-muted transition-transform duration-fast ease-out in-data-open:rotate-180"
      />
    </SdkSelectTrigger>
  );
}

export function SelectValue(
  props: Omit<ComponentProps<typeof SdkSelectValue>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return <SdkSelectValue {...rest} class={cn("min-w-0 flex-1 truncate", props.class)} />;
}

export type SelectContentProps = Omit<ComponentProps<typeof SdkSelectContent>, "class"> & {
  class?: string;
  /** How it sits when shown as a sheet. */
  sheetLook?: SheetLook;
};

export function SelectContent(props: SelectContentProps) {
  const rest = omit(props, "class", "sideOffset", "sheetLook");
  return (
    <SdkSelectContent
      {...rest}
      data-sheet-look={props.sheetLook}
      data-hover-lock=""
      sideOffset={props.sideOffset ?? 4}
      class={cn(
        floating,
        floatingMotion,
        "max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto p-1",
        sheet,
        "sheet:px-2",
        props.class,
      )}
    />
  );
}

export type SelectItemProps = Omit<ComponentProps<typeof SdkSelectItem>, "class" | "children"> & {
  class?: string;
  children?: JSX.Element;
};

export function SelectItem(props: SelectItemProps) {
  const rest = omit(props, "class", "children");
  return (
    <SdkSelectItem {...rest} class={cn(item, "pr-8", props.class)}>
      <SdkSelectItemText class="truncate">{props.children}</SdkSelectItemText>
      <SdkSelectItemIndicator class="absolute right-2 flex items-center text-accent-text [&>svg]:size-4">
        <Check aria-hidden="true" />
      </SdkSelectItemIndicator>
    </SdkSelectItem>
  );
}
