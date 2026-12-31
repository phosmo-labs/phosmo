import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { deleteDraft, loadDraft, saveDraft, saveDraftPicture } from "./draft-store";
import { addFounder, addWallet, type Draft, emptyDraft } from "./launch-draft";

const IRIS = "0x2be0A7c5d84e2F9b1300000000000000000077D1";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("the saved draft", () => {
  it("comes back as it was, with its picture and its invite", () => {
    const draft: Draft = { ...emptyDraft(), name: "Pocket Comet" };
    addFounder(draft, IRIS, "");
    addWallet(draft, IRIS);
    draft.founders[0].lock.days = 45;
    draft.type = "auction";
    const picture = { src: "data:image/webp;base64,AAAA", color: "#8b6fe0" };
    expect(saveDraft(draft, "abc")).toBe(true);
    expect(saveDraftPicture(picture)).toBe(true);
    expect(loadDraft()).toMatchObject({ draft, invite: "abc", picture });
  });

  it("is gone once deleted", () => {
    saveDraft(emptyDraft());
    saveDraftPicture({ src: "data:,", color: "#000000" });
    deleteDraft();
    expect(loadDraft()).toBeUndefined();
    expect(localStorage).toHaveLength(0);
  });

  it.each([
    ["nothing", null],
    ["no JSON", "{"],
    ["another version", JSON.stringify({ version: 0, draft: emptyDraft() })],
    ["half a draft", JSON.stringify({ version: 1, draft: { name: "Pocket Comet" } })],
    ["no founders", JSON.stringify({ version: 1, draft: { ...emptyDraft(), founders: [] } })],
    [
      "a founder without a lock",
      JSON.stringify({
        version: 1,
        draft: { ...emptyDraft(), founders: [{ id: "you", address: "", amount: "" }] },
      }),
    ],
  ])("isn't read from %s", (_what, stored) => {
    if (stored) localStorage.setItem("phosmo.draft", stored);
    expect(loadDraft()).toBeUndefined();
  });

  it("says when the browser didn't keep it", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(saveDraft(emptyDraft())).toBe(false);
    expect(saveDraftPicture({ src: "data:,", color: "#000000" })).toBe(false);
  });
});
