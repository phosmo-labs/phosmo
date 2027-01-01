// What Create needs from outside the browser and doesn't have yet: a place
// for invites, so co-founders can read and sign the terms, and the contract
// that launches. Everything else on the page talks to `launchService`, so
// what replaces the mock below only has to fit `LaunchService`. The options
// and what they cost are in docs/design/create-services.md.
//
// Until then invites are kept in this browser: a link works in it and nowhere
// else, no wallet is asked to sign, and nothing is ever sent. The pages say so
// (`invitesAreLocal`, and the "not-live" answer of `launch`).

import { coFounders, type LaunchPlan } from "~/lib/launch-plan";
import { SIGNED_FOR } from "~/lib/launch-rules";
import type { Picture } from "~/lib/picture";
import { safeStorage } from "~/lib/safe-storage";
import type { TokenLinks } from "~/lib/token";

/** Terms behind a link, for the co-founders to sign. */
export type Invite = {
  /** What the link ends in. */
  id: string;
  /** What a signature covers. */
  plan: LaunchPlan;
  /** Shown, but not signed: these can change without asking anyone again. */
  about: string;
  links: TokenLinks;
  picture?: Picture;
  /** Unix ms until which the signatures count. It is part of what is signed. */
  deadline: number;
  /** The wallets that have signed this plan with this deadline. */
  signed: string[];
  /** The founder is changing the terms, so nobody can sign for now. */
  editing: boolean;
  /** By wallet, in small letters: what it had signed before the terms changed. */
  before: Record<string, LaunchPlan>;
  /** By wallet, in small letters: until when (Unix ms) the contract still takes that older signature. */
  beforeUntil?: Record<string, number>;
};

export type LaunchResult =
  | { result: "live"; address: string; tx: string; block: number }
  /** It was sent, but no token came of it. */
  | { result: "failed"; tx: string }
  /** Declined in the wallet. */
  | { result: "rejected" }
  /** The starting price or a fee changed since the terms were read; the contract refuses the old ones. */
  | { result: "terms-changed" }
  /** Launches aren't open yet, so nothing was sent. */
  | { result: "not-live" };

type LaunchService = {
  /** Creates the invite or replaces it. Rejects when it couldn't be kept. */
  saveInvite: (invite: Invite) => Promise<void>;
  /** Null for a link that leads nowhere. */
  readInvite: (id: string) => Promise<Invite | null>;
  /** Calls back whenever the invite changes, by anyone. Returns the way to stop. */
  watchInvite: (id: string, onChange: () => void) => () => void;
  /** Adds a co-founder's signature to exactly this plan and deadline. False when they have changed since. */
  signInvite: (invite: Invite, address: string) => Promise<boolean>;
  /**
   * Takes back what this wallet signed, old terms included. The contract knows
   * only all of a wallet's signatures at once (`withdrawSignatures`), so the
   * real one is a transaction and covers every launch still to come.
   */
  withdrawSignatures: (invite: Invite, address: string) => Promise<void>;
  /** Its link then leads nowhere. */
  deleteInvite: (id: string) => Promise<void>;
  /** Launches. `onSent` is called once the wallet has let the transaction go. */
  launch: (plan: LaunchPlan, onSent: (tx: string) => void) => Promise<LaunchResult>;
};

// ---------------------------------------------------------------------------
// What an invite means

const DAY = 86_400_000;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const newDeadline = (now: number) => now + SIGNED_FOR * DAY;

export type InviteContent = Pick<Invite, "plan" | "about" | "links" | "picture">;

export function createInvite(content: InviteContent, now = Date.now()): Invite {
  return {
    ...content,
    // Nobody can guess it, and it is short enough to read.
    id: crypto.randomUUID().replaceAll("-", "").slice(0, 16),
    deadline: newDeadline(now),
    signed: [],
    editing: false,
    before: {},
  };
}

/** Whether a wallet's signature counts right now. */
export function hasSigned(invite: Invite, address: string, now = Date.now()): boolean {
  return invite.deadline > now && invite.signed.some((signed) => same(signed, address));
}

/** Where an invite stands: someone is still missing, all have signed, or the time ran out before the launch. */
export function inviteStatus(invite: Invite, now = Date.now()): "waiting" | "signed" | "expired" {
  if (invite.deadline <= now) return "expired";
  return coFounders(invite.plan).every((founder) => hasSigned(invite, founder.address, now))
    ? "signed"
    : "waiting";
}

const samePlan = (a: LaunchPlan, b: LaunchPlan) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Takes the terms back to change them. The signatures don't count for the new
 * ones, but who signed what stays known: the contract never hears of a change,
 * and takes a signature for the old terms until its deadline.
 */
export function reopenInvite(invite: Invite): Invite {
  const wallets = invite.signed.map((address) => address.toLowerCase());
  return {
    ...invite,
    editing: true,
    signed: [],
    before: {
      ...invite.before,
      ...Object.fromEntries(wallets.map((wallet) => [wallet, invite.plan])),
    },
    beforeUntil: {
      ...invite.beforeUntil,
      ...Object.fromEntries(wallets.map((wallet) => [wallet, invite.deadline])),
    },
  };
}

/** The same link with new terms, or with the old ones for another week. */
export function renewInvite(invite: Invite, content: InviteContent, now = Date.now()): Invite {
  return { ...invite, ...content, editing: false, signed: [], deadline: newDeadline(now) };
}

/** What this wallet signed, when it isn't what the invite says now. */
export function signedBefore(invite: Invite, address: string): LaunchPlan | undefined {
  const plan = invite.before[address.toLowerCase()];
  return plan && !samePlan(plan, invite.plan) ? plan : undefined;
}

/** Until when (Unix ms) this wallet's signature for older terms can still be used; nothing once it can't. */
export function oldSignatureUntil(
  invite: Invite,
  address: string,
  now = Date.now(),
): number | undefined {
  const until = invite.beforeUntil?.[address.toLowerCase()];
  return until !== undefined && until > now ? until : undefined;
}

// ---------------------------------------------------------------------------
// The mock

/** Invites live in this browser only, so their link leads nowhere on another device. */
export const invitesAreLocal = true;

/** Whether `launch` sends anything. While it doesn't, the launch button says so. */
export const launchesAreLive = false;

const inviteKey = (id: string) => `phosmo.invite.${id}`;
const watchers = new Map<string, Set<() => void>>();

function readLocal(id: string): Invite | null {
  try {
    return JSON.parse(safeStorage.getItem(inviteKey(id)) ?? "null") as Invite | null;
  } catch {
    return null;
  }
}

function writeLocal(invite: Invite) {
  const text = JSON.stringify(invite);
  safeStorage.setItem(inviteKey(invite.id), text);
  if (safeStorage.getItem(inviteKey(invite.id)) !== text) {
    throw new Error("The browser didn't keep the invite");
  }
  announce(invite.id);
}

const announce = (id: string) => {
  for (const onChange of watchers.get(id) ?? []) onChange();
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const FAKE_TX = "0x8c1f4b7a90e25d3c6f18a2b4c7d9e0f1a3b5c7d9e1f20314253647586970a40b";

/**
 * Development only: `?launch=live`, `failed`, `rejected` or `terms-changed`
 * plays that ending with made-up answers, to see the screens around a launch.
 */
const pretend = import.meta.env.DEV
  ? async (onSent: (tx: string) => void): Promise<LaunchResult | undefined> => {
      const ending = new URLSearchParams(location.search).get("launch");
      if (!ending) return undefined;
      await wait(1_500);
      if (ending === "rejected" || ending === "terms-changed") return { result: ending };
      onSent(FAKE_TX);
      await wait(2_000);
      if (ending === "failed") return { result: "failed", tx: FAKE_TX };
      const address = "0x9f3a61d2b85c47e0913fa6d8b2c5e7041a8dc07e";
      return { result: "live", address, tx: FAKE_TX, block: 48_210_377 };
    }
  : () => Promise.resolve(undefined);

export const launchService: LaunchService = {
  async saveInvite(invite) {
    writeLocal(invite);
  },
  async readInvite(id) {
    return readLocal(id);
  },
  watchInvite(id, onChange) {
    const own = watchers.get(id) ?? new Set();
    watchers.set(id, own.add(onChange));
    // Another tab of this browser: that is where a co-founder would be.
    const onStorage = (event: StorageEvent) => {
      if (event.key === inviteKey(id)) onChange();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      own.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  },
  async signInvite(seen, address) {
    const invite = readLocal(seen.id);
    if (!invite || invite.editing || invite.deadline !== seen.deadline) return false;
    if (!samePlan(invite.plan, seen.plan)) return false;
    const signed = invite.signed.filter((other) => !same(other, address));
    writeLocal({ ...invite, signed: [...signed, address] });
    return true;
  },
  async withdrawSignatures(seen, address) {
    const invite = readLocal(seen.id);
    if (!invite) return;
    // `before` stays: the page still says what has changed since.
    const { [address.toLowerCase()]: _, ...beforeUntil } = invite.beforeUntil ?? {};
    const signed = invite.signed.filter((other) => !same(other, address));
    writeLocal({ ...invite, signed, beforeUntil });
  },
  async deleteInvite(id) {
    safeStorage.removeItem(inviteKey(id));
    announce(id);
  },
  async launch(_plan, onSent) {
    return (await pretend(onSent)) ?? { result: "not-live" };
  },
};
