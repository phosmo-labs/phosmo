import ArrowUpRight from "@lucide/solid/icons/arrow-up-right";
import Ellipsis from "@lucide/solid/icons/ellipsis";
import Globe from "@lucide/solid/icons/globe";
import Share2 from "@lucide/solid/icons/share-2";
import Timer from "@lucide/solid/icons/timer";
import X from "@lucide/solid/icons/x";
import Zap from "@lucide/solid/icons/zap";
import type { JSX } from "@solidjs/web";
import { createMemo, For, Match, Show, Switch } from "solid-js";

import { TextLink } from "~/components/app/info-page";
import { launchTypes, signCard, SignCardBody } from "~/components/app/sign-card";
import { FounderFaces } from "~/components/discover/founder-faces";
import { TokenPicture } from "~/components/discover/token-picture";
import { Address, copyToClipboard, shortenAddress } from "~/components/ui/address";
import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { Lightbox } from "~/components/ui/lightbox";
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuTrigger } from "~/components/ui/menu";
import {
  Popover,
  PopoverContent,
  PopoverSheetClose,
  PopoverTitle,
  PopoverTrigger,
} from "~/components/ui/popover";
import { ScoreDot, scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { Separator } from "~/components/ui/separator";
import { TimeAgo } from "~/components/ui/time-ago";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { BrandTelegram, BrandX } from "~/lib/brand-icons";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import {
  asAuction,
  asLaunched,
  asMissed,
  auctionMinutes,
  foundersForCard,
  type PageToken,
  type ScoredToken,
} from "~/lib/token";
import { paths } from "~/router";

import { PartyName, WalletLink } from "./party-name";
import { ReportButton } from "./report-button";
import { scoreLink } from "./score-section";
import { SignalBadges } from "./signal-badges";
import { AuctionStats, RefundStats, TokenStats } from "./token-stats";

// Who and what, open on the page rather than in a card: every section under
// it is one, and the title boxed like them read as one more. Beside the
// picture stand three lines of at most three things: the name and the badges
// it earned at launch; which token it is and whose; then the score, and how
// and when it was launched. Those facts are one shade, with a line between
// two, so nothing in them competes; colour is left to the picture, the score,
// the badges and how it was launched. Ticker and address both say which token it is, so
// no line parts them, and the ticker and the founder are a step heavier: they
// are names. The figures take the right from 1280px, so the header is one band,
// and a row of their own below that. A phone has the links at the name's right,
// in a menu if there are several, so that the name keeps its size and its line. It
// says how it was launched in short, with the age at the end of that line, and
// puts who made it, and the badges, on a line of their own under the picture.
// The network has no chip while Monad is the only one, and trading no state: the
// figures and the trade box show it (app-structure.md). An auction is one, and
// says so in place of how it was launched. One that missed its minimum says
// that it didn't launch there, and has neither badges nor a score: both are
// about a launch.

/**
 * The header's boxes, for the loading state too. Places are lines, not spans:
 * a `md:*-span` would undo the start set for every width. On a phone the links
 * reach into the gap after the name, as far as their bare icons stand off their
 * buttons' edges, which leaves a long name that much more room.
 */
export const headerGrid =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 max-md:mb-1 md:mb-2 md:gap-x-5 md:gap-y-2";
export const headerPicture =
  "col-start-1 row-start-1 row-end-4 size-23 self-start rounded-lg md:size-28 md:rounded-xl xl:size-30";
export const headerName = "col-start-2 row-start-1 min-w-0";
export const headerLinks =
  "col-start-3 row-start-1 -mr-2 flex shrink-0 items-center gap-1 self-start max-md:-ml-2 min-[29rem]:gap-2 md:mt-1 md:-mr-3 md:justify-self-end";
const line = "flex min-w-0 items-center gap-3 text-sm text-text-muted max-[22.5rem]:text-xs";
export const headerTicker = cn(
  line,
  "col-start-2 col-end-4 row-start-2 md:h-6 md:text-base xl:col-end-3",
);
export const headerLaunch = cn(
  line,
  "col-start-2 col-end-4 row-start-3 h-7 md:h-5 md:self-end xl:col-end-3",
);
export const headerFacts = cn(line, "col-start-1 col-end-4 row-start-4 mt-2 h-7 md:hidden");
export const headerStats =
  "col-start-1 col-end-4 row-start-5 mt-4 md:row-start-4 md:mt-5 xl:col-start-3 xl:row-start-2 xl:row-end-4 xl:mt-0";

export function TokenHeader(props: { token: PageToken }) {
  return (
    <header class={headerGrid}>
      <Show
        when={props.token.picture}
        fallback={
          <TokenPicture
            token={props.token}
            class={cn(headerPicture, "text-[3.5rem] md:text-[4.25rem]")}
          />
        }
      >
        {(src) => (
          <Lightbox src={src()} label={`${props.token.name}'s picture`} class={headerPicture}>
            <TokenPicture token={props.token} class="size-full rounded-[inherit]" />
          </Lightbox>
        )}
      </Show>
      <div class={headerName}>
        <h1
          class={cn(
            "inline text-2xl font-semibold wrap-anywhere max-[22.5rem]:text-lg md:text-4xl",
            // Beside the links a phone has room for about twelve letters a line.
            props.token.name.length > 16 && "max-md:text-lg max-md:leading-snug",
          )}
        >
          {props.token.name}
        </h1>
        {/* In the text's flow, so they follow the last word of a name that wraps. */}
        <Show when={asScored(props.token)}>
          {(token) => (
            <SignalBadges
              token={token()}
              class="mt-1.5 ml-3.5 inline-flex align-top max-md:hidden"
            />
          )}
        </Show>
      </div>
      <TokenLinks token={props.token} />
      <div class={headerTicker}>
        <span class="truncate font-medium">${props.token.ticker}</span>
        <Address
          value={props.token.address}
          kind="token address"
          whole
          size="inherit"
          class="shrink-0 font-medium"
        />
        <Rule class="max-md:hidden" />
        <Founders token={props.token} class="max-md:hidden" />
      </div>
      {/* The narrowest phones have no room for the line beside "Auction". */}
      <div class={cn(headerLaunch, asAuction(props.token) && "max-[23rem]:gap-2")}>
        <Show when={asScored(props.token)} fallback={<NotLaunched />}>
          {(token) => (
            <>
              <ScoreLink value={token().score} soFar={Boolean(asAuction(props.token))} />
              <Rule class={asAuction(props.token) && "max-[23rem]:hidden"} />
              <LaunchKind token={token()} />
            </>
          )}
        </Show>
        <Rule class="max-md:hidden" />
        <Age token={props.token} class="max-md:ml-auto" />
      </div>
      <div class={headerFacts}>
        <Founders token={props.token} />
        <Show when={asScored(props.token)}>
          {(token) => <SignalBadges token={token()} class="ml-auto" />}
        </Show>
      </div>
      <Switch>
        <Match when={asLaunched(props.token)}>
          {(token) => <TokenStats token={token()} class={headerStats} />}
        </Match>
        <Match when={asAuction(props.token)}>
          {(token) => <AuctionStats token={token()} class={headerStats} />}
        </Match>
        <Match when={asMissed(props.token)}>
          {(token) => <RefundStats token={token()} class={headerStats} />}
        </Match>
      </Switch>
    </header>
  );
}

/** The token unless it missed its minimum raise, or nothing. */
const asScored = (token: PageToken): ScoredToken | undefined =>
  token.state === "missed" ? undefined : token;

/** In place of how it was launched. */
function NotLaunched() {
  return (
    <p class="flex shrink-0 items-center gap-1.5 text-danger-text">
      <X aria-hidden="true" class="size-4" />
      Didn't launch
    </p>
  );
}

/** Between two facts on a line. */
function Rule(props: { class?: string }) {
  return (
    <Separator
      orientation="vertical"
      decorative
      class={cn("h-3.5 bg-border-button data-[orientation=vertical]:self-center", props.class)}
    />
  );
}

/** Each face leads to its founder's page, and the name to the lead's; the Founders section has them all by name. */
function Founders(props: { token: PageToken; class?: string }) {
  const founders = () => foundersForCard(props.token.founders);
  return (
    <p class={cn("flex min-w-0 items-center gap-2", props.class)}>
      <span class="relative flex shrink-0">
        <FounderFaces founders={props.token.founders} class="[--band:var(--color-bg)]" />
        {/* Over the faces, which let the pointer through: each link is as wide as what shows of its face. */}
        <span class="absolute -inset-y-1.5 left-0 flex">
          <For each={founders().slice(0, 3)} keyed={(founder) => founder.address}>
            {(founder) => (
              <WalletLink
                address={founder().address}
                decorative
                title={founder().name ?? shortenAddress(founder().address)}
                class="w-3.25 first:w-4.5"
              />
            )}
          </For>
        </span>
      </span>
      <Show when={founders()[0]}>
        {(lead) => (
          <>
            <span class="sr-only">Founders: </span>
            <PartyName party={lead()} linked class="font-medium" />
          </>
        )}
      </Show>
      <Show when={founders().length > 1}>
        <span class="-ml-1 shrink-0 font-medium tabular-nums">
          <span aria-hidden="true">+{formatCount(founders().length - 1)}</span>
          <span class="sr-only"> and {formatCount(founders().length - 1)} more</span>
        </span>
      </Show>
    </p>
  );
}

/** Since the launch; in an auction since it started, or since it ended for nothing, which a word says where there is room. */
function Age(props: { token: PageToken; class?: string }) {
  return (
    <p class={cn("shrink-0", props.class)}>
      <Switch>
        <Match when={asLaunched(props.token)}>
          {(token) => (
            <>
              <span class="sr-only">Launched </span>
              <TimeAgo from={token().launchedAt} />
            </>
          )}
        </Match>
        <Match when={asAuction(props.token)}>
          {(token) => (
            <>
              <span class="max-md:sr-only">Started </span>
              <TimeAgo from={token().startsAt} />
            </>
          )}
        </Match>
        <Match when={asMissed(props.token)}>
          {(token) => (
            <>
              <span class="max-md:sr-only">Ended </span>
              <TimeAgo from={token().launchesAt} />
            </>
          )}
        </Match>
      </Switch>
    </p>
  );
}

/** How long its auction runs, or ran; an instant launch had none. */
function bidMinutes(token: ScoredToken): number | undefined {
  return token.state === "auction" ? auctionMinutes(token) : token.auction?.minutes;
}

/**
 * At once or after an auction, and how long that was; while it runs, just
 * that it does. Each has the colour of its icon on Discover's cards, lime or
 * violet, so at an auction's launch only the word changes. What it means is on
 * a card: it opens under a resting pointer, or on a press for a finger and the
 * keyboard, and is a sheet on a phone. Below 464px a launched token's line has
 * no room for the second word beside the score's and an age like "364d ago".
 */
function LaunchKind(props: { token: ScoredToken }) {
  const minutes = () => bidMinutes(props.token);
  const facts = () => launchTypes[minutes() === undefined ? "instant" : "auction"];
  return (
    <Popover openOnHover delay={300} closeDelay={150} presentation="auto">
      <PopoverTrigger
        render={(part) => (
          <button
            {...part}
            type="button"
            class={cn(
              "relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xs whitespace-nowrap pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1.5 pointer-coarse:after:-inset-y-2",
              facts().color,
            )}
          >
            <Show
              when={minutes()}
              fallback={
                <>
                  <Zap aria-hidden="true" class={cn("size-4 -translate-y-px", facts().fill)} />
                  <span>
                    Instant <span class="max-[29rem]:sr-only">launch</span>
                  </span>
                </>
              }
            >
              {(length) => (
                <>
                  {/* Lifted: its button on top pushes the dial under the middle of the text. */}
                  <Timer aria-hidden="true" class={cn("size-4 -translate-y-0.5", facts().fill)} />
                  <Show when={asLaunched(props.token)} fallback="Auction">
                    <span>
                      {shortMinutes(length())} <span class="max-[29rem]:sr-only">auction</span>
                    </span>
                  </Show>
                </>
              )}
            </Show>
          </button>
        )}
      />
      <PopoverContent align="start" class={cn("w-80 gap-4", signCard(facts()))}>
        <SignCardBody
          facts={facts()}
          title={<PopoverTitle class="text-base text-text">{facts().name}</PopoverTitle>}
          line={auctionLine(minutes())}
          corner={<PopoverSheetClose class="-my-0.5" />}
        />
        <TextLink href={paths["how-it-works"]()} newTab class="self-start text-sm">
          How it works
        </TextLink>
      </PopoverContent>
    </Popover>
  );
}

/** What its own auction was, since the launch type only knows the usual length. */
const auctionLine = (minutes?: number) =>
  minutes === undefined ? undefined : `${longMinutes(minutes)} of bids, then trading.`;

/** An auction's length, which is four hours at most: "30m", "1h", "1h 30m". */
export function shortMinutes(minutes: number) {
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [hours && `${hours}h`, rest && `${rest}m`].filter(Boolean).join(" ");
}

/** The same in words, for the auction's section too: "30 minutes", "1 hour", "1 hour 30 minutes". */
export function longMinutes(minutes: number) {
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [hours && `${hours} hour${hours === 1 ? "" : "s"}`, rest && `${rest} minutes`]
    .filter(Boolean)
    .join(" ");
}

/**
 * The score in short: a press scrolls to what makes it up. Plain text like the
 * facts beside it, since a box around it outweighed the name.
 */
function ScoreLink(props: { value: number; soFar?: boolean }) {
  return (
    <a
      {...scoreLink}
      class="flex shrink-0 items-center gap-1.5 rounded-xs transition-colors duration-fast hover:text-text"
    >
      <ScoreDot value={props.value} class="gap-1.5 font-semibold text-text" />
      {/* Phones need its room for the launch and the age, and "Auction" takes more; the dot says it too. */}
      <span
        aria-hidden="true"
        class={props.soFar ? "max-[26.5rem]:hidden" : "max-[24.375rem]:hidden"}
      >
        {scoreWords[scoreLevel(props.value)]}
      </span>
      <Show when={props.soFar}>
        <span class="-ml-0.5 max-md:sr-only">so far</span>
      </Show>
    </a>
  );
}

/**
 * On a phone the links are ghosts: boxes beside the name crowd it. A
 * variant can't change with the width, so this turns an outline into one: bare
 * at rest, and raised like a secondary under the pointer or a finger.
 */
const phoneIcon =
  "max-md:border-0 max-md:bg-transparent max-md:text-text-muted max-md:[--edge-top:transparent] max-md:not-unavailable:hover:text-text max-md:not-unavailable:hover:edge-neutral max-md:not-unavailable:active:edge-neutral";

/** The links a token can have, in the order they stand in. */
const linkKinds = [
  { kind: "x", word: "X", label: (name) => `${name} on X`, icon: () => <BrandX /> },
  {
    kind: "telegram",
    word: "Telegram",
    label: (name) => `${name} on Telegram`,
    icon: () => <BrandTelegram />,
  },
  {
    kind: "website",
    word: "Website",
    label: (name) => `${name}'s website`,
    icon: () => <Globe aria-hidden="true" />,
  },
] satisfies {
  kind: keyof PageToken["links"];
  word: string;
  label: (name: string) => string;
  icon: () => JSX.Element;
}[];

const newTab = { target: "_blank", rel: "noreferrer nofollow" };

/**
 * The founders' links and Share. Below 464px there are two buttons at most:
 * three links took so much of the line that a name of eight letters broke in
 * the middle, so two or more go into a menu there.
 */
function TokenLinks(props: { token: PageToken }) {
  const links = createMemo(() =>
    linkKinds.flatMap((link) => {
      const href = props.token.links[link.kind];
      return href ? [{ ...link, href }] : [];
    }),
  );
  const several = () => links().length > 1;
  // A phone has its own share sheet; elsewhere the link goes to the clipboard.
  const share = () => {
    const url = location.origin + location.pathname;
    if ("share" in navigator && matchMedia("(pointer: coarse)").matches) {
      // Rejects when the sheet is closed without sharing, which is fine.
      navigator.share({ title: props.token.name, url }).catch(() => {});
    } else {
      // The button says Share, so that it copied needs words.
      copyToClipboard(url, "link");
    }
  };
  return (
    <div class={headerLinks}>
      <Show when={several()}>
        <Menu>
          <MenuTrigger
            render={(part) => (
              <IconButton
                {...part}
                variant="outline"
                size="sm"
                press="still"
                class={cn(phoneIcon, "min-[29rem]:hidden")}
                label={`${props.token.name}'s links`}
              >
                <Ellipsis aria-hidden="true" />
              </IconButton>
            )}
          />
          <MenuContent align="end" class="min-w-40">
            <For each={links()}>
              {(link) => (
                <MenuItem
                  value={link.kind}
                  render={(part) => <a {...part} href={link.href} {...newTab} />}
                >
                  <MenuItemIcon class="[&_svg]:size-4">{link.icon()}</MenuItemIcon>
                  <span class="flex-1">{link.word}</span>
                  <span class="sr-only"> (opens in a new tab)</span>
                  <ArrowUpRight aria-hidden="true" class="size-3.5 text-text-muted" />
                </MenuItem>
              )}
            </For>
          </MenuContent>
        </Menu>
      </Show>
      <For each={links()}>
        {(link) => (
          <ExternalLink
            href={link.href}
            label={link.label(props.token.name)}
            class={several() && "max-[29rem]:hidden"}
          >
            {link.icon()}
          </ExternalLink>
        )}
      </For>
      <Button
        variant="outline"
        size="sm"
        onClick={share}
        class={cn(phoneIcon, "max-md:w-8 max-md:px-0")}
      >
        <Share2 aria-hidden="true" class="size-4" />
        <span class="max-md:sr-only">Share</span>
      </Button>
      <ReportButton class="max-md:hidden">Report</ReportButton>
    </div>
  );
}

/** A link the founders gave, as an icon: it opens in a new tab and passes on no referrer. */
function ExternalLink(props: {
  href: string;
  label: string;
  class?: string | false;
  children: JSX.Element;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={(part) => (
          <IconButton
            {...part}
            href={props.href}
            variant="outline"
            size="sm"
            class={cn(phoneIcon, props.class)}
            label={`${props.label} (opens in a new tab)`}
            {...newTab}
          >
            {props.children}
          </IconButton>
        )}
      />
      <TooltipContent>{props.label}</TooltipContent>
    </Tooltip>
  );
}
