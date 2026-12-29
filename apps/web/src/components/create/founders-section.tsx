import UserPlus from "@lucide/solid/icons/user-plus";
import X from "@lucide/solid/icons/x";
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";

import { SectionCard } from "~/components/token/section-card";
import { AmountInput } from "~/components/ui/amount-input";
import { Avatar } from "~/components/ui/avatar";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "~/components/ui/field";
import { IconButton } from "~/components/ui/icon-button";
import { NumberStepper } from "~/components/ui/number-stepper";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { Switch } from "~/components/ui/switch";
import { formatCount } from "~/lib/format";
import {
  type Draft,
  type DraftFounder,
  MAX_TOKENS,
  setSameLock,
  SHARE_DECIMALS,
  tokensFromPercent,
  YOU,
} from "~/lib/launch-draft";
import { affordable, amountIn, dollars, foundersTokens } from "~/lib/launch-plan";
import { MAX_FOUNDERS } from "~/lib/launch-rules";
import { pairDecimals, TOTAL_SUPPLY } from "~/lib/token";

import { AddWallet } from "./add-wallet";
import { useLaunchForm } from "./create-state";
import { OwnLocks, SharedLock } from "./lock-fields";
import { WalletName } from "./wallet-name";
import { aboutDollars, moneyText, nameFor, shareText } from "./words";

// What the founders buy at launch. Alone that is one amount, in percent or in
// the pair token; with co-founders it is a list, and whoever launches pays
// for all of it. The locks show once there is something to lock.

export function FoundersSection() {
  const form = useLaunchForm();
  const team = () => form.draft.founders.length > 1;
  return (
    <SectionCard
      title={team() ? "Founders' tokens" : "Your tokens"}
      note={team() ? "Optional, 20% together at most" : "Optional, 20% at most"}
    >
      <Show when={team()} fallback={<Alone />}>
        <Team />
      </Show>
    </SectionCard>
  );
}

function AddCoFounder(props: { note: JSX.Element; noteFirst?: boolean }) {
  const form = useLaunchForm();
  return (
    <Show when={form.draft.founders.length < MAX_FOUNDERS} fallback={props.note}>
      <AddWallet
        note={props.note}
        noteFirst={props.noteFirst}
        onAdd={(address) => form.addCoFounder(address)}
      >
        <UserPlus aria-hidden="true" />
        Add co-founder
      </AddWallet>
    </Show>
  );
}

/** What the wallet has, what the launch needs, and the share that would fit. */
function NotEnough() {
  const form = useLaunchForm();
  const text = () => {
    const pair = form.short();
    const have = form.funds();
    if (!pair || !have) return undefined;
    const needs = `You have ${moneyText(have[pair], pair)}, and this launch needs ${moneyText(form.cost().total[pair], pair)}.`;
    if (foundersTokens(form.plan()) === 0) return needs;
    const fits = affordable(form.plan(), form.terms(), have);
    // Cut, so that what it names does fit.
    const percent = Math.floor((fits / Number(TOTAL_SUPPLY)) * 1_000) / 10;
    return percent > 0 ? `${needs} Up to ${percent}% would fit.` : needs;
  };
  return <Show when={text()}>{(words) => <p class="text-danger-text">{words()}</p>}</Show>;
}

// ---------------------------------------------------------------------------
// One founder

/** The buttons under the amount, in percent of the supply. */
const PICKS = ["0", "1", "2", "5", "10"];
/** What a rounded amount of the pair token can be off by, in tokens: 0.001% of the supply. */
const CLOSE = Number(TOTAL_SUPPLY) / 100_000;

function Alone() {
  const form = useLaunchForm();
  const { draft, setDraft } = form;
  const you = () => form.plan().founders[0];
  const startCap = () => form.terms().startCap[draft.pair];
  /** The amount before the unit was switched, to come back to the same text. */
  let before: { from: string; to: string } | undefined;

  const setAmount = (text: string) =>
    setDraft((now) => {
      now.founders[0].amount = text;
    });
  const pick = (percent: string) => {
    const tokens = tokensFromPercent(percent);
    setAmount(
      draft.unit === "percent" ? percent : amountIn("pair", tokens, draft.pair, startCap()),
    );
  };
  const picked = () => {
    const { tokens } = you();
    if (tokens === 0) return "0";
    return (
      PICKS.slice(1).find((pick) => Math.abs(tokensFromPercent(pick) - tokens) < CLOSE) ?? null
    );
  };
  const setUnit = (unit: Draft["unit"]) => {
    const from = draft.founders[0].amount;
    const to =
      before?.to === from ? before.from : amountIn(unit, you().tokens, draft.pair, startCap());
    before = { from, to };
    setDraft((now) => {
      now.unit = unit;
      now.founders[0].amount = to;
    });
  };
  const percent = () => draft.unit === "percent";
  const invalid = () => Boolean(form.errorAt("shares") ?? form.short());

  return (
    <>
      <div class="flex flex-col gap-2.5">
        <Field invalid={invalid()}>
          <AmountInput
            size="lg"
            data-field="shares"
            aria-label={`Your tokens, in ${percent() ? "percent of the supply" : draft.pair}`}
            value={draft.founders[0].amount}
            onValueChange={setAmount}
            decimals={percent() ? SHARE_DECIMALS : pairDecimals[draft.pair]}
            class="pr-2"
            symbol={
              <SegmentedControl
                size="sm"
                aria-label="Amount in"
                value={draft.unit}
                onValueChange={(unit) => unit && setUnit(unit as Draft["unit"])}
              >
                <SegmentedControlItem value="percent" aria-label="Percent">
                  %
                </SegmentedControlItem>
                <SegmentedControlItem value="pair">{draft.pair}</SegmentedControlItem>
              </SegmentedControl>
            }
          />
          <Show when={form.errorAt("shares")}>
            {(error) => <FieldError match>{error()}</FieldError>}
          </Show>
        </Field>
        <SegmentedControl
          aria-label="Your tokens, a common share"
          class="w-full *:data-[slot=segmented-control-item]:px-1"
          value={picked()}
          onValueChange={(share) => share && pick(String(share))}
        >
          <For each={PICKS}>
            {(share) => (
              <SegmentedControlItem value={share}>
                {share === "0" ? "None" : `${share}%`}
              </SegmentedControlItem>
            )}
          </For>
        </SegmentedControl>
      </div>
      <NotEnough />
      <p class="text-text-muted">
        <Show
          when={you().tokens > 0}
          fallback="Buy some at launch, before anyone else and without the sniper fee. Or start with none: launching then costs only $1."
        >
          {formatCount(you().tokens)} {form.plan().ticker || "tokens"} for about{" "}
          {moneyText(form.cost().tokens, draft.pair)} (
          {aboutDollars(dollars(form.cost().tokens, draft.pair, form.terms().monPrice))}). Bought
          before anyone else, without the sniper fee.
        </Show>
      </p>
      <Show when={you().tokens > 0}>
        <SharedLock founder={draft.founders[0]} />
      </Show>
      <div class="border-t border-border pt-4">
        <AddCoFounder
          noteFirst
          note={<span class="text-text-muted">Launching with others?</span>}
        />
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Several

/** What minus and plus change a share by, in percent of the supply. */
const STEP = 0.5;

function Team() {
  const form = useLaunchForm();
  const { draft, setDraft } = form;
  const total = () => foundersTokens(form.plan());
  const full = () => total() >= MAX_TOKENS;
  const holding = () => form.plan().founders.filter((founder) => founder.tokens > 0).length;
  const error = () => form.errorAt("shares");
  return (
    <>
      <ul data-field="shares" class="flex flex-col divide-y divide-border">
        <For each={draft.founders} keyed={(founder) => founder.id}>
          {(founder) => <FounderRow founder={founder()} full={full()} invalid={Boolean(error())} />}
        </For>
      </ul>
      <NotEnough />
      <AddCoFounder
        note={
          <span role="status" class={error() ? "text-danger-text" : "text-text-muted"}>
            <Show when={!error()} fallback={error()}>
              Together {shareText(total())}
              <Show when={total() > 0}>
                , about {moneyText(form.cost().tokens, draft.pair)}. You pay for all
              </Show>
            </Show>
          </span>
        }
      />
      <Show when={total() > 0}>
        <Show when={draft.sameLock} fallback={<OwnLocks />}>
          <SharedLock founder={draft.founders[0]} />
        </Show>
      </Show>
      <Show when={holding() > 1 || !draft.sameLock}>
        <Field
          orientation="horizontal"
          class="items-center justify-between gap-4 border-t border-border pt-4"
        >
          <FieldContent>
            <FieldLabel>Same lock for every founder</FieldLabel>
            <Show when={!draft.sameLock}>
              <FieldDescription>The shortest lock counts for the score</FieldDescription>
            </Show>
          </FieldContent>
          <Switch
            checked={draft.sameLock}
            onCheckedChange={(same) => setDraft((now) => setSameLock(now, same))}
          />
        </Field>
      </Show>
    </>
  );
}

function FounderRow(props: { founder: DraftFounder; full: boolean; invalid: boolean }) {
  const form = useLaunchForm();
  const isYou = () => props.founder.id === YOU;
  const name = () => nameFor(props.founder);
  const address = () => props.founder.address || form.issuer() || "";
  return (
    <li class="flex flex-wrap items-center gap-x-3 gap-y-3 py-4 first:pt-0 last:pb-0 md:flex-nowrap">
      <span class="flex min-w-0 flex-1 items-center gap-3">
        <Avatar address={address()} look="shapes" size="lg" decorative />
        <span class="min-w-0">
          <span title={props.founder.address || undefined} class="block truncate font-medium">
            <WalletName wallet={props.founder} />
          </span>
          <span class="block text-text-muted">{isYou() ? "Issuer" : "Co-founder"}</span>
        </span>
      </span>
      {/* On a phone the share takes a line of its own, under the name and its remove button. */}
      <NumberStepper
        data-field={`share-${props.founder.id}`}
        label={isYou() ? "Your share" : `Share of ${name()}`}
        value={props.founder.amount === "" ? null : Number(props.founder.amount)}
        onValueChange={(value) =>
          form.setAmount(props.founder.id, value === null ? "" : String(value))
        }
        step={STEP}
        digits={SHARE_DECIMALS}
        percent
        min={0}
        max={100}
        full={props.full}
        invalid={props.invalid}
        class="max-md:order-1"
      />
      <Show when={!isYou()} fallback={<span class="w-8 max-md:hidden" />}>
        <IconButton
          label={`Remove ${name()}`}
          variant="ghost"
          size="sm"
          class="text-text-muted max-md:-mr-3 max-md:size-11"
          onClick={() => form.removeWallet(props.founder.id)}
        >
          <X aria-hidden="true" />
        </IconButton>
      </Show>
    </li>
  );
}
