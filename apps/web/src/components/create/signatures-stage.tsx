import Check from "@lucide/solid/icons/check";
import Clock from "@lucide/solid/icons/clock";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, For, Show } from "solid-js";

import { rows, SectionCard, sideCard, stickyColumn } from "~/components/token/section-card";
import { Address } from "~/components/ui/address";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Avatar } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { addressOnExplorer } from "~/lib/chains";
import { formatDay } from "~/lib/format";
import { textLength } from "~/lib/launch-draft";
import { TEXT_LIMITS } from "~/lib/launch-rules";
import { hasSigned, type Invite, invitesAreLocal } from "~/lib/launch-service";
import type { Picture } from "~/lib/picture";
import { type LinkKind, linkErrors, toLink } from "~/lib/social-links";

import { ActionButton, ActionPlace } from "./action-button";
import { pageTitle, useLaunchForm } from "./create-state";
import { SignaturesBar } from "./phone-bar";
import { PictureInput } from "./picture-input";
import { FeeTerms, FixedTerms, FounderTerms, PlanPicture } from "./plan-terms";
import { CostRows, NotLiveNote, ScoreCard } from "./summary";
import { AboutField, LinkFields } from "./text-fields";

// A launch with co-founders, once they have been asked: who has signed, the
// link to send them, and the terms, which stand still from here. Picture,
// text and links aren't signed, so those can change without asking again.

export function SignaturesStage(props: { invite: Invite }) {
  const form = useLaunchForm();
  return (
    <>
      <div class="grid gap-4 max-lg:pb-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
        <div class="flex min-w-0 flex-col gap-4 md:gap-5">
          <Signatures invite={props.invite} />
          <Terms invite={props.invite} />
        </div>
        <aside aria-label="Cost and score" class={stickyColumn}>
          <Card class={sideCard}>
            <div class="flex flex-col gap-4 px-(--card-inset)">
              <h2 class="text-base font-semibold">What it costs</h2>
              <CostRows />
              <div class="flex flex-col gap-3 empty:hidden">
                <ActionPlace />
              </div>
              <Show when={form.signatures() === "signed"}>
                <NotLiveNote />
              </Show>
            </div>
          </Card>
          <ScoreCard />
        </aside>
      </div>
      <SignaturesBar />
    </>
  );
}

function Signatures(props: { invite: Invite }) {
  const form = useLaunchForm();
  const others = () => props.invite.plan.founders.slice(1);
  const signed = () => others().filter((founder) => hasSigned(props.invite, founder.address));
  const until = () => formatDay(new Date(props.invite.deadline));
  const expired = () => form.signatures() === "expired";
  return (
    <SectionCard title="Signatures" note={`${signed().length} of ${others().length}`}>
      <ul class={rows}>
        <For each={props.invite.plan.founders} keyed={(founder) => founder.id}>
          {(founder, index) => (
            <li class="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <Avatar address={founder().address} look="shapes" size="lg" decorative />
              <span class="min-w-0 flex-1">
                <span class="block text-base font-medium">
                  <Show when={index() > 0} fallback="You">
                    <Address
                      value={founder().address}
                      copyable={false}
                      size="inherit"
                      explorer={addressOnExplorer("monad", founder().address)}
                    />
                  </Show>
                </span>
                <span class="block text-text-muted">{index() > 0 ? "Co-founder" : "Issuer"}</span>
              </span>
              <Show
                when={index() > 0}
                fallback={<span class="text-right text-text-muted">Signs by launching</span>}
              >
                <Show
                  when={hasSigned(props.invite, founder().address)}
                  fallback={
                    <span class={expired() ? "text-danger-text" : "text-text-muted"}>
                      {expired() ? "Expired" : "Not signed yet"}
                    </span>
                  }
                >
                  <span class="flex items-center gap-1.5 text-success">
                    <Check aria-hidden="true" class="size-4" />
                    Signed
                  </span>
                </Show>
              </Show>
            </li>
          )}
        </For>
      </ul>
      <Show
        when={!expired()}
        fallback={
          <Alert>
            <Clock aria-hidden="true" />
            <AlertTitle>The signatures expired</AlertTitle>
            <AlertDescription>
              They count for 7 days. The terms are unchanged: send the new link, and{" "}
              {others().length === 1 ? "your co-founder signs" : "they sign"} once more.
            </AlertDescription>
            <ActionButton class="col-start-2 mt-3 justify-self-start max-lg:hidden" />
          </Alert>
        }
      >
        <Show
          when={form.signatures() === "waiting"}
          fallback={<p class="text-xs text-text-muted">They count until {until()}.</p>}
        >
          <Field class="border-t border-border pt-4">
            <FieldLabel>Invite link</FieldLabel>
            <div class="flex w-full gap-2">
              <Input
                readonly
                value={form.inviteLink()}
                onFocus={(event) => event.currentTarget.select()}
              />
              {/* On a narrow screen it is in the bar. */}
              <ActionButton class="max-lg:hidden" />
            </div>
            <FieldDescription>
              Send it to {others().length === 1 ? "your co-founder" : "every co-founder"} yourself.
              It works until {until()}, and this page updates once someone signs.
            </FieldDescription>
          </Field>
          <Show when={invitesAreLocal}>
            <p class="rounded-lg bg-surface-2 px-3.5 py-2.5">
              For now the link opens in this browser only: there is no place yet that keeps invites
              for others.
            </p>
          </Show>
        </Show>
      </Show>
    </SectionCard>
  );
}

function Terms(props: { invite: Invite }) {
  const plan = () => props.invite.plan;
  return (
    <SectionCard title="The terms" note={<ChangeTerms invite={props.invite} />}>
      <div class="flex items-center gap-4">
        <PlanPicture plan={plan()} picture={props.invite.picture} size="lg" />
        <div class="min-w-0 flex-1">
          <p class="text-xl font-semibold break-words">{plan().name}</p>
          <p class="text-text-muted">
            {plan().ticker}, trades against {plan().pair}
          </p>
        </div>
      </div>
      <Show when={props.invite.about}>
        <p class="break-words whitespace-pre-line text-text-muted">{props.invite.about}</p>
      </Show>
      <EditText />
      <Part title="Founders">
        <FounderTerms plan={plan()} />
      </Part>
      <Part title="Trading fee, 0.5% of every trade">
        <FeeTerms plan={plan()} />
      </Part>
      <Part title="The same for every token">
        <FixedTerms />
      </Part>
    </SectionCard>
  );
}

function Part(props: { title: string; children: JSX.Element }) {
  return (
    <div class="flex flex-col gap-2.5 border-t border-border pt-4">
      <h3 class="font-medium">{props.title}</h3>
      {props.children}
    </div>
  );
}

/** Back to the form. Red, and asked first, when it costs a signature. */
function ChangeTerms(props: { invite: Invite }) {
  const form = useLaunchForm();
  const signed = () => props.invite.signed.length;
  return (
    <Button
      data-change-terms
      variant="outline"
      size="sm"
      class="max-md:h-10"
      aria-haspopup={signed() > 0 ? "dialog" : undefined}
      onClick={() => {
        if (signed() > 0) form.setReopening(true);
        else return form.changeTerms().then(() => pageTitle()?.focus());
      }}
    >
      Change terms
    </Button>
  );
}

/** Its question. Outside the stage, which goes with the answer: in there it would go too, before it could fade out. */
export function ChangeTermsDialog() {
  const form = useLaunchForm();
  /** Still what was asked while it fades out: by then the signatures are gone from the page. */
  const signed = createMemo<number>((before) => form.signing()?.signed.length ?? before ?? 0);
  /** Rejects when it couldn't be saved, so the question stays open. */
  const change = async () => {
    if (!(await form.changeTerms())) throw new Error("The invite wasn't saved");
  };
  return (
    <AlertDialog open={form.reopening()} onOpenChange={form.setReopening}>
      <AlertDialogContent
        finalFocus={() => document.querySelector<HTMLElement>("[data-change-terms]") ?? pageTitle()}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Change the signed terms?</AlertDialogTitle>
          <AlertDialogDescription>
            {signed() === 1 ? "The signature is" : `The ${signed()} signatures are`} only for the
            terms as they are now. Your{" "}
            {form.coFounders() === 1 ? "co-founder has" : "co-founders have"} to sign the new ones.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>Keep them</AlertDialogClose>
          <AlertDialogClose value="confirm" variant="danger" action={change}>
            Change terms
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Picture, text and links, which nobody signs. */
function EditText() {
  const [open, setOpen] = createSignal(false);
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-haspopup="dialog"
        class="self-start max-md:h-10"
        onClick={() => setOpen(true)}
      >
        Edit picture, text and links
      </Button>
      <Dialog open={open()} onOpenChange={setOpen}>
        <DialogContent class="text-sm md:w-[min(34rem,calc(100%-2rem))]">
          <DialogHeader>
            <DialogTitle>Picture, text and links</DialogTitle>
            <DialogDescription>
              These aren't part of what is signed, so every signature stays.
            </DialogDescription>
          </DialogHeader>
          <EditTextForm onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Mounts with the dialog, so it starts from what is there and forgets what isn't saved. */
function EditTextForm(props: { onDone: () => void }) {
  const form = useLaunchForm();
  const [picture, setPicture] = createSignal<Picture | undefined>(() => form.picture());
  const [problem, setProblem] = createSignal<string | undefined>(undefined);
  const [about, setAbout] = createSignal(() => form.draft.about);
  const [links, setLinks] = createSignal<Record<LinkKind, string>>(() => ({ ...form.draft.links }));
  const [tried, setTried] = createSignal(false);
  const aboutError = () =>
    textLength(about()) > TEXT_LIMITS.about ? `${TEXT_LIMITS.about} characters at most` : undefined;
  const linkError = (kind: LinkKind) =>
    links()[kind].trim() && !toLink(kind, links()[kind]) ? linkErrors[kind] : undefined;
  const save = async () => {
    setTried(true);
    if (aboutError() || (["x", "telegram", "website"] as const).some(linkError)) return;
    const next = { about: about(), links: links() };
    form.setPicture(picture());
    form.setDraft((now) => {
      now.about = next.about;
      Object.assign(now.links, next.links);
    });
    flush();
    if (await form.updateInvite()) props.onDone();
  };
  return (
    <>
      <div class="flex flex-col gap-4">
        <PictureInput
          picture={picture()}
          onChange={(next) => setPicture(next)}
          onProblem={setProblem}
          invalid={Boolean(problem())}
          class="size-24"
        />
        <Show when={problem()}>
          {(text) => (
            <p role="alert" class="text-danger-text">
              {text()}
            </p>
          )}
        </Show>
        <AboutField value={about()} onChange={setAbout} error={aboutError()} />
        <LinkFields
          links={links()}
          onChange={(kind, text) => setLinks((now) => ({ ...now, [kind]: text }))}
          onLeave={() => {}}
          errorAt={(kind) => (tried() ? linkError(kind) : undefined)}
        />
      </div>
      <DialogFooter>
        <Button onClick={save}>Save</Button>
        <DialogClose variant="secondary">Cancel</DialogClose>
      </DialogFooter>
    </>
  );
}
