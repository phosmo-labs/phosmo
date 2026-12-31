// The one draft someone has, kept in this browser and nowhere else: it can
// say what someone is about to launch, and with whom. The picture has a key of
// its own, since it is a hundred times the rest and changes less.

import { type Draft, emptyDraft } from "~/lib/launch-draft";
import type { Picture } from "~/lib/picture";
import { safeStorage } from "~/lib/safe-storage";

const DRAFT_KEY = "phosmo.draft";
const PICTURE_KEY = "phosmo.draft-picture";
/** Raise it when `Draft` changes shape: an older draft is then left alone and not read. */
const VERSION = 1;

type Saved = {
  version: number;
  /** Unix ms. */
  savedAt: number;
  draft: Draft;
  /** The invite its co-founders sign on, once there is one (./launch-service.ts). */
  invite?: string;
};

type SavedDraft = Omit<Saved, "version"> & { picture?: Picture };

/** Has everything the sample has, of the same kinds. A list is checked against the sample's first item. */
function hasShape(value: unknown, sample: unknown): boolean {
  if (Array.isArray(sample)) {
    return Array.isArray(value) && value.every((item) => hasShape(item, sample[0]));
  }
  if (typeof sample === "object" && sample !== null) {
    if (typeof value !== "object" || value === null) return false;
    return Object.entries(sample).every(([key, part]) =>
      hasShape((value as Record<string, unknown>)[key], part),
    );
  }
  return typeof value === typeof sample;
}

const sample = (): Draft => ({ ...emptyDraft(), wallets: [{ id: "", address: "" }] });

function readJson(key: string): unknown {
  try {
    return JSON.parse(safeStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** Writes it and says whether it is there now: storage can be blocked or full. */
function write(key: string, value: unknown): boolean {
  const text = JSON.stringify(value);
  safeStorage.setItem(key, text);
  return safeStorage.getItem(key) === text;
}

/** The draft from an earlier visit; nothing when there is none that this version can read. */
export function loadDraft(): SavedDraft | undefined {
  const saved = readJson(DRAFT_KEY) as Saved | null;
  if (saved?.version !== VERSION || !hasShape(saved.draft, sample())) return undefined;
  if (saved.draft.founders.length === 0) return undefined;
  const picture = readJson(PICTURE_KEY);
  return {
    savedAt: Number(saved.savedAt) || 0,
    draft: saved.draft,
    invite: typeof saved.invite === "string" ? saved.invite : undefined,
    picture: hasShape(picture, { src: "", color: "" }) ? (picture as Picture) : undefined,
  };
}

/** False when the browser didn't keep it. */
export function saveDraft(draft: Draft, invite?: string): boolean {
  const saved: Saved = { version: VERSION, savedAt: Date.now(), draft, invite };
  return write(DRAFT_KEY, saved);
}

/** False when the browser didn't keep it. */
export function saveDraftPicture(picture: Picture | undefined): boolean {
  if (picture) return write(PICTURE_KEY, picture);
  safeStorage.removeItem(PICTURE_KEY);
  return true;
}

export function deleteDraft(): void {
  safeStorage.removeItem(DRAFT_KEY);
  safeStorage.removeItem(PICTURE_KEY);
}
