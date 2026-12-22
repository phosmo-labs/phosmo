import Clock from "@lucide/solid/icons/clock";
import Globe from "@lucide/solid/icons/globe";
import Share2 from "@lucide/solid/icons/share-2";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { FounderFaces, FounderName } from "~/components/discover/founder-faces";
import { Signals } from "~/components/discover/token-card";
import { pictureStyle, TokenPicture } from "~/components/discover/token-picture";
import { Address, copyToClipboard } from "~/components/ui/address";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { ScoreDot } from "~/components/ui/score-bar";
import { TimeAgo } from "~/components/ui/time-ago";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { BrandX } from "~/lib/brand-icons";
import { cn } from "~/lib/cn";
import type { TokenDetails } from "~/lib/token";

import { ComingSoonButton } from "./coming-soon-button";
import { TokenStats } from "./token-stats";

// Who and what, open on the page rather than in a card: every section under
// it is one, and the title boxed like them read as one more. What stays of the
// token's card in Discover is its founders band, as a tag in the picture's
// colour. From the tablet up the facts share a line with the ticker; on a
// phone they take one under the picture, where the links sit. The network has
// no chip while Monad is the only one (docs/design/app-structure.md).

/**
 * The header's boxes, for the loading state too. Places are lines, not spans:
 * a `md:*-span` would undo the start set for every width.
 */
export const headerBox = "flex flex-col gap-4 md:gap-5";
export const headerGrid =
  "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1 md:grid-cols-[auto_auto_minmax(0,1fr)_auto] md:gap-x-5 md:gap-y-1.5";
export const headerPicture =
  "col-start-1 row-start-1 row-end-4 size-23 self-start rounded-xl md:row-end-3 md:size-24 md:rounded-2xl";
export const headerName =
  "col-start-2 row-start-1 flex min-w-0 items-center gap-3 md:col-end-4 md:flex-wrap md:gap-y-1 md:self-end";
export const headerLinks =
  "col-start-2 row-start-3 flex shrink-0 items-center gap-2 md:col-start-4 md:row-start-1 md:self-end md:pb-1";
export const headerTicker =
  "col-start-2 row-start-2 flex min-w-0 items-center gap-2 md:h-7 md:self-start";
export const headerFacts =
  "col-start-1 col-end-3 row-start-4 mt-2 flex min-w-0 items-center justify-between gap-3 text-sm text-text-muted md:col-start-3 md:col-end-5 md:row-start-2 md:mt-0 md:-ml-1 md:justify-start md:gap-4 md:self-start";

export function TokenHeader(props: { token: TokenDetails }) {
  return (
    <header class={headerBox}>
      <div class={headerGrid}>
        <TokenPicture
          token={props.token}
          class={cn(headerPicture, "text-[3.5rem] md:text-[3.625rem]")}
        />
        <div class={headerName}>
          <h1 class="min-w-0 text-2xl font-semibold wrap-anywhere md:text-4xl">
            {props.token.name}
          </h1>
          <TradingBadge class="max-md:hidden" />
          {/* From 1024px it leads the figures. */}
          <ScoreDot
            value={props.token.score}
            class="shrink-0 gap-1.5 font-semibold max-md:ml-auto max-md:self-start max-md:pt-1.5 lg:hidden"
          />
        </div>
        <TokenLinks token={props.token} />
        <p class={headerTicker}>
          <span class="truncate text-sm font-medium text-text-muted md:text-base">
            ${props.token.ticker}
          </span>
          <TradingBadge class="h-5 px-2 md:hidden" />
        </p>
        <div class={headerFacts}>
          <div
            style={pictureStyle(props.token)}
            class="flex h-7 min-w-0 items-center gap-3 rounded-full picture-band pr-3 pl-1.5 text-band-text"
          >
            <span class="flex min-w-0 items-center gap-2">
              <FounderFaces founders={props.token.founders} />
              <FounderName founders={props.token.founders} class="text-sm text-band-text" />
            </span>
            <Signals token={props.token} class="gap-2 [&_svg]:size-3.5" />
          </div>
          <p class="flex shrink-0 items-center gap-1.5">
            <Clock aria-hidden="true" class="size-3.5" />
            <span>
              <span class="max-md:sr-only">Launched </span>
              <TimeAgo from={props.token.launchedAt} />
            </span>
          </p>
          <Address
            value={props.token.address}
            kind="token address"
            class="-my-1 shrink-0 max-md:hidden"
          />
        </div>
      </div>
      <TokenStats token={props.token} />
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
