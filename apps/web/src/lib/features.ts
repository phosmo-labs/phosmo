// Feature flags, decided at build time from the client env (env.ts).

import { env } from "virtual:solid-env/client";

/**
 * Countdowns are live: Discover's lane slot shows the tokens launching soon.
 * Off, the slot shows Top tokens by 24h volume (docs/design/app-structure.md,
 * "Discover").
 */
export const countdowns = env.VITE_FEATURE_COUNTDOWNS;
