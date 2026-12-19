import Monitor from "@lucide/solid/icons/monitor";
import Moon from "@lucide/solid/icons/moon";
import Sun from "@lucide/solid/icons/sun";
import SunMoon from "@lucide/solid/icons/sun-moon";
import { getRequestEvent, isServer, type JSX } from "@solidjs/web";
import { createContext, createSignal, For, useContext } from "solid-js";

import { IconButton } from "~/components/ui/icon-button";
import {
  Menu,
  MenuContent,
  MenuItemIcon,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "~/components/ui/menu";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { cn } from "~/lib/cn";
import { applyTheme, themeFromCookieHeader, type ThemePreference } from "~/lib/theme";

// The theme choice for the whole app: System (the default), Light or Dark,
// from the header's theme button and the footer's theme switch. The page
// itself switches through <html data-theme> and a cookie (lib/theme.ts), so
// the server renders the right theme on the next visit.

type ThemeState = {
  theme: () => ThemePreference;
  pick: (next: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeState>();

function initialTheme(): ThemePreference {
  if (isServer) {
    return themeFromCookieHeader(getRequestEvent()?.request.headers.get("cookie")) ?? "system";
  }
  const value = document.documentElement.dataset.theme;
  return value === "dark" || value === "light" ? value : "system";
}

export function ThemeProvider(props: { children: JSX.Element }) {
  const [theme, setTheme] = createSignal<ThemePreference>(initialTheme());
  const pick = (next: ThemePreference) => {
    applyTheme(next);
    setTheme(next);
  };
  return <ThemeContext value={{ theme, pick }}>{props.children}</ThemeContext>;
}

const options = [
  { value: "system", label: "System", icon: () => <Monitor /> },
  { value: "light", label: "Light", icon: () => <Sun /> },
  { value: "dark", label: "Dark", icon: () => <Moon /> },
] as const satisfies readonly { value: ThemePreference; label: string; icon: () => JSX.Element }[];

function ThemeOptions() {
  const state = useContext(ThemeContext);
  return (
    <MenuRadioGroup
      value={state?.theme()}
      onValueChange={(value) => state?.pick(value as ThemePreference)}
    >
      <For each={options}>
        {(option) => (
          <MenuRadioItem value={option.value}>
            <MenuItemIcon>{option.icon()}</MenuItemIcon>
            {option.label}
          </MenuRadioItem>
        )}
      </For>
    </MenuRadioGroup>
  );
}

/** The header's theme button: an icon that opens System, Light and Dark. */
export function ThemeMenuButton(props: { class?: string }) {
  return (
    <Menu>
      <MenuTrigger
        render={(part) => (
          <IconButton {...part} label="Theme" variant="ghost" size="sm" class={props.class}>
            <SunMoon aria-hidden="true" />
          </IconButton>
        )}
      />
      <MenuContent align="end">
        <ThemeOptions />
      </MenuContent>
    </Menu>
  );
}

/** The footer's theme switch: the same three choices, all in view, as icons. */
export function ThemeSwitch(props: { class?: string }) {
  const state = useContext(ThemeContext);
  return (
    <SegmentedControl
      aria-label="Theme"
      size="sm"
      value={state?.theme()}
      onValueChange={(value) => state?.pick(value as ThemePreference)}
      class={cn(
        "border border-border-button bg-surface *:data-[slot=segmented-control-indicator]:bg-surface-active *:data-[slot=segmented-control-indicator]:shadow-none *:data-[slot=segmented-control-item]:size-6.5 *:data-[slot=segmented-control-item]:px-0 [&:not(:has(>[data-visible]))>[data-checked]]:bg-surface-active [&:not(:has(>[data-visible]))>[data-checked]]:shadow-none",
        props.class,
      )}
    >
      <For each={options}>
        {(option) => (
          <SegmentedControlItem value={option.value} aria-label={option.label}>
            {option.icon()}
          </SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  );
}
