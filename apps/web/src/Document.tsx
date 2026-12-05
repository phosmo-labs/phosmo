import instrumentSans from "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2?url";
import { getRequestEvent, HydrationScript } from "@solidjs/web";
import type { ParentProps } from "solid-js";

import { themeFromCookieHeader } from "~/lib/theme";

// The document shell (the index.html replacement), picked up by the
// src/Document.* convention; it must render the full <html> and ships no
// client JS. <HydrationScript /> is stripped from the prerendered shell in
// client mode and activates under `ssr: true`. Delete this file to fall
// back to the plugin's built-in shell.
//
// The theme comes from the `theme` cookie, read here on the server so the
// first paint is already right; without a cookie, <html> carries no
// data-theme and CSS follows the system (src/styles/theme.css).
export default function Document(props: ParentProps) {
  const theme = themeFromCookieHeader(getRequestEvent()?.request.headers.get("cookie"));
  return (
    <html lang="en" data-theme={theme}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content={theme ?? "light dark"} />
        <link rel="icon" href="/favicon.ico" />
        {/* Same URL as the @font-face in src/styles/fonts.css. */}
        <link rel="preload" href={instrumentSans} as="font" type="font/woff2" crossorigin="" />
        <title>Solid App</title>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
