import * as v from "valibot";

// The typed env schema (probed by the plugin from the project root): plain
// objects of Standard Schema validators — valibot here, but zod, arktype, or
// any compliant library works, even mixed per key.
//
// `server` vars come through `virtual:solid-env/server` (server modules only;
// importing it from client code fails the build) and are read from
// process.env at BOOT, validated then: secrets rotate without a rebuild and
// never appear in build artifacts. `client` vars must carry the public
// VITE_ prefix and come through `virtual:solid-env/client` as validated values
// baked into the bundle. Generated types land in solid-env.d.ts.
export default {
  server: {
    // Comma-separated, newest first — see src/server/session.ts for the
    // rotation story. Generate one: `openssl rand -base64 32`.
    SESSION_SECRET: v.pipe(v.string(), v.minLength(32)),
  },
  client: {
    VITE_APP_NAME: v.optional(v.pipe(v.string(), v.minLength(1)), "Phosmo"),
    // Where the site lives, like "https://example.com": link previews need whole
    // addresses (src/lib/link-preview.ts). Without it they have no picture.
    VITE_SITE_ORIGIN: v.optional(
      v.pipe(
        v.string(),
        v.url(),
        v.check((url) => {
          const { protocol, pathname, search, hash } = new URL(url);
          return /^https?:$/.test(protocol) && pathname === "/" && !search && !hash;
        }, "Only the origin, like https://example.com"),
        v.transform((url) => new URL(url).origin),
      ),
    ),
    // "false" while auction launches aren't shipped: nothing offers or promotes
    // them (src/lib/features.ts).
    VITE_FEATURE_AUCTIONS: v.optional(
      v.pipe(
        v.picklist(["true", "false"]),
        v.transform((value) => value === "true"),
      ),
      "true",
    ),
  },
};
