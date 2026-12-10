// Data demos for /dev/ui. Imported only by the dev-only workbench page, so
// production builds drop it with the page.

import Sprout from "@lucide/solid/icons/sprout";
import { createSignal, For } from "solid-js";

import { Address } from "~/components/ui/address";
import { Amount } from "~/components/ui/amount";
import { Avatar, type AvatarLook, AvatarStack } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Countdown } from "~/components/ui/countdown";
import { EmptyState } from "~/components/ui/empty-state";
import { Price, PriceChange } from "~/components/ui/price";
import { Progress, ProgressLabel, ProgressValue } from "~/components/ui/progress";
import { RaiseBar } from "~/components/ui/raise-bar";
import { ScoreBar, ScoreDot } from "~/components/ui/score-bar";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { TimeAgo } from "~/components/ui/time-ago";
import { InfoTip } from "~/components/ui/tooltip";
import { formatAmount } from "~/lib/format";

import { Demo } from "./demo";

const mon = (amount: number) => BigInt(Math.round(amount * 1e6)) * 10n ** 12n;
const target = mon(10_000);
const raises = [0, 4_200, 7_250.75, 10_000];

// A stand-in photo, so the workbench needs no network.
const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#c9b8a6"/><circle cx="20" cy="16" r="7" fill="#6b5442"/><path d="M6 40c2-9 8-13 14-13s12 4 14 13z" fill="#6b5442"/></svg>',
)}`;

const people = [
  { key: "mira", name: "mira", address: "0x71c4b2e19f3a8d0c6e55a2b9d1f04e7c3a9a2f00", src: photo },
  { key: "jonas", name: "jonas.eth", address: "0x3a9be1f0c27d84a5f6e3b0c9d12e7a4f58b1e1f0" },
  { key: "anon", address: "0xb71c44c2a9e0d35f81b6c2e7a09d4f3c5e8b44c2" },
  { key: "sol", name: "Sol Ortega", address: "0x09da7b3e5f1c28d94b6a0e3f7c2d15b8a9e0a7b3" },
  { key: "kai", name: "kai", address: "0xe520c9d7b4a1f36e8d2c05b9a7f13e6d4c80c9d0" },
  { key: "lea", name: "lea", address: "0x7f1b2a8c3e9d05f4a6b1c7e2d8f39a0b4c6e2a80" },
];

// More wallets without a name, to judge how far apart the looks stay.
const wallets = Array.from(
  { length: 12 },
  (_, i) => `0x${((i + 1) * 2_654_435_761).toString(16).padStart(10, "0").repeat(4)}`,
);

const activity = [
  { who: people[0], amount: mon(250), when: "2m ago" },
  { who: people[2], amount: mon(1_000), when: "6m ago" },
  { who: people[1], amount: mon(40.5), when: "11m ago" },
];

// A 600 MON minimum and a 1,500 MON maximum, at each stage of a raise.
const raiseStates: { label: string; value: number; muted?: boolean }[] = [
  { label: "not open", value: 0 },
  { label: "a sliver", value: 12 },
  { label: "below the minimum", value: 410 },
  { label: "just past it", value: 650 },
  { label: "well past it", value: 1_200 },
  { label: "at the maximum", value: 1_500 },
  { label: "failed", value: 180, muted: true },
];

const now = Date.now();
const countdowns = [
  { label: "days", to: now + 3 * 86_400_000 + 4 * 3_600_000 + 60_000 },
  { label: "hours", to: now + 4 * 3_600_000 + 12 * 60_000 + 30_000 },
  { label: "last hour, ticks each second", to: now + 12 * 60_000 + 30_000 },
  { label: "ended", to: now - 60_000 },
];

const timesAgo = [
  { label: "seconds ago", from: now - 20_000 },
  { label: "minutes ago", from: now - 5 * 60_000 },
  { label: "days ago", from: now - 2 * 86_400_000 - 5 * 3_600_000 },
];

export function Data() {
  return (
    <div class="flex flex-col gap-8">
      <Demo
        title="Progress"
        hint="The raise bar: md on the seed page, sm in a card. Reaching the target turns it green. A seed card's bar runs to the minimum; the percent beside it says how far past. muted greys the fill of a raise that ended without launching."
      >
        <div class="grid max-w-md gap-5">
          <For each={raises}>
            {(raised) => (
              <Progress
                value={raised}
                max={10_000}
                getValueLabel={() =>
                  `${formatAmount(mon(raised))} of ${formatAmount(target)} MON raised`
                }
              >
                <ProgressLabel>Raised</ProgressLabel>
                <ProgressValue>
                  <Amount value={mon(raised)} /> / <Amount value={target} symbol="MON" />
                </ProgressValue>
              </Progress>
            )}
          </For>
          <Progress value={72} size="sm" aria-label="Raised" />
          <For each={[300, 600]}>
            {(committed) => (
              <Progress
                value={committed}
                max={600}
                size="sm"
                getValueLabel={() => `${committed} MON committed of the 600 MON minimum`}
              >
                <ProgressLabel class="text-xs font-normal text-text-muted">
                  {committed} MON committed
                </ProgressLabel>
                <ProgressValue class="text-xs">
                  {Math.floor((committed / 600) * 100)}% of min
                </ProgressValue>
              </Progress>
            )}
          </For>
          <Progress
            value={340}
            max={1_000}
            size="sm"
            muted
            getValueLabel={() => "340 MON committed, minimum of 1,000 MON missed"}
          >
            <ProgressLabel class="text-xs font-normal text-text-muted">
              Minimum missed, refunds open
            </ProgressLabel>
            <ProgressValue class="text-xs">34% of min</ProgressValue>
          </Progress>
        </div>
      </Demo>

      <Demo
        title="RaiseBar"
        hint="A Progress from nothing to the maximum, with the minimum as a line: thick up to it, slim past it. Below the minimum the line sits at 85% and the bar is the text colour; past it the line moves to 15% and the bar turns blue, lilac at the maximum. muted greys it for a failed raise. minimumTip explains the line on a pointer that hovers."
      >
        <div class="grid w-fit grid-cols-[auto_14.5rem_11rem] items-center gap-x-6 gap-y-3 text-sm">
          <For each={raiseStates}>
            {(state) => (
              <>
                <span class="text-text-muted">{state.label}</span>
                <RaiseBar
                  aria-label={`Raise, ${state.label}`}
                  value={state.value}
                  minimum={600}
                  maximum={1_500}
                  muted={state.muted}
                  minimumTip={
                    <>
                      <strong>Minimum 600 MON</strong>
                      If the window closes below it, everyone is refunded in full.
                    </>
                  }
                />
                <RaiseBar
                  aria-label={`Raise, ${state.label}, small`}
                  value={state.value}
                  minimum={600}
                  maximum={1_500}
                  muted={state.muted}
                  size="sm"
                />
              </>
            )}
          </For>
        </div>
      </Demo>

      <Demo
        title="ScoreBar"
        hint="A Meter: in a card the bar alone with an InfoTip; on the seed page with the word. Levels below 40 and 70 are placeholders."
      >
        <div class="grid max-w-md gap-4">
          <For each={[28, 57, 86]}>
            {(score) => (
              <div class="flex items-center gap-2">
                <ScoreBar value={score} class="flex-1" />
                <InfoTip label="About the score">{score} / 100</InfoTip>
              </div>
            )}
          </For>
          <ScoreBar value={82} showLevel />
          <div class="flex items-center gap-4 text-sm">
            <For each={[31, 64, 82]}>{(score) => <ScoreDot value={score} />}</For>
            <span class="text-xs text-text-muted">ScoreDot: where a bar won't fit</span>
          </div>
        </div>
      </Demo>

      <AvatarDemos />

      <Demo
        title="Address"
        hint="Mono, cut in the middle; the full value is in the title and on the clipboard. A tap copies and says so in a toast."
      >
        <div class="flex flex-col items-start gap-2">
          <Address value={people[0].address} />
          <Address
            value="0x8f2a91c4e07b35d6a2f1c9e08b4d7a3f6c2e5b91d0a4f7c3e8b2d6a1f5c9c41d"
            kind="hash"
          />
          <Address value={people[1].address} copyable={false} />
          <Address value={people[0].address} full class="max-w-64" />
        </div>
      </Demo>

      <Demo
        title="Amount, Price and PriceChange"
        hint="Amounts are cut, never rounded up, and keep the exact value in <data>. Prices round to four significant digits. A change shows an arrow and a sign, not only a colour."
      >
        <div class="grid w-fit grid-cols-[auto_auto] items-baseline gap-x-6 gap-y-2 text-sm">
          <span class="text-text-muted">balance</span>
          <Amount value={1_250_999_990_000_000_000_000n} symbol="MON" />
          <span class="text-text-muted">dust</span>
          <Amount value={3n} symbol="MON" />
          <span class="text-text-muted">compact</span>
          <Amount value={mon(1_250_000)} symbol="MON" compact />
          <span class="text-text-muted">price</span>
          <Price value="0.000042137" symbol="MON" />
          <span class="text-text-muted">up</span>
          <PriceChange value={0.124} />
          <span class="text-text-muted">down</span>
          <PriceChange value={-0.031} />
          <span class="text-text-muted">flat</span>
          <PriceChange value={0} />
        </div>
      </Demo>

      <Demo
        title="Countdown"
        hint="The two largest units, or the largest alone in a list (units={1}); each second in the last hour, else each minute. A prefix or suffix goes away with the time, leaving the ended text. In the last hour it carries data-soon, here in full colour. TimeAgo is its counterpart for the past. Hover for the full date."
      >
        <div class="grid w-fit grid-cols-[auto_auto_auto] items-baseline gap-x-6 gap-y-2 text-sm">
          <For each={countdowns}>
            {(countdown) => (
              <>
                <span class="text-text-muted">{countdown.label}</span>
                <span class="text-text-muted [&>[data-soon]]:text-text">
                  <Countdown to={countdown.to} suffix=" left" ended="Closing" />
                </span>
                <Countdown to={countdown.to} units={1} prefix="Ends in " ended="Closed" />
              </>
            )}
          </For>
          <For each={timesAgo}>
            {(ago) => (
              <>
                <span class="text-text-muted">{ago.label}</span>
                <TimeAgo from={ago.from} class="col-span-2" />
              </>
            )}
          </For>
        </div>
      </Demo>

      <Demo
        title="Table"
        hint="A seed's activity. Numbers align right; a wide table scrolls sideways."
      >
        <Table class="max-w-xl">
          <TableHeader>
            <TableRow>
              <TableHead>Backer</TableHead>
              <TableHead numeric>Amount</TableHead>
              <TableHead numeric>When</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <For each={activity}>
              {(row) => (
                <TableRow>
                  <TableCell>
                    <span class="flex items-center gap-2">
                      <Avatar
                        size="sm"
                        name={row.who.name}
                        address={row.who.address}
                        src={row.who.src}
                        decorative
                      />
                      <Address value={row.who.address} copyable={false} />
                    </span>
                  </TableCell>
                  <TableCell numeric>
                    <Amount value={row.amount} symbol="MON" />
                  </TableCell>
                  <TableCell numeric class="text-text-muted">
                    {row.when}
                  </TableCell>
                </TableRow>
              )}
            </For>
          </TableBody>
        </Table>
      </Demo>

      <Demo title="EmptyState" hint="An empty list: why it's empty and what to do next.">
        <EmptyState
          class="max-w-xl"
          icon={<Sprout />}
          title="No commitments yet"
          description="Seeds you back show up here, with what you can claim and what's vesting."
        >
          <Button variant="primary">Discover seeds</Button>
        </EmptyState>
      </Demo>
    </div>
  );
}

function AvatarDemos() {
  const [look, setLook] = createSignal<AvatarLook>("squares");
  return (
    <Demo
      title="Avatar and AvatarStack"
      hint="A picture; without one, squares from the address, or a gradient from it with initials when there's a name (not at sm). The last one's picture fails to load."
    >
      <div class="flex flex-col gap-4">
        <SegmentedControl
          aria-label="Avatar look"
          size="sm"
          value={look()}
          onValueChange={(value) => value && setLook(value as AvatarLook)}
        >
          <SegmentedControlItem value="squares">squares</SegmentedControlItem>
          <SegmentedControlItem value="gradient">gradient</SegmentedControlItem>
        </SegmentedControl>
        <For each={["sm", "md", "lg"] as const}>
          {(size) => (
            <div class="flex items-center gap-3">
              <span class="w-6 text-xs text-text-muted">{size}</span>
              <For each={people.slice(0, 4)} keyed={(person) => person.key}>
                {(person) => (
                  <Avatar
                    size={size}
                    look={look()}
                    src={person().src}
                    name={person().name}
                    address={person().address}
                  />
                )}
              </For>
              <Avatar
                size={size}
                look={look()}
                src="/missing-avatar.png"
                name="kai"
                address={people[4].address}
              />
            </div>
          )}
        </For>
        <div class="flex flex-wrap items-center gap-2">
          <For each={wallets}>{(address) => <Avatar look={look()} address={address} />}</For>
        </div>
        <div class="flex flex-wrap items-center gap-6">
          <AvatarStack label="Founders" look={look()} people={people.slice(0, 2)} />
          <AvatarStack label="Founders" look={look()} people={people} />
          <Card class="w-fit [--avatar-ring:var(--color-surface)]">
            <CardContent class="flex items-center gap-2 text-sm text-text-muted">
              <AvatarStack label="Backers" look={look()} people={people} size="sm" max={4} />
              24 backers
            </CardContent>
          </Card>
        </div>
      </div>
    </Demo>
  );
}
