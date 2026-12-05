// The colour theme: "dark" or "light" when the user picked one (stored in a
// cookie so the server renders it, see src/Document.tsx), "system" otherwise.

import { parseCookieHeader, serializeCookie } from "@solidjs/web";

export type Theme = "dark" | "light";
export type ThemePreference = Theme | "system";

export const THEME_COOKIE = "theme";
const ONE_YEAR = 60 * 60 * 24 * 365;

/** The stored theme from a `Cookie` header, or undefined for "follow the system". */
export function themeFromCookieHeader(header: string | null | undefined): Theme | undefined {
  const value = parseCookieHeader(header)[THEME_COOKIE];
  return value === "dark" || value === "light" ? value : undefined;
}

/** The `Set-Cookie`/`document.cookie` string that stores a preference. */
export function themeCookie(preference: ThemePreference): string {
  return preference === "system"
    ? serializeCookie(THEME_COOKIE, "", { maxAge: 0, sameSite: "lax" })
    : serializeCookie(THEME_COOKIE, preference, { maxAge: ONE_YEAR, sameSite: "lax" });
}

/** Browser only: switch the page theme now and remember it. */
export function applyTheme(preference: ThemePreference): void {
  const root = document.documentElement;
  if (preference === "system") delete root.dataset.theme;
  else root.dataset.theme = preference;
  // oxlint-disable-next-line unicorn/no-document-cookie -- one plain preference cookie
  document.cookie = themeCookie(preference);
}
