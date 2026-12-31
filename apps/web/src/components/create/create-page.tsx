import { Meta, Title } from "@solidjs/meta";
import { useLocation } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Loading, Match, Show, Switch } from "solid-js";

import { BackArrow, BackLink } from "~/components/app/back-link";
import { sideCard, stickyColumn } from "~/components/token/section-card";
import { TradeBarFrame } from "~/components/token/trade-bar";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { launchTypes } from "~/lib/features";
import { formatTimeAgo } from "~/lib/format";

import { ActionPlace, CreateConnectDialog } from "./action-button";
import { createLaunchForm, LaunchFormContext, pageTitle, useLaunchForm } from "./create-state";
import { FoundersSection } from "./founders-section";
import { LastLook } from "./last-look";
import { LaunchTypeSection } from "./launch-type-section";
import { Launched } from "./launched";
import { FormBar } from "./phone-bar";
import { ChangeTermsDialog, SignaturesStage } from "./signatures-stage";
import { CostRows, NotLiveNote, Preview, ScoreCard } from "./summary";
import { TokenSection } from "./token-section";
import { TradingSection } from "./trading-section";
import { coFoundersText } from "./words";

// Launching a token, `/create` (docs/design/app-structure.md, "Create"): one
// page with the form on the left and what it comes to beside it, a last look,
// then the wallet. A launch with co-founders has a second page in between,
// where their signatures come in. Only instant launches for now, so what the
// form asks for is what they need.

export function CreatePage() {
  return (
    <main class="mx-auto flex w-full max-w-[70rem] flex-1 flex-col gap-4 px-4 pt-5 roomy md:gap-6 md:px-6 md:pt-7 lg:pb-16">
      <Title>Launch a token - Phosmo</Title>
      <Meta
        name="description"
        content="Launch a community token on Monad. Its pool is locked for good, and it trades from its first block."
      />
      <Loading
        fallback={
          <>
            <PageTitle>Launch a token</PageTitle>
            <CreateSkeleton />
          </>
        }
      >
        <Create />
      </Loading>
    </main>
  );
}

/** The title with the way back before it, and at the end of the line what there is to say. */
function PageTitle(props: { children: JSX.Element; note?: JSX.Element }) {
  return (
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <div class="flex min-w-0 gap-2 text-2xl font-semibold md:text-3xl">
        <BackArrow />
        <h1 tabindex="-1" class="min-w-0 self-baseline break-words outline-none">
          {props.children}
        </h1>
      </div>
      {props.note}
    </div>
  );
}

/** Mounts once what the contract asks for is known. */
function Create() {
  const location = useLocation();
  const form = createLaunchForm(() => launchTypes(location.search));
  return (
    <LaunchFormContext value={form}>
      <Switch fallback={<FormStage />}>
        <Match when={form.launched()}>
          {(token) => (
            <>
              <BackLink />
              <Launched token={token()} />
            </>
          )}
        </Match>
        <Match when={form.restoring()}>
          <PageTitle>Launch a token</PageTitle>
          <CreateSkeleton />
        </Match>
        <Match when={form.signing()}>
          {(invite) => (
            <>
              <PageTitle
                note={
                  <p role="status" class="text-sm text-text-muted">
                    {
                      {
                        waiting: `Waiting for ${coFoundersText(form.coFounders())}`,
                        signed: "Everyone has signed",
                        expired: "The signatures expired",
                      }[form.signatures() ?? "waiting"]
                    }
                  </p>
                }
              >
                Launch {invite().plan.name}
              </PageTitle>
              <SignaturesStage invite={invite()} />
            </>
          )}
        </Match>
      </Switch>
      <LastLook />
      <ChangeTermsDialog />
      <CreateConnectDialog />
    </LaunchFormContext>
  );
}

/** The form, and what it comes to beside it from 1024px. */
const columns = "grid gap-4 max-lg:pb-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6";
const formColumn = "flex min-w-0 flex-col gap-4 md:gap-5";
/** In view while the form scrolls, so the button always is. */
const summaryColumn = `${stickyColumn} max-lg:hidden`;

function FormStage() {
  return (
    <>
      <PageTitle note={<DraftNote />}>Launch a token</PageTitle>
      <div class={columns}>
        <div class={formColumn}>
          <TokenSection />
          <LaunchTypeSection />
          <FoundersSection />
          <TradingSection />
        </div>
        <aside aria-label="Preview, cost and score" class={summaryColumn}>
          <figure class="flex flex-col gap-1.5">
            <Preview />
            <figcaption class="px-1 text-xs text-text-muted">
              How it will look on Discover
            </figcaption>
          </figure>
          <Card class={sideCard}>
            <div class="flex flex-col gap-4 px-(--card-inset)">
              <CostRows />
              <div class="flex flex-col gap-3">
                <ActionPlace />
                <NotLiveNote class="text-xs" />
              </div>
            </div>
          </Card>
          <ScoreCard />
        </aside>
      </div>
      <FormBar />
    </>
  );
}

/** Whether the draft is kept, and the way to be rid of it. */
function DraftNote() {
  const form = useLaunchForm();
  const [asking, setAsking] = createSignal(false);
  /** Still the draft that was asked about while the question fades out. */
  const name = createMemo<string>((before) => (form.blank() ? before : form.plan().name) ?? "");
  const text = () => {
    const kept = form.kept();
    switch (kept?.how) {
      case "returned":
        return `Your draft from ${formatTimeAgo(Date.now() - kept.at, true)}`;
      case "lost":
        return "This browser doesn't keep drafts";
      default:
        return "Saved in this browser";
    }
  };
  return (
    <>
      <Show when={!form.blank()}>
        <div class="flex items-baseline gap-2 text-sm text-text-muted">
          <span role="status">{text()}</span>
          <Button
            data-start-over
            variant="link"
            size="sm"
            aria-haspopup="dialog"
            class="text-text underline decoration-border-strong underline-offset-4 not-unavailable:hover:decoration-current"
            onClick={() => setAsking(true)}
          >
            Start over
          </Button>
        </div>
      </Show>
      {/* Outside, since the note goes with the draft: in there it would go too, before it could fade out. */}
      <AlertDialog open={asking()} onOpenChange={setAsking}>
        <AlertDialogContent
          finalFocus={() => document.querySelector<HTMLElement>("[data-start-over]") ?? pageTitle()}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Start over?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes your draft {name() ? `of ${name()} ` : ""}from this browser, picture and
              text included. You can't get it back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose>Keep it</AlertDialogClose>
            <AlertDialogClose value="confirm" variant="danger" onClick={() => form.startOver()}>
              Delete draft
            </AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** The page at its real size, while it waits for the starting price or for the draft's invite. */
function CreateSkeleton() {
  return (
    <>
      <p role="status" class="sr-only">
        Loading
      </p>
      <div aria-busy="true" class={columns}>
        <div class={formColumn}>
          <Skeleton class="h-130 rounded-2xl md:h-85" />
          <Skeleton class="h-38 rounded-2xl md:h-22.5" />
          <Skeleton class="h-81.5 rounded-2xl md:h-77.5" />
          <Skeleton class="h-76.5 rounded-2xl md:h-71.5" />
        </div>
        <div class={summaryColumn}>
          <Skeleton class="mb-5.5 h-31.5 rounded-2xl" />
          <Skeleton class="h-48 rounded-2xl" />
          <Skeleton class="h-60 rounded-2xl" />
        </div>
      </div>
      <TradeBarFrame>
        <Skeleton class="h-10 w-32 rounded-lg" />
        <Skeleton class="h-10 w-28 rounded-lg" />
      </TradeBarFrame>
    </>
  );
}
