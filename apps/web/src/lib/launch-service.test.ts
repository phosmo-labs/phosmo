import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import type { LaunchPlan } from "./launch-plan";
import {
  createInvite,
  hasSigned,
  inviteStatus,
  launchService,
  renewInvite,
  oldSignatureUntil,
  reopenInvite,
  signedBefore,
} from "./launch-service";

const YOU = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
const IRIS = "0x2be0A7c5d84e2F9b1300000000000000000077D1";
const JUNE = "0x5d190000000000000000000000000000000Ee3B8";
const DAY = 86_400_000;

const founder = (id: string, address: string) => ({
  id,
  address,
  tokens: 10_000_000,
  lockDays: 90,
  releaseDays: 60,
});

const plan: LaunchPlan = {
  name: "Pocket Comet",
  ticker: "COMET",
  pair: "MON",
  founders: [founder("you", YOU), founder("a", IRIS), founder("b", JUNE)],
  pool: 8_000,
  parts: [],
};
const content = { plan, about: "", links: {} };
const other = { ...content, plan: { ...plan, ticker: "PC" } };

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("an invite", () => {
  it("is signed once every co-founder has, in any case of the address", () => {
    const invite = createInvite(content, 0);
    expect(inviteStatus(invite, 1)).toBe("waiting");
    expect(inviteStatus({ ...invite, signed: [IRIS] }, 1)).toBe("waiting");
    expect(inviteStatus({ ...invite, signed: [IRIS.toLowerCase(), JUNE] }, 1)).toBe("signed");
  });

  it("counts for seven days", () => {
    const invite = { ...createInvite(content, 0), signed: [IRIS, JUNE] };
    expect(inviteStatus(invite, 7 * DAY - 1)).toBe("signed");
    expect(inviteStatus(invite, 7 * DAY)).toBe("expired");
    expect(hasSigned(invite, IRIS, 7 * DAY)).toBe(false);
    expect(inviteStatus(renewInvite(invite, content, 7 * DAY), 7 * DAY)).toBe("waiting");
  });

  it("loses its signatures when the terms change, and remembers what was signed", () => {
    const open = reopenInvite({ ...createInvite(content, 0), signed: [IRIS] });
    expect(open).toMatchObject({ editing: true, signed: [] });
    const changed = renewInvite(open, other, 1);
    expect(changed).toMatchObject({ id: open.id, editing: false });
    expect(signedBefore(changed, IRIS.toLowerCase())?.ticker).toBe("COMET");
    expect(signedBefore(changed, JUNE)).toBeUndefined();
    // Back to what it was: nothing to point out.
    expect(signedBefore(renewInvite(open, content, 1), IRIS)).toBeUndefined();
  });

  it("knows until when a signature for the old terms can still be used", () => {
    const open = reopenInvite({ ...createInvite(content, 0), signed: [IRIS] });
    const changed = renewInvite(open, other, DAY);
    // Its own deadline, not the new one.
    expect(oldSignatureUntil(changed, IRIS.toLowerCase(), DAY)).toBe(7 * DAY);
    expect(oldSignatureUntil(changed, IRIS, 7 * DAY)).toBeUndefined();
    expect(oldSignatureUntil(changed, JUNE, DAY)).toBeUndefined();
  });
});

describe("the mock service", () => {
  it("keeps an invite, tells who is watching, and takes a signature once", async () => {
    const invite = createInvite(content);
    const onChange = vi.fn();
    const stop = launchService.watchInvite(invite.id, onChange);
    await launchService.saveInvite(invite);
    expect(await launchService.signInvite(invite, IRIS)).toBe(true);
    expect(await launchService.signInvite(invite, IRIS.toLowerCase())).toBe(true);
    expect((await launchService.readInvite(invite.id))?.signed).toHaveLength(1);
    expect(onChange).toHaveBeenCalledTimes(3);
    stop();
    await launchService.saveInvite(invite);
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("takes no signature for terms that have changed since they were read", async () => {
    const invite = createInvite(content);
    await launchService.saveInvite(reopenInvite(invite));
    expect(await launchService.signInvite(invite, IRIS)).toBe(false);
    await launchService.saveInvite({ ...renewInvite(invite, other), deadline: invite.deadline });
    expect(await launchService.signInvite(invite, IRIS)).toBe(false);
    expect(await launchService.readInvite("nowhere")).toBeNull();
  });

  it("takes back what one wallet signed, and nobody else's", async () => {
    const signed = { ...createInvite(content), signed: [IRIS, JUNE] };
    await launchService.saveInvite(signed);
    await launchService.withdrawSignatures(signed, IRIS.toLowerCase());
    expect((await launchService.readInvite(signed.id))?.signed).toEqual([JUNE]);

    const changed = renewInvite(reopenInvite(signed), other);
    await launchService.saveInvite(changed);
    await launchService.withdrawSignatures(changed, IRIS);
    const left = (await launchService.readInvite(signed.id))!;
    expect(oldSignatureUntil(left, IRIS)).toBeUndefined();
    expect(oldSignatureUntil(left, JUNE)).toBe(signed.deadline);
    expect(signedBefore(left, IRIS)?.ticker).toBe("COMET");
  });

  it("forgets a deleted invite, and tells who is watching", async () => {
    const invite = createInvite(content);
    await launchService.saveInvite(invite);
    const onChange = vi.fn();
    const stop = launchService.watchInvite(invite.id, onChange);
    await launchService.deleteInvite(invite.id);
    expect(onChange).toHaveBeenCalledOnce();
    expect(await launchService.readInvite(invite.id)).toBeNull();
    stop();
  });

  it("says when the browser didn't keep the invite", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await expect(launchService.saveInvite(createInvite(content))).rejects.toThrow();
  });

  it("sends nothing", async () => {
    const onSent = vi.fn();
    expect(await launchService.launch(plan, onSent)).toEqual({ result: "not-live" });
    expect(onSent).not.toHaveBeenCalled();
  });
});
