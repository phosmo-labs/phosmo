// The security headers of every response the app renders. The server's static
// files don't pass through here: what they need, the host adds.

import type { StartMiddleware } from "@solidjs/vite-plugin";

/**
 * What a page may load and who may show it. Each source it doesn't name is
 * blocked, so a new one (the pictures' host, an RPC endpoint, the indexer,
 * WalletConnect) has to be added here, or the browser console says what was
 * refused.
 */
function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    // The framework writes inline scripts into the page, each with the nonce.
    `script-src 'self' 'nonce-${nonce}'`,
    // Style attributes (`style={{ … }}`) can't carry a nonce, and ui-sdk and
    // the toasts add their own <style>.
    "style-src 'self' 'unsafe-inline'",
    // data: the wallets' icons, a face's shape and the picture in a draft.
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    // No other site can put Phosmo in a frame and lay its own buttons over ours.
    "frame-ancestors 'none'",
  ].join("; ");
}

export const securityHeaders: StartMiddleware = async (event, next) => {
  const nonce = crypto.randomUUID();
  // Before `next()`: the render reads it. Scripts only, as styles go without.
  event.nonce = { script: nonce, style: false };
  const response = await next();
  const { headers } = response;
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (headers.get("Content-Type")?.startsWith("text/html")) {
    headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
    headers.set("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
  }
  return response;
};
