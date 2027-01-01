// Everything Create's page knows and can do, in one place: the draft and what
// it comes to, what is wrong with it, what the button does next, the invite
// once co-founders are asked, and the launch itself. The parts of the page
// read it with `useLaunchForm`.
//
// It holds nothing the server knows: the draft comes from this browser once
// the page has settled, so everyone's first render is the empty form.

import { revalidate } from "@solidjs/router";
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  createStore,
  flush,
  onCleanup,
  onSettled,
  reconcile,
  snapshot,
  useContext,
} from "solid-js";

import { createConnectOpen } from "~/components/app/connect-dialog";
import { toast } from "~/components/ui/toast";
import { chains } from "~/lib/chains";
import { createPassed } from "~/lib/clock";
import { deleteDraft, loadDraft, saveDraft, saveDraftPicture } from "~/lib/draft-store";
import { knownMatch } from "~/lib/known-tokens";
import {
  addFounder,
  changeLock,
  type Draft,
  type DraftLock,
  draftErrors,
  emptyDraft,
  isEmptyDraft,
  linksOf,
  MAX_TOKENS,
  percentFromTokens,
  putBack,
  remove,
  setPart,
  setPool,
} from "~/lib/launch-draft";
import {
  amountIn,
  foundersTokens,
  launchCost,
  type LaunchCost,
  type LaunchPlan,
  planOf,
  planScore,
  scoreTip,
  shortOf,
} from "~/lib/launch-plan";
import { getLaunchFunds, getLaunchTerms, getSameNames } from "~/lib/launch-queries";
import {
  createInvite,
  type Invite,
  type InviteContent,
  inviteStatus,
  type LaunchResult,
  launchService,
  renewInvite,
  reopenInvite,
} from "~/lib/launch-service";
import type { Picture } from "~/lib/picture";
import type { LaunchType, Pair } from "~/lib/token";
import { switchNetwork, walletState } from "~/lib/wallet";

/** The network new tokens launch on. While there is one, nobody has to pick it. */
export const launchNetwork = chains[0];

/** What the main button does. */
export type LaunchAction =
  /** No wallet yet. */
  | "connect"
  /** The wallet from the last visit is being asked. */
  | "wait"
  /** Signatures name the issuer's wallet, and another one is connected. */
  | "other"
  | "switch"
  /** The wallet has too little of the pair token, or of MON for the fee. */
  | "short"
  /** Has co-founders who don't know the terms yet. */
  | "ask"
  /** Some of them haven't signed yet, or their time ran out: the link is what helps. */
  | "copy"
  | "renew"
  | "launch";

/** How the draft is kept: from an earlier visit, just now, or not at all. */
type Kept = { how: "returned"; at: number } | { how: "saved" } | { how: "lost" };

/** A launch that went through. */
export type Launched = Extract<LaunchResult, { result: "live" }> & {
  plan: LaunchPlan;
  cost: LaunchCost;
  score: number;
  picture?: Picture;
};

/** How long someone has to stop typing before the name and the ticker are looked up. */
const NAME_PAUSE = 400;
/** How long a removed wallet can be had back, in milliseconds. */
const UNDO_TIME = 8_000;

const alike = (a: string | undefined, b: string | undefined) =>
  a?.toLowerCase() === b?.toLowerCase();

/** Leads to the first field that needs something. A field that is several controls has it on the box. */
function focusField(field: string) {
  const found = document.querySelector<HTMLElement>(`[data-field="${field}"]`);
  if (!found) return;
  // One to type in comes first: a stepper starts with its minus button.
  const typed = "input:not([tabindex='-1']), textarea";
  const control = found.matches(typed)
    ? found
    : (found.querySelector<HTMLElement>(typed) ?? found.querySelector("button") ?? found);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  control.focus({ preventScroll: true });
  control.scrollIntoView({ block: "center", behavior: still ? "instant" : "smooth" });
}

/** The page's title: where the focus goes when what had it is gone. */
export const pageTitle = () => document.querySelector<HTMLElement>("main h1");

/** `types` are the launch types the founder can pick from. */
export function createLaunchForm(types: () => LaunchType[]) {
  const [draft, setDraft] = createStore<Draft>(emptyDraft());
  const [picture, setPicture] = createSignal<Picture | undefined>(undefined);
  const [invite, setInvite] = createSignal<Invite | undefined>(undefined);
  const [launched, setLaunched] = createSignal<Launched | undefined>(undefined);

  // -------------------------------------------------------------------------
  // What it comes to

  const terms = createMemo(() => getLaunchTerms());
  const issuer = createMemo(() => {
    const wallet = walletState();
    return wallet.status === "connected" ? wallet.address : undefined;
  });
  const funds = createMemo(() => (issuer() ? getLaunchFunds() : undefined));

  /** The terms are out for signatures, so the page shows them and nothing can be typed. */
  const signing = () => {
    const sent = invite();
    return sent && !sent.editing ? sent : undefined;
  };
  const plan = createMemo(() => signing()?.plan ?? planOf(draft, terms(), issuer()));
  const cost = createMemo(() => launchCost(plan(), terms()));
  const score = createMemo(() => planScore(plan()));
  const tip = createMemo(() => (signing() ? undefined : scoreTip(plan())));
  /** The launch type: the one that is open, or among several the one that was picked. */
  const type = () => {
    const [first, ...others] = types();
    return others.length === 0 ? first : types().find((open) => open === draft.type);
  };
  const errors = createMemo(() => draftErrors(draft, type(), foundersTokens(plan()), issuer()));
  /** The founders get more than the contract allows, so there is no such launch and no price. */
  const over = () => foundersTokens(plan()) > MAX_TOKENS;
  /** The currency the wallet has too little of. Over the founders' limit that comes first. */
  const short = createMemo(() => {
    const have = funds();
    return have && !over() ? shortOf(cost(), have) : undefined;
  });

  const [asked, setAsked] = createSignal({ name: "", ticker: "" });
  createEffect(
    () => ({ name: plan().name, ticker: plan().ticker }),
    (typed) => {
      const timer = setTimeout(() => setAsked(typed), NAME_PAUSE);
      return () => clearTimeout(timer);
    },
  );
  const askedName = createMemo(() => asked().name);
  const sameNames = createMemo(() => (askedName() ? getSameNames(askedName()) : 0));
  const known = createMemo(() => knownMatch({ chain: "monad", ...asked() }));

  // -------------------------------------------------------------------------
  // Errors: after a press on the button, or once someone has left a field
  // they typed something into. What two fields do together shows at once.

  const [attempted, setAttempted] = createSignal(false);
  const [left, setLeft] = createStore<Record<string, boolean>>({});
  const atOnce = new Set(["shares", "split"]);
  const errorAt = (field: string) =>
    attempted() || atOnce.has(field) || left[field]
      ? errors().find((error) => error.field === field)?.text
      : undefined;

  /** Toasts that offer a removed wallet back. They go with the draft they belong to. */
  const undos = new Set<string | number>();
  const dropUndos = () => {
    for (const shown of undos) toast.dismiss(shown);
    undos.clear();
  };
  onCleanup(dropUndos);

  // -------------------------------------------------------------------------
  // The draft in this browser

  /** Nothing is written before the earlier draft has been read. */
  const [loaded, setLoaded] = createSignal(false);
  /** The draft has an invite, which is being looked up. */
  const [restoring, setRestoring] = createSignal(false);
  const [kept, setKept] = createSignal<Kept | undefined>(undefined);
  const blank = () => isEmptyDraft(draft) && !picture() && !invite();

  const keyOf = (value: Draft, id: string | undefined) => JSON.stringify([value, id]);
  /** What is in the browser's storage. The first look finds what was just read from it. */
  let last: { key: string; picture?: Picture } | undefined;

  onSettled(() => {
    const saved = loadDraft();
    if (!saved) {
      setLoaded(true);
      return;
    }
    setDraft((now) => {
      reconcile(saved.draft, "id")(now);
    });
    setPicture(saved.picture);
    setKept({ how: "returned", at: saved.savedAt });
    if (!saved.invite) {
      setLoaded(true);
      return;
    }
    setRestoring(true);
    void launchService.readInvite(saved.invite).then((found) => {
      setInvite(found ?? undefined);
      setRestoring(false);
      setLoaded(true);
    });
  });

  createEffect(
    () => ({
      ready: loaded() && !launched(),
      invite: invite()?.id,
      key: keyOf(draft, invite()?.id),
      draft: snapshot(draft),
      picture: picture(),
      blank: blank(),
    }),
    (now) => {
      if (!now.ready) return;
      const before = last;
      last = { key: now.key, picture: now.picture };
      if (!before || (now.key === before.key && now.picture === before.picture)) return;
      const newPicture = now.picture !== before.picture;
      if (now.blank) {
        deleteDraft();
        setKept(undefined);
        return;
      }
      const saved = saveDraft(now.draft, now.invite);
      const all = (!newPicture || saveDraftPicture(now.picture)) && saved;
      setKept({ how: all ? "saved" : "lost" });
    },
  );

  // -------------------------------------------------------------------------
  // The invite

  const inviteId = createMemo(() => invite()?.id);
  createEffect(inviteId, (id) => {
    if (!id) return;
    return launchService.watchInvite(id, () => {
      void launchService.readInvite(id).then((found) => {
        if (found) setInvite(found);
      });
    });
  });

  const expired = createPassed(() => new Date(invite()?.deadline ?? 8.64e15).toISOString());
  /** Where the signatures stand; nothing while the terms are being filled in. */
  const signatures = () => {
    const sent = signing();
    return sent && (expired() ? "expired" : inviteStatus(sent));
  };
  /** The page a co-founder signs on, as a whole URL. Only the browser knows it. */
  const inviteLink = () => {
    const sent = invite();
    return sent ? new URL(`/create/${sent.id}`, location.origin).href : "";
  };

  /** Keeps the invite, and says so when that fails. */
  async function keepInvite(next: Invite): Promise<boolean> {
    try {
      await launchService.saveInvite(next);
      setInvite(next);
      return true;
    } catch {
      toast.error("Couldn't save the invite", { description: "Nothing was sent. Try again." });
      return false;
    }
  }

  /** What an invite holds beside the terms. */
  const content = (): Omit<InviteContent, "plan"> => ({
    about: draft.about.trim(),
    links: linksOf(draft),
    picture: picture(),
  });

  // -------------------------------------------------------------------------
  // The button

  const action = createMemo((): LaunchAction => {
    const signed = signatures();
    if (signed === "waiting") return "copy";
    if (signed === "expired") return "renew";
    const wallet = walletState();
    if (wallet.status === "disconnected") return "connect";
    if (wallet.status === "reconnecting") return "wait";
    if (signed && !alike(wallet.address, plan().founders[0].address)) return "other";
    if (wallet.chainId !== launchNetwork.id) return "switch";
    if (short()) return "short";
    return !signed && plan().founders.length > 1 ? "ask" : "launch";
  });

  const [connecting, setConnecting] = createConnectOpen();
  const [reviewing, setReviewing] = createSignal(false);
  const out = createMemo(() => Boolean(signing()));
  /**
   * Asks whether terms that someone signed may change. It closes once they are
   * back in the form, also when that happened in another tab.
   */
  const [reopening, setReopening] = createSignal(() => {
    out();
    return false;
  });
  /** What stands above the last look when a try didn't work out. */
  const [setback, setSetback] = createSignal<"failed" | "terms-changed" | undefined>(undefined);
  /** The launch is in the wallet's hands (no `tx` yet), or on its way. */
  const [sending, setSending] = createSignal<{ tx?: string } | undefined>(undefined);

  /** Opens the last look, or leads to what has to be fixed first. */
  function review() {
    if (!signing()) {
      setAttempted(true);
      // The errors show only now, and one of them can be in a folded part.
      flush();
      const [first] = errors();
      if (first) {
        focusField(first.field);
        return;
      }
    }
    setSetback(undefined);
    // From here on the terms are looked at and signed, not changed.
    dropUndos();
    setReviewing(true);
  }

  async function launch() {
    const now = plan();
    const paid = cost();
    setSetback(undefined);
    setSending({});
    const outcome = await launchService.launch(now, (tx) => setSending({ tx }));
    setSending(undefined);
    switch (outcome.result) {
      case "live": {
        const sent = invite();
        setLaunched({
          ...outcome,
          plan: now,
          cost: paid,
          score: planScore(now).score,
          picture: picture(),
        });
        setReviewing(false);
        deleteDraft();
        if (sent) await launchService.deleteInvite(sent.id);
        scrollTo({ top: 0 });
        return;
      }
      case "failed":
        setSetback("failed");
        setReviewing(true);
        return;
      case "terms-changed":
        revalidate(getLaunchTerms.key);
        setSetback("terms-changed");
        setReviewing(true);
        return;
      case "rejected":
        toast("Declined in your wallet", { description: "Nothing was sent." });
        return;
      case "not-live":
        toast("Launching isn't live yet", {
          description: "Nothing was sent. Your draft is still here.",
        });
    }
  }

  return {
    draft,
    setDraft,
    picture,
    setPicture,
    terms,
    funds,
    issuer,
    plan,
    cost,
    score,
    tip,
    over,
    short,
    /** How many tokens have the name `sameNamesFor`, which follows the typed one once someone pauses. */
    sameNames,
    sameNamesFor: askedName,
    /** The well-known token that has the name or the ticker already. */
    known,
    errorAt,
    goTo: focusField,
    /** Marks a field as left, so what is wrong with it shows. An empty one is just not filled in yet. */
    leave: (field: string, text: string) => {
      setLeft((now) => {
        now[field] = text.trim() !== "";
      });
    },

    restoring,
    kept,
    blank,
    /** Deletes the draft, its picture and its invite, and starts again. */
    startOver() {
      dropUndos();
      const sent = invite();
      setInvite(undefined);
      setPicture(undefined);
      setDraft((now) => {
        reconcile(emptyDraft(), "id")(now);
      });
      setLeft((now) => {
        for (const field of Object.keys(now)) now[field] = false;
      });
      setAttempted(false);
      if (sent) void launchService.deleteInvite(sent.id);
    },

    types,
    type,
    setType(next: LaunchType) {
      setDraft((now) => {
        now.type = next;
      });
    },
    /** Another pair token. An amount typed in the old one becomes the same share in the new one. */
    setPair(pair: Pair) {
      const { tokens } = plan().founders[0];
      const startCap = terms().startCap[pair];
      setDraft((now) => {
        if (now.unit === "pair") now.founders[0].amount = amountIn("pair", tokens, pair, startCap);
        now.pair = pair;
      });
    },
    /** What a founder buys, as it was typed. */
    setAmount(id: string, amount: string) {
      setDraft((now) => {
        const founder = now.founders.find((other) => other.id === id);
        if (founder) founder.amount = amount;
      });
    },
    setLock(id: string, lock: DraftLock) {
      setDraft((now) => {
        const founder = now.founders.find((other) => other.id === id);
        if (founder) changeLock(founder.lock, lock);
      });
    },
    /** Takes out a co-founder or a wallet that gets a part of the fee, and offers it back for a while. */
    removeWallet(id: string) {
      const before = snapshot(draft);
      const list = before.wallets.some((wallet) => wallet.id === id) ? "wallets" : "founders";
      setDraft((now) => remove(now, id));
      flush();
      // Its button is gone, and the keyboard with it: on to the one that adds another.
      document.querySelector<HTMLElement>(`[data-adds="${list}"]`)?.focus({ preventScroll: true });
      const undo = () => {
        const percent = percentFromTokens(plan().founders[0].tokens);
        setDraft((now) => putBack(now, before, id, percent));
      };
      const shown = toast(list === "founders" ? "Co-founder removed" : "Wallet removed", {
        action: { label: "Undo", onClick: undo },
        duration: UNDO_TIME,
        onDismiss: () => undos.delete(shown),
        onAutoClose: () => undos.delete(shown),
      });
      undos.add(shown);
    },
    /** What one wallet gets of the fee, as it was typed. */
    setPart(id: string, percent: string) {
      setDraft((now) => setPart(now, id, percent));
    },
    /** Adds a co-founder and goes to their share. */
    addCoFounder(address: string) {
      const percent = percentFromTokens(plan().founders[0].tokens);
      setDraft((now) => addFounder(now, address, percent));
      flush();
      focusField(`share-${draft.founders.at(-1)?.id}`);
    },
    /** Does what the score's tip says. */
    applyTip() {
      const now = tip();
      if (!now || now.kind === "buy" || now.kind === "earnings") return;
      if (now.kind === "pool") {
        setDraft((next) => setPool(next, "0.2"));
        return;
      }
      const { days } = now;
      const shorter = new Set(
        plan()
          .founders.filter((founder) => founder.lockDays < days)
          .map((founder) => founder.id),
      );
      setDraft((next) => {
        const all = next.sameLock ? next.founders.slice(0, 1) : next.founders;
        for (const founder of all) {
          if (!next.sameLock && !shorter.has(founder.id)) continue;
          changeLock(founder.lock, { days, release: founder.lock.release });
        }
      });
    },

    invite,
    signing,
    signatures,
    inviteLink,
    /** Gives the terms a link, for the co-founders to sign: a new one, or the old one with these terms. */
    async askToSign(): Promise<boolean> {
      const now = { plan: plan(), ...content() };
      const sent = invite();
      if (!(await keepInvite(sent ? renewInvite(sent, now) : createInvite(now)))) return false;
      setReviewing(false);
      scrollTo({ top: 0 });
      return true;
    },
    /** The same terms for another week. */
    renew: () => {
      const sent = invite();
      return sent ? keepInvite(renewInvite(sent, sent)) : Promise.resolve(false);
    },
    /** Back to the form with the terms that were out for signatures, which are only for those terms. */
    async changeTerms(): Promise<boolean> {
      const sent = invite();
      if (!sent || !(await keepInvite(reopenInvite(sent)))) return false;
      scrollTo({ top: 0 });
      return true;
    },
    /** Picture, text and links aren't signed, so a change reaches the invite and voids nothing. */
    async updateInvite(): Promise<boolean> {
      const sent = invite();
      return sent ? keepInvite({ ...sent, ...content() }) : false;
    },

    /** How many have to sign beside whoever launches. */
    coFounders: () => plan().founders.length - 1,

    action,
    connecting,
    setConnecting,
    switchToLaunchNetwork: () => switchToLaunchNetwork(),
    review,
    reviewing,
    setReviewing,
    reopening,
    setReopening,
    setback,
    sending,
    launch,
    launched,
  };
}

/** Asks the wallet to switch, and says what to do when it doesn't. */
async function switchToLaunchNetwork() {
  const { name, id } = launchNetwork;
  const outcome = await switchNetwork(id);
  if (outcome === "switched") return;
  toast(`Your wallet isn't on ${name} yet`, {
    description: {
      rejected: "You declined in your wallet. Try again, or switch there.",
      busy: "It already has a request open. Open your wallet to answer it.",
      failed: `Choose ${name} in your wallet.`,
    }[outcome],
  });
}

type LaunchForm = ReturnType<typeof createLaunchForm>;

/** The page's form, around all of its parts. */
export const LaunchFormContext = createContext<LaunchForm>();

export const useLaunchForm = () => useContext(LaunchFormContext);
