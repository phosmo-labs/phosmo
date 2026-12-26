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
import { LocalTime } from "~/components/ui/local-time";
import { Price, PriceChange } from "~/components/ui/price";
import { Progress, ProgressLabel, ProgressValue } from "~/components/ui/progress";
import { ScoreBar, ScoreDot } from "~/components/ui/score-bar";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableSort,
} from "~/components/ui/table";
import { TimeAgo } from "~/components/ui/time-ago";
import { InfoTip } from "~/components/ui/tooltip";
import { addressOnExplorer } from "~/lib/chains";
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
  { who: people[0], amount: mon(250), when: "2m ago", minutes: 2 },
  { who: people[2], amount: mon(1_000), when: "6m ago", minutes: 6 },
  { who: people[1], amount: mon(40.5), when: "11m ago", minutes: 11 },
];

type ActivitySort = { by: "amount" | "when"; sort: TableSort };

function sortedActivity(order: ActivitySort) {
  const sign = order.sort === "ascending" ? 1 : -1;
  return activity.toSorted((a, b) =>
    order.by === "amount"
      ? sign * (a.amount > b.amount ? 1 : a.amount < b.amount ? -1 : 0)
      : sign * (b.minutes - a.minutes),
  );
}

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
        hint="The raise bar: md on the seed page, sm in a card. Reaching the target turns it green; past it, it stays full (open task)."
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
        hint="Mono, cut in the middle; the full value is in the title. Once copied, the icon turns into a check mark. whole makes the text part of the button, for a line of facts. With an explorer the text is a link, and the button still copies. size xs for a card's small print, inherit inside a line of text."
      >
        <div class="flex flex-col items-start gap-2">
          <Address value={people[0].address} />
          <Address value={people[0].address} whole class="text-text-muted" />
          <Address
            value="0x8f2a91c4e07b35d6a2f1c9e08b4d7a3f6c2e5b91d0a4f7c3e8b2d6a1f5c9c41d"
            kind="hash"
          />
          <Address value={people[1].address} copyable={false} />
          <Address
            value={people[0].address}
            explorer={addressOnExplorer("monad", people[0].address)}
          />
          <Address value={people[0].address} full class="max-w-64" />
          <Address value={people[1].address} copyable={false} size="xs" />
        </div>
      </Demo>

      <Demo
        title="Amount, Price and PriceChange"
        hint="Amounts are cut, never rounded up, and keep the exact value in <data>. Prices round to four significant digits. A change shows an arrow and a sign, not only a colour; icon=triangle is the smaller mark for a card."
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
          <span class="text-text-muted">triangle</span>
          <span class="flex gap-3">
            <PriceChange value={0.217} icon="triangle" />
            <PriceChange value={-0.042} icon="triangle" />
          </span>
        </div>
      </Demo>

      <Demo
        title="Countdown"
        hint="The two largest units, the largest alone in a list (units={1}), or a clock for a short countdown in full view; each second in the last hour, else each minute. A prefix or suffix goes away with the time, leaving the ended text. In the last hour it carries data-soon, here in full colour. TimeAgo is its counterpart for the past, short where space is tight. Hover for the full date. LocalTime is a time of day in the reader's own zone, which the browser fills in."
      >
        <div class="grid w-fit grid-cols-[auto_auto_auto_auto] items-baseline gap-x-6 gap-y-2 text-sm">
          <For each={countdowns}>
            {(countdown) => (
              <>
                <span class="text-text-muted">{countdown.label}</span>
                <span class="text-text-muted [&>[data-soon]]:text-text">
                  <Countdown to={countdown.to} suffix=" left" ended="Closing" />
                </span>
                <Countdown to={countdown.to} units={1} prefix="Ends in " ended="Closed" />
                <Countdown to={countdown.to} clock ended="Launching" />
              </>
            )}
          </For>
          <For each={timesAgo}>
            {(ago) => (
              <>
                <span class="text-text-muted">{ago.label}</span>
                <TimeAgo from={ago.from} />
                <TimeAgo from={ago.from} short />
                <LocalTime at={ago.from} />
              </>
            )}
          </For>
        </div>
      </Demo>

      <TableDemo />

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

function TableDemo() {
  const [order, setOrder] = createSignal<ActivitySort>({ by: "when", sort: "ascending" });
  // A second click on the sorted column flips it; another column starts largest or latest first.
  const sortBy = (by: ActivitySort["by"]) =>
    setOrder((current) =>
      current.by === by
        ? { by, sort: current.sort === "ascending" ? "descending" : "ascending" }
        : { by, sort: by === "when" ? "ascending" : "descending" },
    );
  const sortOf = (by: ActivitySort["by"]) => (order().by === by ? order().sort : undefined);
  return (
    <Demo
      title="Table"
      hint="A seed's activity. Numbers align right; a wide table scrolls sideways. Amount and When sort: a header is a button, the sorted one has aria-sort."
    >
      <Table class="max-w-xl">
        <TableHeader>
          <TableRow>
            <TableHead>Backer</TableHead>
            <TableHead numeric sort={sortOf("amount")} onSort={() => sortBy("amount")}>
              Amount
            </TableHead>
            <TableHead numeric sort={sortOf("when")} onSort={() => sortBy("when")}>
              When
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <For each={sortedActivity(order())} keyed={(row) => row.who.address}>
            {(row) => (
              <TableRow>
                <TableCell>
                  <span class="flex items-center gap-2">
                    <Avatar
                      size="sm"
                      name={row().who.name}
                      address={row().who.address}
                      src={row().who.src}
                      decorative
                    />
                    <Address value={row().who.address} copyable={false} />
                  </span>
                </TableCell>
                <TableCell numeric>
                  <Amount value={row().amount} symbol="MON" />
                </TableCell>
                <TableCell numeric class="text-text-muted">
                  {row().when}
                </TableCell>
              </TableRow>
            )}
          </For>
        </TableBody>
      </Table>
    </Demo>
  );
}

function AvatarDemos() {
  const [look, setLook] = createSignal<AvatarLook>("squares");
  return (
    <Demo
      title="Avatar and AvatarStack"
      hint="A picture; without one, squares from the address, one shape from it on a disc of its hue, or a gradient from it with initials when there's a name (not at sm). The last one's picture fails to load."
    >
      <div class="flex flex-col gap-4">
        <SegmentedControl
          aria-label="Avatar look"
          size="sm"
          value={look()}
          onValueChange={(value) => value && setLook(value as AvatarLook)}
        >
          <SegmentedControlItem value="squares">squares</SegmentedControlItem>
          <SegmentedControlItem value="shapes">shapes</SegmentedControlItem>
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
