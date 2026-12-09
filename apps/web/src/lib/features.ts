// Feature flags, decided at build time from the client env (env.ts).

import { env } from "virtual:solid-env/client";

/**
 * More than one network is live: Discover shows the Network filter and a
 * chain badge on each seed card. Off while Monad is the only network
 * (docs/design/app-structure.md, "Networks").
 */
export const multiNetwork = env.VITE_FEATURE_MULTI_NETWORK;
