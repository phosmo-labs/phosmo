import ChevronUp from "@lucide/solid/icons/chevron-up";
import { Show } from "solid-js";

import { TradeBarFrame } from "~/components/token/trade-bar";
import { shortenAddress } from "~/components/ui/address";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { scoreFills, scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { networkInfo } from "~/lib/chains";
import { cn } from "~/lib/cn";
import { hasSigned } from "~/lib/launch-service";
import { walletState } from "~/lib/wallet";

import { ActionButton } from "./action-button";
import { useLaunchForm } from "./create-state";
import { PlanPicture } from "./plan-terms";
import { CostRows, NotLiveNote, Preview, ScoreBox } from "./summary";
import { aboutDollars, moneyText } from "./words";

// Below 1024px the summary has no column of its own: this bar stays at the
// bottom with the score, what the launch costs and the main button. The left
// half opens the rest of the summary in a sheet.

export function FormBar() {
  const form = useLaunchForm();
  const score = () => form.score().score;
  const level = () => scoreLevel(score());
  /** The cost, or what stands in the way of launching. */
  const line = () => {
    const wallet = walletState();
    const pair = form.short();
    const have = form.funds();
    if (form.over()) return "Over the 20% limit";
    if (form.action() === "switch" && wallet.status === "connected") {
      return `Wallet is on ${networkInfo(wallet.chainId).name}`;
    }
    if (pair && have) return `You have ${moneyText(have[pair], pair)}`;
    return `You pay ${aboutDollars(form.cost().worth)}`;
  };
  return (
    <TradeBarFrame>
      <Dialog>
        <DialogTrigger
          render={(part) => (
            <button
              {...part}
              type="button"
              class="-mx-1.5 flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 text-left"
            >
              <PlanPicture plan={form.plan()} picture={form.picture()} size="sm" />
              <span class="min-w-0">
                <span class="flex items-center gap-1.5 text-sm leading-5 font-semibold">
                  <span
                    aria-hidden="true"
                    class={cn("size-2 shrink-0 rounded-full", scoreFills[level()])}
                  />
                  <span>
                    <span class="sr-only">Score </span>
                    {score()} {scoreWords[level()]}
                  </span>
                  <ChevronUp aria-hidden="true" class="size-3.5 text-text-muted" />
                </span>
                <span class="block truncate text-xs leading-4.5 text-text-muted tabular-nums">
                  {line()}
                </span>
              </span>
            </button>
          )}
        />
        <DialogContent>
          <DialogHeader class="sr-only">
            <DialogTitle>Preview, score and cost</DialogTitle>
          </DialogHeader>
          <div class="flex flex-col gap-4 text-sm not-sheet:pt-6">
            <Preview />
            <ScoreBox />
            <div class="border-t border-border" />
            <CostRows />
            <NotLiveNote />
          </div>
        </DialogContent>
      </Dialog>
      <ActionButton compact class="min-w-28" />
    </TradeBarFrame>
  );
}

/** The bar while the terms are out for signatures: the page itself shows the summary by then. */
export function SignaturesBar() {
  const form = useLaunchForm();
  const line = () => {
    const invite = form.signing();
    if (!invite) return "";
    if (form.signatures() === "expired") return "The signatures expired";
    if (form.signatures() === "signed") return "Everyone has signed";
    const others = invite.plan.founders.slice(1);
    const signed = others.filter((founder) => hasSigned(invite, founder.address)).length;
    return `${signed} of ${others.length} signed`;
  };
  return (
    <TradeBarFrame>
      <div class="flex min-w-0 items-center gap-2.5">
        <PlanPicture plan={form.plan()} picture={form.picture()} size="sm" />
        <div class="min-w-0">
          <p class="truncate text-sm leading-5 font-semibold">{form.plan().name}</p>
          <p class="truncate text-xs leading-4.5 text-text-muted">{line()}</p>
        </div>
      </div>
      <Show
        when={form.action() !== "other"}
        fallback={
          <p class="shrink-0 text-right text-xs text-text-muted">
            Switch to
            <br />
            <span class="font-mono">{shortenAddress(form.plan().founders[0].address)}</span>
          </p>
        }
      >
        <ActionButton compact class="min-w-28" />
      </Show>
    </TradeBarFrame>
  );
}
