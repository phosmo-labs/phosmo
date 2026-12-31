// What the launch contract, the chain and the indexer will say to Create,
// until they can. Only src/lib/launch-queries.ts imports it.

import "server-only";
import type { LaunchFunds, LaunchTerms } from "~/lib/launch-plan";
import { pairDecimals, type Pair } from "~/lib/token";

const units = (amount: number, pair: Pair) => BigInt(amount) * 10n ** BigInt(pairDecimals[pair]);

/** As contracts/script/Launchpad.sol sets them. */
export function launchTerms(): LaunchTerms {
  return {
    startCap: { MON: units(461_000, "MON"), USDC: units(4_000, "USDC") },
    launchFee: units(115, "MON"),
    monPrice: 0.0087,
  };
}

/** The same for whichever wallet asks. */
export function launchFunds(): LaunchFunds {
  return { MON: units(41_250, "MON"), USDC: units(360, "USDC") };
}
