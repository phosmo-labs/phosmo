import Plus from "@lucide/solid/icons/plus";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Match, Show, Switch } from "solid-js";

import { SectionCard } from "~/components/token/section-card";
import { SplitBar, SplitSwatch } from "~/components/token/split-bar";
import { AmountInput } from "~/components/ui/amount-input";
import { Avatar } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "~/components/ui/field";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { Switch as SwitchInput } from "~/components/ui/switch";
import { formatPercent } from "~/lib/format";
import {
  addWallet,
  isPoolChoice,
  PART_DECIMALS,
  percentFromPoints,
  POOL_CHOICES,
  setPool,
  SHAREABLE,
  splitOf,
  WHOLE_FEE,
  YOU,
} from "~/lib/launch-draft";
import { MAX_FEE_WALLETS } from "~/lib/launch-rules";
import { type Pair, TRADING_FEE } from "~/lib/token";

import { AddWallet } from "./add-wallet";
import { useLaunchForm } from "./create-state";
import { RowClose, rowCloseGap } from "./row-close";
import { WalletName } from "./wallet-name";
import { nameFor, partText } from "./words";

// What people pay with, and who gets the trading fee. One switch says whether
// the founders earn from trades at all; the exact split is folded under it.
// Its figures are parts of a trade, as on the Fees page.

const POOL = "pool";
const PHOSMO = "phosmo";
const OTHER = "other";

type Wallet = { id: string; address: string };

/** A part of the bar: the pool's, Phosmo's, one wallet's, or that of everyone who earns. */
type Part = { id: string; points: number; name?: string; wallet?: Wallet };

const sumOf = (parts: { points: number }[]) => parts.reduce((sum, part) => sum + part.points, 0);

export function TradingSection() {
  const form = useLaunchForm();
  const { draft, setDraft } = form;
  // A split that doesn't add up can't be folded away, and once it does it stays
  // open: only "Done" closes it.
  const [changing, setChanging] = createSignal<boolean>(
    (before) => Boolean(form.errorAt("split")) || Boolean(before),
  );
  const split = createMemo(() => splitOf(draft));
  /**
   * Everyone with a part, in the order of the bar and its legend. The bar has
   * four shades, so from three wallets on they are one part; the rows under
   * "Change split" have each.
   */
  const shown = createMemo((): Part[] => {
    const wallets = [...draft.founders, ...draft.wallets];
    const { parts } = split();
    const each = parts.map((part, i) => ({ ...part, wallet: wallets[i] }));
    const together = { id: "all", points: sumOf(parts) };
    return [
      { id: POOL, name: "Pool", points: split().pool },
      ...(each.length > 2 ? [together] : each),
      { id: PHOSMO, name: "Phosmo", points: WHOLE_FEE - SHAREABLE },
    ].filter((part) => part.points > 0);
  });
  const open = () => draft.earn && changing();
  const toggle = () => {
    if (open() && form.errorAt("split")) form.goTo("split");
    else setChanging(!open());
  };

  return (
    <SectionCard title="Trading" note={`Every trade costs ${formatPercent(TRADING_FEE)}`}>
      <Field orientation="horizontal" class="items-center justify-between gap-4">
        <FieldContent>
          <FieldLabel>Pair token</FieldLabel>
          <FieldDescription>What people pay with</FieldDescription>
        </FieldContent>
        <SegmentedControl
          class="w-36 shrink-0 md:w-44"
          value={draft.pair}
          onValueChange={(pair) => pair && form.setPair(pair as Pair)}
        >
          <SegmentedControlItem value="MON">MON</SegmentedControlItem>
          <SegmentedControlItem value="USDC">USDC</SegmentedControlItem>
        </SegmentedControl>
      </Field>

      <div class="flex flex-col gap-3.5 border-t border-border pt-4">
        <Field orientation="horizontal" class="items-center justify-between gap-4">
          <FieldContent>
            <FieldLabel>Earn from trades</FieldLabel>
            <FieldDescription>
              <EarnText />
            </FieldDescription>
          </FieldContent>
          <SwitchInput
            checked={draft.earn}
            onCheckedChange={(earn) =>
              setDraft((now) => {
                now.earn = earn;
              })
            }
          />
        </Field>
        <SplitBar shares={shown().map((part) => part.points)} />
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <ul class="flex flex-wrap gap-x-4 gap-y-1">
            <For each={shown()} keyed={(part) => part.id}>
              {(part, index) => (
                <li class="flex items-center gap-2">
                  <SplitSwatch index={index()} />
                  <span>
                    <span class="font-medium tabular-nums">{partText(part().points)}</span>{" "}
                    <span class="text-text-muted">
                      <PartName part={part()} />
                    </span>
                  </span>
                </li>
              )}
            </For>
          </ul>
          <Show when={draft.earn}>
            <Button
              variant="outline"
              size="sm"
              class="max-md:h-10"
              aria-expanded={open() ? "true" : "false"}
              onClick={toggle}
            >
              {open() ? "Done" : "Change split"}
            </Button>
          </Show>
        </div>
        <Show when={open()}>
          <ChangeSplit />
        </Show>
      </div>
    </SectionCard>
  );
}

function PartName(props: { part: Part }): JSX.Element {
  return (
    <Show when={props.part.wallet} fallback={props.part.name ?? <Earners />}>
      {(wallet) => <WalletName wallet={wallet()} />}
    </Show>
  );
}

/** Whoever gets a part beside the pool: "You", "You and 0x2B5A…D6cF", "You and 3 others". */
function Earners() {
  const { draft } = useLaunchForm();
  const others = () => [...draft.founders.slice(1), ...draft.wallets];
  return (
    <Switch fallback={`You and ${others().length} others`}>
      <Match when={others().length === 0}>You</Match>
      <Match when={others().length === 1}>
        You and <WalletName wallet={others()[0]} />
      </Match>
    </Switch>
  );
}

/** What the switch comes to. */
function EarnText() {
  const { draft } = useLaunchForm();
  const shared = createMemo(() => sumOf(splitOf(draft).parts));
  const alone = () => draft.founders.length + draft.wallets.length === 1;
  return (
    <Switch
      fallback={
        <>
          <Earners /> {alone() ? "get" : "share"} {partText(shared())} of every trade
          {alone() ? `, paid in ${draft.pair}` : ""}
        </>
      }
    >
      <Match when={!draft.earn}>
        {draft.founders.length > 1
          ? "Off for all founders: their part goes into the locked pool too"
          : "Off: your part goes into the locked pool too"}
      </Match>
      <Match when={shared() === 0}>
        Nothing is left for you: all of it goes into the locked pool
      </Match>
    </Switch>
  );
}

/** The pool's part, then what each founder and wallet gets of the rest. */
function ChangeSplit() {
  const form = useLaunchForm();
  const { draft, setDraft } = form;
  const split = createMemo(() => splitOf(draft));
  const alone = () => draft.founders.length + draft.wallets.length === 1;
  const poolChoice = () => {
    if (draft.split.other) return OTHER;
    const pool = percentFromPoints(split().pool);
    return isPoolChoice(pool) ? pool : null;
  };
  const wallets = () => [
    ...draft.founders.map(({ id, address }, i) => ({
      id,
      address,
      role: i === 0 ? "Issuer" : "Co-founder",
    })),
    ...draft.wallets.map(({ id, address }) => ({ id, address, role: "Fee only" })),
  ];
  const pointsOf = (id: string) => split().parts.find((part) => part.id === id)?.points ?? 0;
  return (
    <div data-field="split" class="flex flex-col gap-3.5">
      <Field invalid={Boolean(form.errorAt("split"))}>
        <FieldLabel>Goes back into the pool</FieldLabel>
        <SegmentedControl
          class="w-full *:data-[slot=segmented-control-item]:px-1"
          value={poolChoice()}
          onValueChange={(pool) => {
            if (!pool) return;
            const now = percentFromPoints(split().pool);
            setDraft((next) =>
              pool === OTHER ? setPool(next, now, true) : setPool(next, String(pool)),
            );
          }}
        >
          <For each={POOL_CHOICES}>
            {(pool) => (
              <SegmentedControlItem value={pool}>
                {pool === "0" ? "None" : `${pool}%`}
              </SegmentedControlItem>
            )}
          </For>
          <SegmentedControlItem value={OTHER}>Other</SegmentedControlItem>
        </SegmentedControl>
        <Show when={form.errorAt("split")}>
          {(error) => <FieldError match>{error()}</FieldError>}
        </Show>
      </Field>
      <Show when={draft.split.other}>
        <PercentInput
          label="Goes back into the pool, in percent of a trade"
          value={draft.split.pool}
          onChange={(text) => setDraft((now) => setPool(now, text, true))}
          class="w-40"
        />
      </Show>
      <ul class="flex flex-col divide-y divide-border">
        <For each={wallets()} keyed={(wallet) => wallet.id}>
          {(wallet) => (
            // Tight enough on a phone for the whole short address, which is all there is to tell
            // wallets apart; the narrowest give up the face for it.
            <li class="flex items-center gap-2 py-3 first:pt-0 last:pb-0 md:gap-3">
              <Avatar
                address={wallet().address || form.issuer() || ""}
                look="shapes"
                size="md"
                decorative
                class="max-[22.5rem]:hidden"
              />
              <span class="min-w-0 flex-1">
                <span
                  title={wallet().address || undefined}
                  class="block truncate text-base font-medium"
                >
                  <WalletName wallet={wallet()} />
                </span>
                <span class="block text-text-muted">{wallet().role}</span>
              </span>
              <Show
                when={!alone()}
                fallback={
                  <span class="font-medium tabular-nums">{partText(pointsOf(wallet().id))}</span>
                }
              >
                <PercentInput
                  label={
                    wallet().id === YOU
                      ? "Your part, in percent of a trade"
                      : `Part of ${nameFor(wallet())}, in percent of a trade`
                  }
                  value={
                    draft.split.parts?.[wallet().id] ?? percentFromPoints(pointsOf(wallet().id))
                  }
                  onChange={(text) => form.setPart(wallet().id, text)}
                  class="w-24 md:w-26"
                />
                <Show
                  when={draft.wallets.some((other) => other.id === wallet().id)}
                  fallback={
                    <Show when={draft.wallets.length > 0}>
                      <span class={rowCloseGap} />
                    </Show>
                  }
                >
                  <RowClose
                    label={`Remove ${nameFor(wallet())}`}
                    onClick={() => form.removeWallet(wallet().id)}
                  />
                </Show>
              </Show>
            </li>
          )}
        </For>
      </ul>
      <Show when={wallets().length < MAX_FEE_WALLETS}>
        <div class="border-t border-border pt-3.5">
          <AddWallet
            to="wallets"
            note={<span class="text-text-muted">For a team or a cause</span>}
            onAdd={(address) => setDraft((now) => addWallet(now, address))}
          >
            <Plus aria-hidden="true" />
            Add a wallet
          </AddWallet>
        </div>
      </Show>
    </div>
  );
}

function PercentInput(props: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  class?: string;
}) {
  return (
    <AmountInput
      aria-label={props.label}
      value={props.value}
      onValueChange={(text) => props.onChange(text)}
      decimals={PART_DECIMALS}
      symbol="%"
      class={props.class}
    />
  );
}
