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
// beside it, and the founders band at the foot in the picture's colour. Below
// 1024px the figures take the full width under the picture; on a phone the
// links do too. The network has no chip while Monad is the only one
// (docs/design/app-structure.md).

/** The card's box and its grid, for the loading state too. */
export const headerCard =
  "flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-surface p-2 md:gap-4 md:p-3";
export const headerGrid =
  "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 md:gap-x-5 md:gap-y-4 lg:grid-rows-[auto_auto] lg:gap-x-6";
export const headerPicture = "size-20 rounded-lg md:size-24 lg:row-span-2 lg:size-40";
export const headerName =
  "flex min-w-0 max-md:contents md:items-start md:justify-between md:gap-6 md:pr-1 lg:self-start lg:pt-1";
export const headerLinks = "flex shrink-0 items-center gap-2 max-md:col-span-2 max-md:px-1";
export const headerStats = "max-lg:col-span-2 max-lg:px-1 lg:self-end lg:pb-1";
export const headerBand =
  "flex min-h-9 items-center justify-between gap-4 rounded-lg px-2.5 md:min-h-10 md:px-3";

export function TokenHeader(props: { token: TokenDetails }) {
  return (
    <header
      style={pictureStyle(props.token)}
      class={cn(
        headerCard,
        "picture-glow [--glow-at:48px_48px] md:[--glow-at:60px_60px] md:[--glow-size:288px] lg:[--glow-at:92px_92px] lg:[--glow-size:480px]",
      )}
    >
      <div class={headerGrid}>
        <TokenPicture
          token={props.token}
          class={cn(headerPicture, "md:text-[3.625rem] lg:text-[6rem]")}
        />
        <div class={headerName}>
          <div class="flex min-w-0 flex-col gap-0.5 md:gap-1">
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 class="min-w-0 text-2xl font-semibold wrap-anywhere md:text-4xl">
                {props.token.name}
              </h1>
              <Badge variant="success" class="gap-1.5">
                <span aria-hidden="true" class="size-1.5 rounded-full bg-current" />
                Trading
              </Badge>
            </div>
            <span class="text-sm font-medium text-text-muted md:text-base">
              ${props.token.ticker}
            </span>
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
      <Button variant="outline" size="sm" onClick={share}>
        <Share2 aria-hidden="true" class="size-4" />
        Share
      </Button>
      <ComingSoonButton
        tip="Reporting is coming soon"
        variant="ghost"
        size="sm"
        class="text-text-muted max-md:-mr-2 max-md:ml-auto"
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
