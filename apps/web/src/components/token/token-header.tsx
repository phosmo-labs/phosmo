import Clock from "@lucide/solid/icons/clock";
import Globe from "@lucide/solid/icons/globe";
import Share2 from "@lucide/solid/icons/share-2";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { FounderFaces, FounderName } from "~/components/discover/founder-faces";
import { Signals } from "~/components/discover/token-card";
import { TokenPicture } from "~/components/discover/token-picture";
import { Address, copyToClipboard } from "~/components/ui/address";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { ScoreDot, scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { TimeAgo } from "~/components/ui/time-ago";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { BrandX } from "~/lib/brand-icons";
import { cn } from "~/lib/cn";
import type { TokenDetails } from "~/lib/token";

import { ComingSoonButton } from "./coming-soon-button";
import { scoreLink } from "./score-section";
import { TokenStats } from "./token-stats";

// Who and what, open on the page rather than in a card: every section under
// it is one, and the title boxed like them read as one more. Beside the
// picture stand the name, then who made it and when, then how it was
// launched: the score and the signals, which lead to the score's details and
// are the header's only colour besides the picture. The figures take the
// right from 1280px, so the header is one band, and a row of their own below
// that. A phone has no line for the launch: the score sits where it does on
// the token's card, and the signals are icons beside the founders. The
// network has no chip while Monad is the only one (app-structure.md).

/**
 * The header's boxes, for the loading state too. Places are lines, not spans:
 * a `md:*-span` would undo the start set for every width.
 */
export const headerGrid =
  "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1 md:grid-cols-[auto_auto_minmax(0,1fr)_auto] md:gap-x-5 md:gap-y-2";
export const headerPicture =
  "col-start-1 row-start-1 row-end-4 size-23 self-start rounded-lg md:size-27 md:rounded-xl xl:size-29";
export const headerName =
  "col-start-2 row-start-1 flex min-w-0 items-center gap-3 md:col-end-4 md:flex-wrap md:gap-y-1";
export const headerLinks =
  "col-start-2 row-start-3 flex shrink-0 items-center gap-2 md:col-start-4 md:row-start-1 md:-mr-3 md:justify-self-end";
export const headerTicker =
  "col-start-2 row-start-2 flex min-w-0 items-center gap-2 md:h-6 md:gap-3";
export const headerFacts =
  "col-start-1 col-end-3 row-start-4 mt-2 flex h-6 min-w-0 items-center gap-3 text-sm text-text-muted md:col-start-3 md:col-end-5 md:row-start-2 md:mt-0 md:gap-5 xl:col-end-4";
export const headerLaunch =
  "col-start-2 col-end-5 row-start-3 flex h-7 min-w-0 items-center gap-4 max-md:hidden xl:col-end-4";
export const headerStats =
  "col-start-1 col-end-3 row-start-5 mt-3 md:col-end-5 md:row-start-4 xl:col-start-4 xl:row-start-2 xl:row-end-4 xl:mt-0";

export function TokenHeader(props: { token: TokenDetails }) {
  return (
    <header class={headerGrid}>
      <TokenPicture
        token={props.token}
        class={cn(headerPicture, "text-[3.5rem] md:text-[4.25rem]")}
      />
      <div class={headerName}>
        <h1 class="min-w-0 text-2xl font-semibold wrap-anywhere md:text-4xl">{props.token.name}</h1>
        <TradingBadge class="max-md:hidden" />
        <ScoreButton value={props.token.score} class="ml-auto self-start md:hidden" />
      </div>
      <TokenLinks token={props.token} />
      <div class={headerTicker}>
        <span class="truncate text-sm font-medium text-text-muted md:text-base">
          ${props.token.ticker}
        </span>
        <TradingBadge class="h-5 px-2 md:hidden" />
        <Address
          value={props.token.address}
          kind="token address"
          class="-my-1 shrink-0 max-md:hidden"
        />
      </div>
      <div class={headerFacts}>
        <p class="flex min-w-0 items-center gap-2">
          <FounderFaces founders={props.token.founders} class="[--band:var(--color-bg)]" />
          <FounderName founders={props.token.founders} class="text-sm text-text" />
        </p>
        <Signals
          token={props.token}
          {...scoreLink}
          class="-my-1 ml-auto h-8 gap-2.5 md:hidden [&_svg]:size-4"
        />
        <p class="flex shrink-0 items-center gap-1.5">
          <Clock aria-hidden="true" class="size-3.5" />
          <span class="sr-only">Launched </span>
          <TimeAgo from={props.token.launchedAt} />
        </p>
      </div>
      <div class={headerLaunch}>
        <ScoreButton value={props.token.score} word />
        <Signals
          token={props.token}
          words
          {...scoreLink}
          class="h-7 gap-4 text-sm text-text-muted transition-colors duration-fast hover:text-text [&_svg]:size-4"
        />
      </div>
      <TokenStats token={props.token} class={headerStats} />
    </header>
  );
}

/** Beside the name, but on a phone beside the ticker, which leaves the name its line. */
function TradingBadge(props: { class?: string }) {
  return (
    <Badge variant="success" class={cn("gap-1.5", props.class)}>
      <span aria-hidden="true" class="size-1.5 rounded-full bg-current" />
      Trading
    </Badge>
  );
}

/** The score in short: a press scrolls to what makes it up. */
function ScoreButton(props: { value: number; word?: boolean; class?: string }) {
  return (
    <Button
      {...scoreLink}
      variant="outline"
      size="sm"
      class={cn("h-7 gap-1.5 rounded-md px-2.5", props.class)}
    >
      <ScoreDot value={props.value} class="gap-1.5 font-semibold" />
      <Show when={props.word}>
        <span aria-hidden="true" class="font-normal text-text-muted">
          {scoreWords[scoreLevel(props.value)]}
        </span>
      </Show>
    </Button>
  );
}

function TokenLinks(props: { token: TokenDetails }) {
  // A phone has its own share sheet; elsewhere the link goes to the clipboard.
  const share = () => {
    const url = location.origin + location.pathname;
    if ("share" in navigator && matchMedia("(pointer: coarse)").matches) {
      // Rejects when the sheet is closed without sharing, which is fine.
      navigator.share({ title: props.token.name, url }).catch(() => {});
    } else {
      copyToClipboard(url, "link");
    }
  };
  return (
    <div class={headerLinks}>
      <Show when={props.token.links.x}>
        {(href) => (
          <ExternalLink href={href()} label={`${props.token.name} on X`}>
            <BrandX />
          </ExternalLink>
        )}
      </Show>
      <Show when={props.token.links.website}>
        {(href) => (
          <ExternalLink href={href()} label={`${props.token.name}'s website`}>
            <Globe aria-hidden="true" />
          </ExternalLink>
        )}
      </Show>
      <Button variant="outline" size="sm" onClick={share} class="max-md:w-8 max-md:px-0">
        <Share2 aria-hidden="true" class="size-4" />
        <span class="max-md:sr-only">Share</span>
      </Button>
      <ComingSoonButton
        tip="Reporting is coming soon"
        variant="ghost"
        size="sm"
        class="text-text-muted max-md:ml-auto max-md:px-1"
      >
        Report
      </ComingSoonButton>
    </div>
  );
}

/** A link the founders gave, as an icon: it opens in a new tab and passes on no referrer. */
function ExternalLink(props: { href: string; label: string; children: JSX.Element }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={(part) => (
          <IconButton
            {...part}
            href={props.href}
            variant="outline"
            size="sm"
            label={`${props.label} (opens in a new tab)`}
            {...{ target: "_blank", rel: "noreferrer nofollow" }}
          >
            {props.children}
          </IconButton>
        )}
      />
      <TooltipContent>{props.label}</TooltipContent>
    </Tooltip>
  );
}
