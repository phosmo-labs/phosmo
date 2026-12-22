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
import { TimeAgo } from "~/components/ui/time-ago";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { BrandX } from "~/lib/brand-icons";
import { cn } from "~/lib/cn";
import type { TokenDetails } from "~/lib/token";

import { ComingSoonButton } from "./coming-soon-button";
import { TokenStats } from "./token-stats";

// Who and what, as the token's card in Discover grown to the page's width: the
// picture in its corner with the glow behind it, the name and the figures
// beside it, and the founders band at the foot in the picture's colour. It
// stays low, so the chart starts high: nothing but the figures has a row of
// its own, and those only below 1024px, under the picture. The network has no chip while Monad is the only one
// (docs/design/app-structure.md).

/** The card's box and its grid, for the loading state too. */
export const headerCard =
  "flex flex-col gap-2.5 overflow-hidden rounded-2xl border border-border bg-surface p-2 md:gap-3 md:p-3";
export const headerGrid =
  "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 md:gap-x-5 lg:grid-rows-[auto_auto]";
export const headerPicture = "size-22 self-start rounded-lg md:size-20 lg:row-span-2 lg:size-32";
export const headerName =
  "flex min-w-0 flex-col justify-between gap-1 self-stretch md:flex-row md:items-center md:gap-6 md:pr-1 lg:items-start lg:self-start";
export const headerLinks = "flex shrink-0 items-center gap-2 lg:pt-1";
export const headerStats = "max-lg:col-span-2 max-lg:px-1 lg:self-end";
export const headerBand =
  "flex min-h-9 items-center justify-between gap-4 rounded-lg px-2.5 md:px-3";

export function TokenHeader(props: { token: TokenDetails }) {
  return (
    <header
      style={pictureStyle(props.token)}
      class={cn(
        headerCard,
        "picture-glow [--glow-at:52px_52px] lg:[--glow-at:76px_76px] lg:[--glow-size:384px]",
      )}
    >
      <div class={headerGrid}>
        <TokenPicture
          token={props.token}
          class={cn(headerPicture, "text-[3.25rem] md:text-5xl lg:text-[4.75rem]")}
        />
        <div class={headerName}>
          <div class="flex min-w-0 flex-wrap items-center gap-x-2 md:items-baseline md:gap-x-3">
            <h1 class="min-w-0 text-2xl font-semibold wrap-anywhere max-md:basis-full md:text-4xl">
              {props.token.name}
            </h1>
            <span class="text-sm font-medium text-text-muted md:text-base">
              ${props.token.ticker}
            </span>
            <Badge variant="success" class="gap-1.5 max-md:-my-0.5 md:self-center">
              <span aria-hidden="true" class="size-1.5 rounded-full bg-current" />
              Trading
            </Badge>
          </div>
          <TokenLinks token={props.token} />
        </div>
        <TokenStats token={props.token} class={headerStats} />
      </div>
      <div class={cn(headerBand, "picture-band text-sm text-band-text")}>
        <div class="flex min-w-0 items-center gap-2">
          <FounderFaces founders={props.token.founders} />
          <FounderName founders={props.token.founders} class="text-sm text-band-text" />
        </div>
        <div class="flex shrink-0 items-center gap-3 md:gap-4">
          <Signals token={props.token} class="gap-2 [&_svg]:size-3.5" />
          <p class="flex items-center gap-1.5">
            <Clock aria-hidden="true" class="size-3.5" />
            <span>
              <span class="max-md:sr-only">Launched </span>
              <TimeAgo from={props.token.launchedAt} />
            </span>
          </p>
          <Address value={props.token.address} kind="token address" class="-mr-1.5 max-md:hidden" />
        </div>
      </div>
    </header>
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
