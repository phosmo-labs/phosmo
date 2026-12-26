import { getRequestEvent, HydrationScript } from "@solidjs/web";
import type { ParentProps } from "solid-js";

import { themeFromCookieHeader } from "~/lib/theme";
import { walletFromCookieHeader } from "~/lib/wallet";
import phosmoSans from "~/styles/fonts/phosmo-sans.woff2?url";

// The document shell (the index.html replacement), picked up by the
// src/Document.* convention; it must render the full <html> and ships no
// client JS. <HydrationScript /> is stripped from the prerendered shell in
// client mode and activates under `ssr: true`. Delete this file to fall
// back to the plugin's built-in shell.
//
// The theme comes from the `theme` cookie, read here on the server so the
// first paint is already right; without a cookie, <html> carries no
// data-theme and CSS follows the system (src/styles/theme.css). data-wallet
// says the page was rendered for a visitor with a wallet (src/lib/wallet.ts).
export default function Document(props: ParentProps) {
  const cookies = getRequestEvent()?.request.headers.get("cookie");
  const theme = themeFromCookieHeader(cookies);
  return (
    <html
      lang="en"
      data-theme={theme}
      data-wallet={walletFromCookieHeader(cookies) ? "" : undefined}
    >
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content={theme ?? "light dark"} />
        {/* Favicons, from the Figma components "Favicon / …". Browsers that
            read SVG take icon.svg, whose mark follows the light or dark
            theme; sizes on the others keeps Chromium from preferring them.
            Google Search reads no SVG and picks the 96px PNG; iOS takes the
            apple-touch-icon; older browsers the .ico (16 and 32). Each
            centres the mark on its centre of mass, not its box, and widens
            the gap at sizes where the regular one blurs. */}
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/icon-96.png" type="image/png" sizes="96x96" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* Same URL as the @font-face in src/styles/fonts.css. */}
        <link rel="preload" href={phosmoSans} as="font" type="font/woff2" crossorigin="" />
        <title>Phosmo</title>
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
