// The seam between Create and its data, as ./tokens.ts is for the other pages.
// Today it answers from mock data (src/server/launch-mock.ts and tokens-mock.ts),
// later from the launch contract and the indexer.

import { query } from "@solidjs/router";

import type { LaunchFunds, LaunchTerms } from "~/lib/launch-plan";
import { launchFunds, launchTerms } from "~/server/launch-mock";
import { countNamed } from "~/server/tokens-mock";

/** The starting price and the launch fee, which we can change for new launches. */
export const getLaunchTerms = query(async (): Promise<LaunchTerms> => {
  "use server";
  return launchTerms();
}, "launch-terms");

/**
 * What the connected wallet can pay with. Ask only while one is connected. It
 * takes no address on purpose, like `getPortfolio`: the real one asks the
 * chain from the browser.
 */
export const getLaunchFunds = query(async (): Promise<LaunchFunds> => {
  "use server";
  return launchFunds();
}, "launch-funds");

/** How many tokens already have this name, however it is written (./same-name.ts). */
export const getSameNames = query(async (name: string): Promise<number> => {
  "use server";
  return countNamed(name);
}, "same-names");
