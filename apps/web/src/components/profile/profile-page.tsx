import ArrowUpRight from "@lucide/solid/icons/arrow-up-right";
import ChevronDown from "@lucide/solid/icons/chevron-down";
import ExternalLink from "@lucide/solid/icons/external-link";
import Rocket from "@lucide/solid/icons/rocket";
import { Meta, Title } from "@solidjs/meta";
import type { JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";

import { useAuctions } from "~/components/app/auctions";
import { PortfolioSection } from "~/components/portfolio/section";
import { Address, shortenAddress } from "~/components/ui/address";
import { Avatar } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "~/components/ui/menu";
import { Skeleton } from "~/components/ui/skeleton";
import { TimeAgo } from "~/components/ui/time-ago";
import { InfoTip } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import {
  countStates,
  firstLaunch,
  type FoundedToken,
  type Profile,
  walletViewers,
} from "~/lib/profile";
import { paths } from "~/router";

import { FoundedCardsSkeleton, FoundedList } from "./founded-list";

// A wallet's public page: whose it is, then what it launched and how that
// went, in facts anyone can check on the chain. There is no score for a person,
// and nothing here says whether to trust one. What the wallet holds is left to
// sites that show it for every network (`walletViewers`). The line under the
// name has room for a linked account later.

export function ProfilePage(props: { profile: Profile }) {
  const name = () => props.profile.name ?? shortenAddress(props.profile.address);
  const auctions = useAuctions();
  // Only an auction leaves a token running or missed.
  const founded = createMemo(() =>
    auctions()
      ? props.profile.founded
      : props.profile.founded.filter(({ state }) => state === "launched"),
  );
  return (
    <>
      <Title>{`${name()} - Phosmo`}</Title>
      <Meta
        name="description"
        content={`The tokens ${name()} launched on Phosmo: how they launched, their market cap and score, and how the founder's share is locked.`}
      />
      <ProfileHeader profile={props.profile} />
      <Show when={founded().length > 0} fallback={<NoLaunches />}>
        <Totals founded={founded()} />
        <div class="mt-4">
          <PortfolioSection title="Tokens founded" note="alone or with others">
            <FoundedList founded={founded()} />
          </PortfolioSection>
        </div>
      </Show>
    </>
  );
}

// On a phone the whole address takes a line of its own, where it fits.
const headerBox =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2.5 sm:gap-x-5 sm:gap-y-1";
const face = "size-14 sm:row-span-2 sm:size-20";
const headerAddress = "max-sm:col-span-3 sm:self-start";

function ProfileHeader(props: { profile: Profile }) {
  return (
    <header class={headerBox}>
      <Avatar
        src={props.profile.picture}
        name={props.profile.name}
        address={props.profile.address}
        look="shapes"
        decorative
        class={face}
      />
      <h1 class="truncate text-2xl leading-tight font-semibold sm:self-end sm:text-3xl">
        <Show
          when={props.profile.name}
          fallback={<span class="font-mono">{shortenAddress(props.profile.address)}</span>}
        >
          {(name) => <>{name()}</>}
        </Show>
      </h1>
      <Viewers address={props.profile.address} />
      <Address
        value={props.profile.address}
        full
        whole
        class={cn(headerAddress, "justify-self-start text-text-muted max-sm:text-xs")}
      />
    </header>
  );
}

/** What the wallet holds and does elsewhere is a click away, on sites that show it for every network. */
function Viewers(props: { address: string }) {
  return (
    <Menu>
      <MenuTrigger
        variant="outline"
        size="sm"
        // On a phone the icon alone, as in the app's header: a long name needs the room.
        class="max-[30rem]:w-8 max-[30rem]:px-0 sm:self-end"
      >
        <span class="max-[30rem]:sr-only">View on</span>
        <ExternalLink aria-hidden="true" class="size-3.5 min-[30rem]:hidden" />
        <ChevronDown aria-hidden="true" class="size-3.5 max-[30rem]:hidden" />
      </MenuTrigger>
      <MenuContent align="end" class="min-w-60">
        <For each={walletViewers(props.address)}>
          {(viewer) => (
            <MenuItem
              value={viewer.name}
              class="h-auto py-2 in-sheet:h-auto"
              render={(part) => <a {...part} href={viewer.href} target="_blank" rel="noreferrer" />}
            >
              <span class="flex flex-1 flex-col">
                <span class="font-medium">{viewer.name}</span>{" "}
                <span class="text-xs text-text-muted">{viewer.shows}</span>
              </span>
              <span class="sr-only"> (opens in a new tab)</span>
              <ArrowUpRight aria-hidden="true" class="size-3.5 self-start text-text-muted" />
            </MenuItem>
          )}
        </For>
      </MenuContent>
    </Menu>
  );
}

function Totals(props: { founded: FoundedToken[] }) {
  const auctions = useAuctions();
  const counts = () => countStates(props.founded);
  return (
    <dl class="grid grid-cols-2 border-border max-sm:gap-y-3 sm:grid-cols-[repeat(4,max-content)]">
      <Total label="Launched" class="sm:pr-8">
        {formatCount(counts().launched)}
      </Total>
      <Show when={auctions()}>
        <Total label="In auction" class="border-l pl-4 sm:px-8">
          {formatCount(counts().auction)}
        </Total>
        <Total
          label={
            <span class="flex items-center gap-1">
              Didn't launch
              <InfoTip label="About tokens that didn't launch" class="-my-0.5 [&_svg]:size-3.5">
                The auction missed its minimum raise. Every bid can be claimed back.
              </InfoTip>
            </span>
          }
          class="sm:border-l sm:px-8"
        >
          {formatCount(counts().missed)}
        </Total>
      </Show>
      <Total label="First launch" class="border-l pl-4 sm:pl-8">
        <Show when={firstLaunch(props.founded)} fallback="None yet">
          {(at) => <TimeAgo from={at()} />}
        </Show>
      </Total>
    </dl>
  );
}

function Total(props: { label: JSX.Element; children: JSX.Element; class?: string }) {
  return (
    <div class={cn("flex min-w-0 flex-col gap-0.5 border-border tabular-nums", props.class)}>
      <dt class="text-sm text-text-muted">{props.label}</dt>
      <dd class="text-lg font-semibold sm:text-2xl sm:leading-7">{props.children}</dd>
    </div>
  );
}

function NoLaunches() {
  return (
    <EmptyState
      icon={<Rocket />}
      title="No launches yet"
      description="This wallet hasn't launched a token on Phosmo."
      class="mt-4 py-16"
    />
  );
}

/** The page for a link that holds no address. */
export function ProfileNotFound() {
  return (
    <div class="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-6 py-24 text-center md:py-36">
      <Title>Not a wallet address - Phosmo</Title>
      <div class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">Not a wallet address</h1>
        <p class="text-lg text-balance text-text-muted">
          This link doesn't lead to a wallet. An address starts with 0x and has 42 characters.
        </p>
      </div>
      <Button href={paths()}>Go to Discover</Button>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <>
      <p role="status" class="sr-only">
        Loading this wallet
      </p>
      <div aria-hidden="true" class={headerBox}>
        <Skeleton class={cn(face, "rounded-full")} />
        <Skeleton class="h-6 w-40 rounded-full sm:mb-1 sm:self-end" />
        <Skeleton class="h-8 w-8 rounded-lg min-[30rem]:w-23.5 sm:self-end" />
        <Skeleton class={cn(headerAddress, "my-1 h-2.5 w-72 rounded-full")} />
      </div>
      <div aria-hidden="true" class="flex h-12 items-center gap-10">
        <Skeleton class="h-6 w-20 rounded-full" />
        <Skeleton class="h-6 w-20 rounded-full" />
      </div>
      <div class="mt-4">
        <PortfolioSection title="Tokens founded" note="alone or with others">
          <FoundedCardsSkeleton count={2} />
        </PortfolioSection>
      </div>
    </>
  );
}
