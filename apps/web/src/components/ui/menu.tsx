import Check from "@lucide/solid/icons/check";
import type { ComponentProps, ValidComponent } from "@solidjs/web";
import {
  MenuCheckboxItem as SdkMenuCheckboxItem,
  MenuContent as SdkMenuContent,
  MenuGroupLabel as SdkMenuGroupLabel,
  MenuGroup as SdkMenuGroup,
  MenuItemIcon as SdkMenuItemIcon,
  MenuItemIndicator as SdkMenuItemIndicator,
  MenuItem as SdkMenuItem,
  MenuRadioGroup as SdkMenuRadioGroup,
  MenuRadioItem as SdkMenuRadioItem,
  MenuSeparator as SdkMenuSeparator,
  MenuTrigger as SdkMenuTrigger,
  Menu as SdkMenu,
} from "@ui-sdk/solid/menu";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import {
  asButton,
  floating,
  floatingMotion,
  item,
  sheet,
  type SheetLook,
  type TriggerStyle,
} from "./popup";

// Actions and settings from a button, like the wallet menu and the network
// filter. Menu > MenuTrigger + MenuContent > MenuItem, MenuCheckboxItem,
// MenuRadioGroup > MenuRadioItem, MenuGroup > MenuLabel, MenuSeparator. Run
// commands from `onAction` on the Menu with each item's `value`.

export type MenuProps = ComponentProps<typeof SdkMenu>;

/**
 * `onAction`, `open`/`onOpenChange`. Beside its trigger on a phone too, as
 * native menus are; `presentation="auto"` makes a long one a sheet there.
 */
export const Menu = SdkMenu;

export type MenuTriggerProps = Omit<ComponentProps<typeof SdkMenuTrigger>, "class"> &
  TriggerStyle & { class?: string };

/**
 * A Button (outline by default) that stays in place when pressed; `render` puts
 * the trigger on another element, where a Button needs `press="still"` too.
 */
export function MenuTrigger(props: MenuTriggerProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkMenuTrigger {...rest} render={props.render ?? asButton(props, "still")} />;
}

export type MenuContentProps = Omit<ComponentProps<typeof SdkMenuContent>, "class"> & {
  class?: string;
  /** How it sits when shown as a sheet. */
  sheetLook?: SheetLook;
};

export function MenuContent(props: MenuContentProps) {
  const rest = omit(props, "class", "sideOffset", "sheetLook");
  return (
    <SdkMenuContent
      {...rest}
      data-sheet-look={props.sheetLook}
      data-hover-lock=""
      sideOffset={props.sideOffset ?? 4}
      class={cn(
        floating,
        floatingMotion,
        "max-h-(--available-height) min-w-48 overflow-y-auto p-1",
        sheet,
        "sheet:px-2",
        props.class,
      )}
    />
  );
}

type ItemProps<T extends ValidComponent> = Omit<ComponentProps<T>, "class"> & {
  class?: string;
};

/** Runs a command: its `value` goes to the Menu's `onAction`. `destructive` for Disconnect and the like. */
export function MenuItem(props: ItemProps<typeof SdkMenuItem>) {
  const rest = omit(props, "class");
  return (
    <SdkMenuItem
      {...rest}
      class={cn(
        item,
        "data-destructive:text-danger-text data-destructive:not-data-disabled:active:bg-danger-subtle data-destructive:data-highlighted:bg-danger-subtle",
        props.class,
      )}
    />
  );
}

/** A decorative icon at the start of an item: screen readers and typeahead skip it. */
export function MenuItemIcon(props: ItemProps<typeof SdkMenuItemIcon>) {
  const rest = omit(props, "class");
  return (
    <SdkMenuItemIcon
      {...rest}
      class={cn(
        "flex shrink-0 items-center text-text-muted in-data-destructive:text-danger-text",
        props.class,
      )}
    />
  );
}

// Checked items show a check at the end, where it doesn't push the text.
const checkable = "pr-8";
function Indicator() {
  return (
    <SdkMenuItemIndicator class="absolute right-2 flex items-center text-accent-text">
      <Check aria-hidden="true" />
    </SdkMenuItemIndicator>
  );
}

export function MenuCheckboxItem(props: ItemProps<typeof SdkMenuCheckboxItem>) {
  const rest = omit(props, "class", "children");
  return (
    <SdkMenuCheckboxItem {...rest} class={cn(item, checkable, props.class)}>
      {props.children}
      <Indicator />
    </SdkMenuCheckboxItem>
  );
}

/** One choice among its items: `value`/`defaultValue`/`onValueChange`. */
export const MenuRadioGroup = SdkMenuRadioGroup;

export function MenuRadioItem(props: ItemProps<typeof SdkMenuRadioItem>) {
  const rest = omit(props, "class", "children");
  return (
    <SdkMenuRadioItem {...rest} class={cn(item, checkable, props.class)}>
      {props.children}
      <Indicator />
    </SdkMenuRadioItem>
  );
}

export const MenuGroup = SdkMenuGroup;

/** Names a MenuGroup or MenuRadioGroup. */
export function MenuLabel(props: ItemProps<typeof SdkMenuGroupLabel>) {
  const rest = omit(props, "class");
  return (
    <SdkMenuGroupLabel
      {...rest}
      class={cn("px-2 pt-2 pb-1 text-xs font-medium text-text-muted", props.class)}
    />
  );
}

export function MenuSeparator(props: ItemProps<typeof SdkMenuSeparator>) {
  const rest = omit(props, "class");
  return <SdkMenuSeparator {...rest} class={cn("-mx-1 my-1 h-px bg-border", props.class)} />;
}
