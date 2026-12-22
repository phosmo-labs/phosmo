import Globe from "@lucide/solid/icons/globe";
import Share2 from "@lucide/solid/icons/share-2";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { pictureStyle, TokenPicture } from "~/components/discover/token-picture";
import { Address, copyToClipboard } from "~/components/ui/address";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { TimeAgo } from "~/components/ui/time-ago";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { BrandX } from "~/lib/brand-icons";
import type { TokenDetails } from "~/lib/token";

import { ComingSoonButton } from "./coming-soon-button";
import { PartyName } from "./party-name";

// Who and what: the picture, the name and its state, then the facts in one
// line and the links out, which take a row of their own below 1024px. The
// network has no chip while Monad is the only one
// (docs/design/app-structure.md).

export function TokenHeader(props: { token: TokenDetails }) {
  return (
    <header class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
      <div class="flex min-w-0 items-center gap-3.5 md:gap-6">
        {/* The card's glow, carried over: larger and a little stronger, as it
            has the whole page to fade into. It ends below the app's bar,
            which is see-through and would show it cut off. Behind everything
            on the page, whose <main> is isolated. In light a stronger one
            behind a black picture takes the price change below 4.5:1. */}
        <div style={pictureStyle(props.token)} class="relative shrink-0">
          <div
            aria-hidden="true"
            class="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[calc(2*var(--glow-size))] -translate-1/2 picture-glow mask-t-from-50% mask-t-to-[calc(50%+5rem)] [--glow-at:center] [--glow-dark:14%] [--glow-light:10%] [--glow-size:240px] md:mask-t-to-[calc(50%+7.25rem)] md:[--glow-size:320px]"
          />
          <TokenPicture
            token={props.token}
            class="size-16 rounded-lg text-[2.375rem] md:size-24 md:rounded-2xl md:text-[3.625rem]"
          />
        </div>
        <div class="flex min-w-0 flex-col gap-0.5 md:gap-1.5">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 class="min-w-0 text-2xl font-semibold wrap-anywhere md:text-4xl">
              {props.token.name}
            </h1>
            <Badge variant="success" class="gap-1.5">
              <span aria-hidden="true" class="size-1.5 rounded-full bg-current" />
              Trading
            </Badge>
          </div>
          <div class="flex flex-wrap items-center gap-x-3 text-sm text-text-muted md:gap-x-4 md:text-base">
            <span class="font-medium">${props.token.ticker}</span>
            <Show when={props.token.founders[0]}>
              {(issuer) => (
                <span class="flex min-w-0 items-baseline gap-1">
                  by <PartyName party={issuer()} />
                </span>
              )}
            </Show>
            <span>
              <span class="max-md:sr-only">launched </span>
              <TimeAgo from={props.token.launchedAt} />
            </span>
            <Address
              value={props.token.address}
              kind="token address"
              class="max-md:hidden md:-my-1.5"
            />
          </div>
        </div>
      </div>
      <TokenLinks token={props.token} />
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
    <div class="flex shrink-0 items-center gap-2">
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
        class="text-text-muted max-lg:-mr-3 max-lg:ml-auto"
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
