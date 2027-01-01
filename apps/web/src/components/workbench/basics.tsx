// Basics demos for /dev/ui. Imported only by the dev-only workbench page, so
// production builds drop it with the page.

import CircleAlert from "@lucide/solid/icons/circle-exclamation-point";
import Clock from "@lucide/solid/icons/clock";
import Copy from "@lucide/solid/icons/copy";
import Ellipsis from "@lucide/solid/icons/ellipsis";
import Info from "@lucide/solid/icons/info";
import Plus from "@lucide/solid/icons/plus";
import TriangleAlert from "@lucide/solid/icons/triangle-exclamation-point";
import Users from "@lucide/solid/icons/users";
import X from "@lucide/solid/icons/x";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button, type ButtonSize, type ButtonVariant } from "~/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { ChainBadge } from "~/components/ui/chain-badge";
import { IconButton } from "~/components/ui/icon-button";
import { Kbd } from "~/components/ui/kbd";
import { Separator } from "~/components/ui/separator";
import { Skeleton } from "~/components/ui/skeleton";
import { Spinner } from "~/components/ui/spinner";
import { NetworkMonad } from "~/lib/web3-icons";

import { Demo } from "./demo";

const variants: ButtonVariant[] = [
  "primary",
  "secondary",
  "tinted",
  "outline",
  "ghost",
  "ghost-danger",
  "danger",
  "link",
];
const iconVariants = variants.filter((variant) => variant !== "link");
const icons: { label: string; icon: () => JSX.Element }[] = [
  { label: "Add", icon: () => <Plus /> },
  { label: "Copy address", icon: () => <Copy /> },
  { label: "Score details", icon: () => <Info /> },
  { label: "Close", icon: () => <X /> },
];
const sizes: ButtonSize[] = ["sm", "md", "lg"];
const iconSamples = sizes.map((size, i) => ({ size, ...icons[i] }));
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Basics() {
  return (
    <div class="flex flex-col gap-8">
      <Demo
        title="Button: variant × size"
        hint="Hover, press and Tab to see those states. Link has no box, so it sits inline with text."
      >
        <div class="grid w-fit grid-cols-[auto_repeat(3,max-content)] items-center gap-x-4 gap-y-3">
          <For each={variants}>
            {(variant) => (
              <>
                <span class="text-xs text-text-muted">{variant}</span>
                <For each={sizes}>
                  {(size) => (
                    <Button variant={variant} size={size}>
                      Commit {size}
                    </Button>
                  )}
                </For>
              </>
            )}
          </For>
        </div>
      </Demo>

      <Demo
        title="Button: states"
        hint={`Pending runs a 1.5 s action: the spinner replaces the label without changing the width. A press sinks the button; press="fill" only darkens it, as reduced motion does; "still" keeps the hover fill, as a menu's trigger does. Flat drops the edge and highlight.`}
      >
        <div class="grid w-fit grid-cols-[auto_repeat(6,max-content)] items-center gap-x-4 gap-y-3">
          <For each={variants}>
            {(variant) => (
              <>
                <span class="text-xs text-text-muted">{variant}</span>
                <Button variant={variant} disabled>
                  Disabled
                </Button>
                <Button variant={variant} loading>
                  Loading
                </Button>
                <Button
                  variant={variant}
                  onClick={() => wait(1500)}
                  pendingAnnouncement="Committing"
                >
                  Pending
                </Button>
                <Button variant={variant} href="#basics">
                  Link
                </Button>
                <Button variant={variant} press="fill">
                  Fill press
                </Button>
                <Button variant={variant} flat>
                  Flat
                </Button>
              </>
            )}
          </For>
        </div>
      </Demo>

      <Demo
        title="IconButton: variant × size"
        hint="Named by its label prop (here: Add, Copy address, Score details, Close), not by the icon."
      >
        <div class="grid w-fit grid-cols-[auto_repeat(6,max-content)] items-center gap-x-3 gap-y-3">
          <For each={iconVariants}>
            {(variant) => (
              <>
                <span class="text-xs text-text-muted">{variant}</span>
                <For each={iconSamples}>
                  {(sample) => (
                    <IconButton variant={variant} size={sample.size} label={sample.label}>
                      {sample.icon()}
                    </IconButton>
                  )}
                </For>
                <IconButton variant={variant} label="Close" disabled>
                  <X />
                </IconButton>
                <IconButton variant={variant} label="Add" loading>
                  <Plus />
                </IconButton>
                <IconButton variant={variant} label="Copy address" onClick={() => wait(1500)}>
                  <Copy />
                </IconButton>
              </>
            )}
          </For>
        </div>
      </Demo>

      <Demo
        title="Web3 icons"
        hint="Branded logos keep their colours; mono ones take the text colour (here text-muted and accent-text)."
      >
        <div class="flex items-center gap-4">
          <NetworkMonad label="Monad" class="size-4" />
          <NetworkMonad label="Monad" />
          <NetworkMonad label="Monad" class="size-8" />
          <NetworkMonad variant="mono" class="size-5 text-text-muted" />
          <NetworkMonad variant="mono" class="size-8 text-accent-text" />
        </div>
      </Demo>

      <Demo title="Kbd" hint="A key beside what it does, like the header search's /.">
        <div class="flex flex-wrap items-center gap-2 text-sm text-text-muted">
          <Kbd>/</Kbd> search
          <Kbd>Esc</Kbd> close
        </div>
      </Demo>

      <Demo title="Badge" hint="Seed states: upcoming, live, launched, failed, refund-only.">
        <div class="flex flex-wrap items-center gap-2">
          <Badge>Upcoming</Badge>
          <Badge variant="accent">
            <Clock />
            Live
          </Badge>
          <Badge variant="success">Launched</Badge>
          <Badge variant="danger">Failed</Badge>
          <Badge variant="outline">Refund only</Badge>
        </div>
      </Demo>

      <Demo
        title="ChainBadge"
        hint="With its name, and logo-only for dense lists (named for screen readers)."
      >
        <div class="flex items-center gap-2">
          <ChainBadge chain="monad" />
          <ChainBadge chain="monad" iconOnly />
        </div>
      </Demo>

      <Demo title="Separator">
        <div class="flex w-80 flex-col gap-3 text-sm">
          <span>Raised 412 of 500 MON</span>
          <Separator />
          <div class="flex h-5 items-center gap-3 text-text-muted">
            <span>82 backers</span>
            <Separator orientation="vertical" />
            <span>3 founders</span>
            <Separator orientation="vertical" decorative />
            <span>2d left</span>
          </div>
        </div>
      </Demo>

      <Demo title="Skeleton" hint="On the page background: a loading list of backers.">
        <ul class="flex w-80 flex-col gap-4" aria-busy="true" aria-label="Backers">
          <For each={[0, 1, 2]}>
            {() => (
              <li class="flex items-center gap-3">
                <Skeleton class="size-8 shrink-0 rounded-full" />
                <div class="flex flex-1 flex-col gap-1.5">
                  <Skeleton class="h-4 w-28" />
                  <Skeleton class="h-3 w-16" />
                </div>
                <Skeleton class="h-4 w-14" />
              </li>
            )}
          </For>
        </ul>
      </Demo>

      <Demo title="Card" hint="md and sm; the right one is a loading seed card made of Skeletons.">
        <div class="flex flex-wrap items-start gap-4">
          <Card class="w-80">
            <CardHeader>
              <CardTitle>Glowcap</CardTitle>
              <CardDescription>$GLOW · by @mira and 2 more</CardDescription>
              <CardAction>
                <IconButton label="More" variant="ghost" size="sm">
                  <Ellipsis />
                </IconButton>
              </CardAction>
            </CardHeader>
            <CardContent class="flex items-center gap-2">
              <Badge variant="accent">Live</Badge>
              <ChainBadge chain="monad" />
              <span class="ml-auto flex items-center gap-1 text-text-muted tabular-nums">
                <Users class="size-4" />
                82
              </span>
            </CardContent>
            <CardFooter>
              <span class="text-text-muted tabular-nums">412 / 500 MON</span>
              <Button size="sm" class="ml-auto">
                Commit
              </Button>
            </CardFooter>
          </Card>

          <Card size="sm" class="w-64">
            <CardHeader>
              <CardTitle>Total raised</CardTitle>
            </CardHeader>
            <CardContent class="text-2xl font-semibold tabular-nums">12,480 MON</CardContent>
          </Card>

          <Card class="w-80" aria-busy="true">
            <CardHeader>
              <Skeleton class="h-5 w-32" />
              <Skeleton class="h-4 w-48" />
            </CardHeader>
            <CardContent class="flex items-center gap-2">
              <Skeleton class="h-6 w-14 rounded-full" />
              <Skeleton class="h-6 w-20 rounded-full" />
            </CardContent>
            <CardFooter>
              <Skeleton class="h-4 w-24" />
              <Skeleton class="my-(--card-pull) mr-(--card-pull) ml-auto h-8 w-20 rounded-lg" />
            </CardFooter>
          </Card>
        </div>
      </Demo>

      <Demo
        title="Alert"
        hint="Not announced by default; `announce` for alerts that appear after an action."
      >
        <div class="flex max-w-xl flex-col gap-3">
          <Alert>
            <Info />
            <AlertTitle>Commitments lock at go-live</AlertTitle>
            <AlertDescription>You can withdraw until the presale starts.</AlertDescription>
          </Alert>
          <Alert variant="accent">
            <TriangleAlert />
            <AlertTitle>Wrong network</AlertTitle>
            <AlertDescription>
              This seed is on Monad. Switch your wallet to commit.
            </AlertDescription>
          </Alert>
          <Alert variant="warning">
            <TriangleAlert />
            <AlertTitle>This isn't Bitcoin</AlertTitle>
            <AlertDescription>It only shares the ticker.</AlertDescription>
          </Alert>
          <Alert variant="danger">
            <CircleAlert />
            <AlertTitle>This seed failed</AlertTitle>
            <AlertDescription>
              It didn't reach its goal. Your 25 MON can be refunded.
            </AlertDescription>
          </Alert>
          <Alert>
            <AlertTitle>No icon</AlertTitle>
            <AlertDescription>Title and description without a leading icon.</AlertDescription>
          </Alert>
        </div>
      </Demo>

      <Demo title="Spinner">
        <div class="flex items-center gap-4 text-text-muted">
          <Spinner />
          <Spinner class="size-6" />
          <Spinner class="size-8 text-accent-text" label="Confirming transaction" />
        </div>
      </Demo>
    </div>
  );
}
