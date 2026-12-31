// The seam between a wallet's page and its data, as ./tokens.ts is for the
// tokens'. Today it answers from mock data, later from the indexer.

import { query } from "@solidjs/router";

import { type Profile, walletFromParam } from "~/lib/profile";
import { walletProfile } from "~/server/profile-mock";

/** What a wallet launched, or null when this can't be an address. A wallet that launched nothing has a page too. */
export const getProfile = query(async (address: string): Promise<Profile | null> => {
  "use server";
  const wallet = walletFromParam(address);
  return wallet ? walletProfile(wallet) : null;
}, "profile");
