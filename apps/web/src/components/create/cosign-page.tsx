import Check from "@lucide/solid/icons/check";
import LinkOff from "@lucide/solid/icons/link-horizontal-off";
import { Meta, Title } from "@solidjs/meta";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, For, Match, Show, Switch } from "solid-js";

import { BackLink } from "~/components/app/back-link";
import { ConnectDialog, createConnectOpen } from "~/components/app/connect-dialog";
import { SectionCard, sideCard, smallPrint } from "~/components/token/section-card";
import { TradeBarFrame } from "~/components/token/trade-bar";
import { shortenAddress } from "~/components/ui/address";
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
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { toast } from "~/components/ui/toast";
import { createPassed } from "~/lib/clock";
import { cn } from "~/lib/cn";
import { formatCount, formatDay, formatFee, formatPercent } from "~/lib/format";
import type { LaunchPlan, PlanFounder } from "~/lib/launch-plan";
import {
  hasSigned,
  type Invite,
  inviteStatus,
  invitesAreLocal,
  launchService,
  oldSignatureUntil,
  signedBefore,
} from "~/lib/launch-service";
import { PHOSMO_FEE, TRADING_FEE } from "~/lib/token";
import { walletState } from "~/lib/wallet";
import { paths } from "~/router";

import { PlanPicture } from "./plan-terms";
import { TermRow } from "./term-row";
import { Mono } from "./wallet-name";
import { lockText, partText, shareText } from "./words";

// The page behind the link a founder sends to a co-founder: what they would
// get, the rest of the terms, and their signature. It can be read without a
// wallet; only one the founder added can sign. Nobody here has a name yet, so
// wallets go by their short address.

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Looks an invite up in the browser and follows it: undefined until it is known, null for no invite. */
function createInviteOf(id: () => string) {
  const [invite, setInvite] = createSignal<Invite | null | undefined>(undefined);
  createEffect(id, (now) => {
    const read = () => void launchService.readInvite(now).then(setInvite);
    read();
    return launchService.watchInvite(now, read);
  });
  return invite;
}

export function CosignPage(props: { id: string }) {
  const invite = createInviteOf(() => props.id);
  return (
    <main class="mx-auto flex w-full max-w-[70rem] flex-1 flex-col gap-4 px-4 pt-5 roomy md:gap-6 md:px-6 md:pt-7 lg:pb-16">
      <Title>Sign a launch - Phosmo</Title>
      <Meta name="robots" content="noindex" />
      <BackLink />
      <Switch fallback={<CosignSkeleton />}>
        <Match when={invite() === null}>
          <EmptyState
            icon={<LinkOff />}
            title="This link leads nowhere"
            description={
              invitesAreLocal
                ? "For now an invite opens only in the browser it was made in. Or its founder has deleted it, or launched already."
                : "The founder may have deleted it, or launched already. Ask them."
            }
            class="mb-10 py-16"
          >
            <Button href={paths()} variant="secondary">
              Go to Discover
            </Button>
          </EmptyState>
        </Match>
        <Match when={invite()}>{(found) => <Cosign invite={found()} />}</Match>
      </Switch>
    </main>
  );
}

function Cosign(props: { invite: Invite }) {
  const [connecting, setConnecting] = createConnectOpen();
  const [takingBack, setTakingBack] = createSignal(false);
  let title: HTMLHeadingElement | undefined;
  const plan = () => props.invite.plan;
  const issuer = () => plan().founders[0];
  const from = () => shortenAddress(issuer().address);
  const wallet = createMemo(() => {
    const now = walletState();
    return now.status === "connected" ? now.address : undefined;
  });
  /** The founder this wallet is, or the only co-founder while nobody is connected. */
  const you = () => {
    const address = wallet();
    const others = plan().founders.slice(1);
    if (address) return others.find((founder) => same(founder.address, address));
    return others.length === 1 ? others[0] : undefined;
  };
  const expired = createPassed(() => new Date(props.invite.deadline).toISOString());

  type State =
    | "wait"
    | "none"
    | "issuer"
    | "wrong"
    | "editing"
    | "expired"
    | "done"
    | "changed"
    | "sign";
  const state = (): State => {
    if (walletState().status === "reconnecting") return "wait";
    const address = wallet();
    if (address && same(address, issuer().address)) return "issuer";
    if (props.invite.editing) return "editing";
    if (expired()) return "expired";
    if (!address) return "none";
    if (!you()) return "wrong";
    if (hasSigned(props.invite, address)) return "done";
    return signedBefore(props.invite, address) ? "changed" : "sign";
  };
  const canSign = () => state() === "sign" || state() === "changed";

  const sign = async () => {
    const address = wallet();
    if (!address) return;
    const signed = await launchService.signInvite(props.invite, address).catch(() => false);
    if (!signed) {
      toast("The terms have just changed", { description: "Look them over, then sign." });
    }
  };
  const takeBack = async () => {
    const address = wallet();
    if (address) await launchService.withdrawSignatures(props.invite, address);
  };
  /** The day until which what they signed before could still be used. */
  const oldUntil = () => {
    const until = oldSignatureUntil(props.invite, wallet() ?? "");
    return until === undefined ? undefined : formatDay(new Date(until));
  };
  const OldSignature = () => (
    <Show when={oldUntil()}>
      {(day) => (
        <>
          <p class="text-text-muted">
            Your signature for the old terms still counts until {day()}, so <Mono>{from()}</Mono>{" "}
            could launch on those. To rule that out, take it back before you sign again.
          </p>
          <TakeBackButton>Take back my old signature</TakeBackButton>
        </>
      )}
    </Show>
  );
  const TakeBackButton = (button: { children: JSX.Element }) => (
    <Button
      variant="outline"
      class="w-full"
      aria-haspopup="dialog"
      onClick={() => setTakingBack(true)}
    >
      {button.children}
    </Button>
  );
  const SignButton = (button: { class?: string }) => (
    <Button class={button.class} onClick={sign}>
      {state() === "changed" ? "Sign the new terms" : "Sign the terms"}
    </Button>
  );

  return (
    <>
      <div class="flex items-center gap-4">
        <PlanPicture
          plan={plan()}
          picture={props.invite.picture}
          class="size-16 text-[2.375rem] md:size-20 md:text-5xl"
        />
        <div class="min-w-0">
          <p class="text-sm text-balance text-text-muted">
            <Mono>{from()}</Mono> wants to launch this with you
          </p>
          <h1
            ref={(el) => (title = el)}
            tabindex="-1"
            class="text-2xl font-semibold break-words outline-none md:text-3xl"
          >
            {plan().name}
          </h1>
        </div>
      </div>
      <div class="grid gap-4 max-lg:pb-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
        <div class="flex min-w-0 flex-col gap-4 md:gap-5">
          <Show when={you()}>
            {(founder) => <YourTerms plan={plan()} founder={founder()} from={from()} />}
          </Show>
          <OtherTerms plan={plan()} you={you()} from={from()} />
          <Show when={props.invite.about}>
            <SectionCard title="About">
              <p class="break-words whitespace-pre-line text-text-muted">{props.invite.about}</p>
            </SectionCard>
          </Show>
        </div>
        {/* On a narrow screen it comes first, with what changed or what to do.
            Someone who only has to sign reads the terms; the bar has the button. */}
        <aside
          aria-label="Your signature"
          class={cn("min-w-0", state() !== "sign" && "max-lg:order-first")}
        >
          <Card class={sideCard}>
            <div class="flex flex-col gap-4 px-(--card-inset)">
              <Switch>
                <Match when={state() === "wait"}>
                  <Skeleton class="h-5 w-32 rounded-full" />
                  <Skeleton class="h-10 rounded-lg" />
                </Match>
                <Match when={state() === "none"}>
                  <Box title="Your signature">
                    <Show
                      when={you()}
                      fallback={
                        <>
                          Connect the wallet that <Mono>{from()}</Mono> added to see your part and
                          sign.
                        </>
                      }
                    >
                      {(founder) => (
                        <>
                          Connect the wallet <Mono>{shortenAddress(founder().address)}</Mono> to
                          sign. That is the one <Mono>{from()}</Mono> added.
                        </>
                      )}
                    </Show>
                  </Box>
                  <Button class="w-full" aria-haspopup="dialog" onClick={() => setConnecting(true)}>
                    Connect wallet
                  </Button>
                  <p class={smallPrint}>Signing is free and sends no transaction.</p>
                </Match>
                <Match when={state() === "issuer"}>
                  <Box title="This is your launch">
                    Your co-founders sign here. You see who has signed on the launch page.
                  </Box>
                  <Button href={paths.create()} class="w-full">
                    Go to your launch
                  </Button>
                </Match>
                <Match when={state() === "wrong"}>
                  <Box title="This wallet isn't invited">
                    You are connected with <Mono>{shortenAddress(wallet() ?? "")}</Mono>. Switch to
                    the account that <Mono>{from()}</Mono> added, or ask them to change the address.
                  </Box>
                </Match>
                <Match when={state() === "editing"}>
                  <Box title="The terms are being changed">
                    <Mono>{from()}</Mono> is working on them. Once they are sent again, you can sign
                    here.
                  </Box>
                  <OldSignature />
                </Match>
                <Match when={state() === "expired"}>
                  <Box title="The time to sign is over">
                    An invite counts for 7 days. Ask <Mono>{from()}</Mono> to send it again: the
                    link stays the same.
                  </Box>
                </Match>
                <Match when={state() === "done"}>
                  <Box
                    title={
                      <span class="flex items-center gap-2">
                        <Check aria-hidden="true" class="size-4 text-success" />
                        You signed
                      </span>
                    }
                  >
                    <Mono>{from()}</Mono>{" "}
                    {inviteStatus(props.invite) === "signed"
                      ? "can launch now."
                      : "can launch once the others have signed too."}{" "}
                    <Show when={(you()?.tokens ?? 0) > 0}>
                      Your tokens then arrive {(you()?.lockDays ?? 0) > 0 ? "locked " : ""}in your
                      wallet's name, and you find them in your portfolio.
                    </Show>
                  </Box>
                  <Button href={paths()} variant="secondary" class="w-full">
                    Go to Discover
                  </Button>
                  <Button
                    variant="link"
                    size="sm"
                    class="self-center"
                    aria-haspopup="dialog"
                    onClick={() => setTakingBack(true)}
                  >
                    Take back my signature
                  </Button>
                </Match>
                <Match when={canSign()}>
                  <Show
                    when={signedBefore(props.invite, wallet() ?? "")}
                    fallback={
                      <Box title="Your signature">
                        Signing says you agree to be a founder on these terms. It is free, sends no
                        transaction and moves no money.
                      </Box>
                    }
                  >
                    {(before) => (
                      <>
                        <Box title="The terms changed">
                          <Mono>{from()}</Mono> changed them after you signed. The new ones need a
                          new signature.
                        </Box>
                        <Changes before={before()} now={plan()} you={wallet() ?? ""} />
                        <OldSignature />
                      </>
                    )}
                  </Show>
                  <SignButton class="w-full max-lg:hidden" />
                  <p class={smallPrint}>
                    Counts until {formatDay(new Date(props.invite.deadline))}, for exactly these
                    terms: if any of them changes, you are asked again. Until the launch you can
                    take it back, for a small network fee.
                    <Show when={!oldUntil()}>
                      {" "}
                      Don't agree? Just close this page. Nothing launches without you.
                    </Show>
                  </p>
                  <Show when={invitesAreLocal}>
                    <p class={smallPrint}>
                      Signing isn't live yet: your wallet isn't asked, and the signature is only
                      noted in this browser.
                    </p>
                  </Show>
                </Match>
              </Switch>
            </div>
          </Card>
        </aside>
      </div>
      <Show when={canSign()}>
        <TradeBarFrame>
          <SignButton class="w-full" />
        </TradeBarFrame>
      </Show>
      <ConnectDialog
        open={connecting()}
        onOpenChange={setConnecting}
        finalFocus={() => title ?? null}
      />
      <TakeBackDialog
        open={takingBack()}
        onOpenChange={setTakingBack}
        takeBack={takeBack}
        finalFocus={() => title ?? null}
      />
    </>
  );
}

/** Outside the box, whose buttons go with the answer: in there it would go too, before it could fade out. */
function TakeBackDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Rejects when it didn't work, so the question stays open. */
  takeBack: () => Promise<void>;
  finalFocus: () => HTMLElement | null;
}) {
  return (
    <AlertDialog open={props.open} onOpenChange={props.onOpenChange}>
      <AlertDialogContent finalFocus={props.finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>Take back your signature?</AlertDialogTitle>
          <AlertDialogDescription>
            Everything you have signed as a co-founder stops counting, for every launch that hasn't
            happened yet. You can sign again after that. It is a transaction, so your wallet asks
            you and the network charges a small fee.
            <Show when={invitesAreLocal}>
              {" "}
              It isn't live yet: nothing is sent, and it is only noted for this launch, in this
              browser.
            </Show>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>Keep it</AlertDialogClose>
          <AlertDialogClose value="confirm" variant="danger" action={props.takeBack}>
            Take it back
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Box(props: { title: JSX.Element; children: JSX.Element }) {
  return (
    <div class="flex flex-col gap-2">
      <h2 class="text-base font-semibold">{props.title}</h2>
      <p class="text-text-muted">{props.children}</p>
    </div>
  );
}

const partOf = (plan: LaunchPlan, id: string) =>
  plan.parts.find((part) => part.id === id)?.points ?? 0;

/** What the reader gets: the reason they are here. */
function YourTerms(props: { plan: LaunchPlan; founder: PlanFounder; from: string }) {
  const part = () => partOf(props.plan, props.founder.id);
  return (
    <SectionCard title="What you get" class="border-accent-frame">
      <dl class="flex flex-col gap-3">
        <TermRow
          label="Tokens"
          sub={
            props.founder.tokens > 0 ? (
              <>
                {shareText(props.founder.tokens)} of the supply. <Mono>{props.from}</Mono> pays for
                them
              </>
            ) : undefined
          }
        >
          {props.founder.tokens > 0
            ? `${formatCount(props.founder.tokens)} ${props.plan.ticker}`
            : "None"}
        </TermRow>
        <Show when={props.founder.tokens > 0}>
          <TermRow
            label="Lock"
            sub={
              props.founder.lockDays > 0
                ? "From the launch. You can lengthen it, not shorten it"
                : undefined
            }
          >
            {lockText(props.founder)}
          </TermRow>
        </Show>
        <TermRow
          label="Trading fee"
          sub={
            part() > 0
              ? `Of every trade, paid in ${props.plan.pair}`
              : props.plan.parts.length === 0
                ? "No founder earns from trades. Their part goes into the pool"
                : undefined
          }
        >
          {part() > 0 ? partText(part()) : "None"}
        </TermRow>
      </dl>
    </SectionCard>
  );
}

function OtherTerms(props: { plan: LaunchPlan; you?: PlanFounder; from: string }) {
  const others = () => props.plan.founders.filter((founder) => founder.id !== props.you?.id);
  /** Wallets that get a part of the fee without being a founder. */
  const wallets = () =>
    props.plan.parts.filter(
      (part) => !props.plan.founders.some((founder) => founder.id === part.id),
    );
  const details = (founder: PlanFounder) => {
    const part = partOf(props.plan, founder.id);
    const lock = founder.tokens > 0 ? `lock: ${lockText(founder).toLowerCase()}` : undefined;
    return [part > 0 ? `${partText(part)} of every trade` : "No part of the trading fee", lock]
      .filter(Boolean)
      .join(", ");
  };
  return (
    <SectionCard title={props.you ? "The rest of the terms" : "The terms"}>
      <dl class="flex flex-col gap-3">
        <TermRow label="Token">
          {props.plan.name}, {props.plan.ticker}
        </TermRow>
        <TermRow label="Pair token">{props.plan.pair}</TermRow>
        <For each={others()} keyed={(founder) => founder.id}>
          {(founder) => (
            <TermRow
              label={
                <>
                  <Mono>{shortenAddress(founder().address)}</Mono>,{" "}
                  {founder().id === props.plan.founders[0].id ? "issuer" : "co-founder"}
                </>
              }
              sub={details(founder())}
            >
              {founder().tokens > 0 ? `${shareText(founder().tokens)} of the supply` : "No tokens"}
            </TermRow>
          )}
        </For>
        <TermRow label="Trading fee">{formatPercent(TRADING_FEE)} of every trade</TermRow>
        <TermRow label="Back into the pool">
          {props.plan.pool > 0 ? partText(props.plan.pool) : "None"}
        </TermRow>
        <For each={wallets()} keyed={(part) => part.id}>
          {(part) => (
            <TermRow label={<Mono>{shortenAddress(part().address)}</Mono>}>
              {partText(part().points)}
            </TermRow>
          )}
        </For>
        <TermRow label="Phosmo">{formatFee(PHOSMO_FEE)}</TermRow>
      </dl>
      <p class={smallPrint}>
        Picture, text and links aren't part of what you sign. <Mono>{props.from}</Mono> can change
        them.
      </p>
    </SectionCard>
  );
}

/** What is different from the terms the reader signed before, so nobody has to compare from memory. */
function Changes(props: { before: LaunchPlan; now: LaunchPlan; you: string }) {
  const list = () => {
    const { before, now } = props;
    const mine = (plan: LaunchPlan) =>
      plan.founders.find((founder) => same(founder.address, props.you));
    const text = (plan: LaunchPlan) => {
      const you = mine(plan);
      const others = plan.founders.filter((founder) => founder !== you);
      return {
        Name: plan.name,
        Ticker: plan.ticker,
        "Pair token": plan.pair,
        "Your share": you ? shareText(you.tokens) : "None",
        "Your lock": you ? lockText(you) : "None",
        "Your part of trades": you ? partText(partOf(plan, you.id)) : "None",
        "The other founders": others.map((founder) => shareText(founder.tokens)).join(", "),
        "Back into the pool": partText(plan.pool),
      };
    };
    const [old, next] = [text(before), text(now)];
    return Object.entries(next)
      .map(([label, value]) => ({ label, value, old: old[label as keyof typeof old] }))
      .filter((line) => line.value !== line.old);
  };
  return (
    <dl class="flex flex-col gap-2 rounded-lg bg-surface-2 px-3.5 py-3">
      <For
        each={list()}
        keyed={(line) => line.label}
        fallback={
          <div>
            <dt class="sr-only">What changed</dt>
            <dd class="text-text-muted">Another founder's or wallet's part. See the terms.</dd>
          </div>
        }
      >
        {(line) => (
          <TermRow
            label={line().label}
            sub={
              <>
                <span class="sr-only">Before: </span>
                <s>{line().old}</s>
              </>
            }
          >
            {line().value}
          </TermRow>
        )}
      </For>
    </dl>
  );
}

function CosignSkeleton() {
  return (
    <>
      <p role="status" class="sr-only">
        Loading the invite
      </p>
      <div aria-hidden="true" class="flex items-center gap-4">
        <Skeleton class="size-16 rounded-md md:size-20" />
        <div class="flex flex-col gap-3">
          <Skeleton class="h-3 w-48 rounded-full" />
          <Skeleton class="h-6 w-40 rounded-full" />
        </div>
      </div>
      <div
        aria-busy="true"
        class="grid gap-4 max-lg:pb-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6"
      >
        <div class="flex flex-col gap-4 md:gap-5">
          <Skeleton class="h-52 rounded-2xl" />
          <Skeleton class="h-72 rounded-2xl" />
        </div>
        <Skeleton class="h-52 rounded-2xl" />
      </div>
    </>
  );
}
