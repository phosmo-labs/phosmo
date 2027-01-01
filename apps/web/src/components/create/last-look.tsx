import Check from "@lucide/solid/icons/check";
import CircleX from "@lucide/solid/icons/circle-x";
import Info from "@lucide/solid/icons/info";
import Rocket from "@lucide/solid/icons/rocket";
import type { JSX } from "@solidjs/web";
import { Match, Show, Switch } from "solid-js";

import { TextLink } from "~/components/app/info-page";
import { Address } from "~/components/ui/address";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog";
import { Spinner } from "~/components/ui/spinner";
import { transactionOnExplorer } from "~/lib/chains";
import { cn } from "~/lib/cn";
import { dollars } from "~/lib/launch-plan";
import { paths } from "~/router";

import { useLaunchForm } from "./create-state";
import { PlanPicture, TermsInShort } from "./plan-terms";
import { CostRows, NotLiveNote } from "./summary";
import { aboutDollars, coFoundersText, moneyText } from "./words";

// The last look before the wallet opens, since a wallet shows none of this in
// plain words and none of it can be changed later. With co-founders who
// haven't signed it ends in a link for them instead. While the wallet asks
// and the launch runs, the same dialog says where it is.

export function LastLook() {
  const form = useLaunchForm();
  return (
    <Dialog open={form.reviewing()} onOpenChange={(open) => form.setReviewing(open)}>
      <DialogContent class="text-sm [--dialog-gap:--spacing(5)]">
        <Show when={form.sending()} fallback={<Review />}>
          {(sending) => <Sending tx={sending().tx} />}
        </Show>
      </DialogContent>
    </Dialog>
  );
}

function Head(props: { title: JSX.Element; children: JSX.Element }) {
  const form = useLaunchForm();
  return (
    <div class="flex items-center gap-3.5 pr-(--dialog-close-room) in-sheet:items-start">
      <PlanPicture plan={form.plan()} picture={form.picture()} size="md" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <DialogTitle class="break-words">{props.title}</DialogTitle>
        <DialogDescription>{props.children}</DialogDescription>
      </div>
    </div>
  );
}

function Review() {
  const form = useLaunchForm();
  const plan = () => form.plan();
  const asks = () => form.action() === "ask";
  return (
    <>
      <Head
        title={
          <Switch fallback={`Launch ${plan().name}?`}>
            <Match when={asks()}>Ask {coFoundersText(form.coFounders())} to sign?</Match>
            <Match when={form.setback() === "failed"}>{plan().name} didn't launch</Match>
          </Switch>
        }
      >
        {asks() ? `${plan().name}, ` : ""}
        {plan().ticker}, trades against {plan().pair}
      </Head>
      <Switch>
        <Match when={form.setback() === "failed"}>
          <Alert variant="danger" announce>
            <CircleX aria-hidden="true" />
            <AlertTitle>No token was created</AlertTitle>
            <AlertDescription>
              Only the network fee is gone. The rest of your money is still in your wallet.
            </AlertDescription>
          </Alert>
        </Match>
        <Match when={form.setback() === "terms-changed"}>
          <Alert variant="accent" announce>
            <Info aria-hidden="true" />
            <AlertTitle>The starting price was updated</AlertTitle>
            <AlertDescription>
              The token now starts at {moneyText(form.terms().startCap[plan().pair], plan().pair)},{" "}
              {aboutDollars(
                dollars(form.terms().startCap[plan().pair], plan().pair, form.terms().monPrice),
              )}
              . These are the new amounts.
            </AlertDescription>
          </Alert>
        </Match>
      </Switch>
      <div class="flex flex-col gap-2.5">
        <h3 class="font-medium">Final once it launches</h3>
        <TermsInShort plan={plan()} />
      </div>
      <div class="border-t border-border" />
      <CostRows />
      <div class="flex flex-col gap-2">
        <Show
          when={asks()}
          fallback={
            <Button class="w-full" onClick={() => void form.launch()}>
              <Show when={form.setback() !== "failed"} fallback="Try again">
                <Rocket aria-hidden="true" class="size-4" />
                Launch
              </Show>
            </Button>
          }
        >
          <Button class="w-full" onClick={() => form.askToSign()}>
            Get the link
          </Button>
        </Show>
        <DialogClose variant="ghost" class="w-full">
          Back
        </DialogClose>
      </div>
      <Show
        when={asks()}
        fallback={
          <div class="flex flex-col gap-1.5 text-xs">
            <NotLiveNote />
            <div class="text-text-muted">
              By launching you accept the{" "}
              <TextLink href={paths.terms()} newTab class="text-xs">
                risks and terms
              </TextLink>
              .
            </div>
          </div>
        }
      >
        <p class="text-xs text-text-muted">
          {form.coFounders() === 1 ? "Your co-founder has" : "They all have"} to agree to all of
          this first. Nothing is paid yet.
        </p>
      </Show>
    </>
  );
}

function Sending(props: { tx?: string }) {
  const form = useLaunchForm();
  const pays = () => {
    const { MON, USDC } = form.cost().total;
    const total =
      USDC > 0n ? `${moneyText(USDC, "USDC")} and ${moneyText(MON, "MON")}` : moneyText(MON, "MON");
    return `${total}, ${aboutDollars(form.cost().worth)}`;
  };
  return (
    <>
      <Head title={`Launching ${form.plan().name}`}>
        {props.tx
          ? "You can close this window, the launch goes on"
          : "Nothing is sent before you confirm"}
      </Head>
      <ol role="status" class="flex flex-col gap-4">
        <Stage state={props.tx ? "done" : "now"} title="Confirm in your wallet">
          {props.tx ? undefined : pays()}
        </Stage>
        <Stage state={props.tx ? "now" : "next"} title="Create the token and open its pool">
          {props.tx ? "Usually a few seconds" : undefined}
        </Stage>
      </ol>
      <Show
        when={props.tx}
        fallback={
          <DialogClose variant="secondary" class="w-full">
            Cancel
          </DialogClose>
        }
      >
        {(tx) => (
          <p class="text-text-muted">
            Transaction{" "}
            <Address
              value={tx()}
              kind="transaction"
              copyable={false}
              size="inherit"
              explorer={transactionOnExplorer("monad", tx())}
            />
          </p>
        )}
      </Show>
    </>
  );
}

function Stage(props: { state: "done" | "now" | "next"; title: string; children: JSX.Element }) {
  return (
    <li class="flex gap-3" aria-current={props.state === "now" ? "step" : undefined}>
      <span aria-hidden="true" class="flex size-5 shrink-0 items-center justify-center">
        <Switch fallback={<span class="size-2 rounded-full bg-border-strong" />}>
          <Match when={props.state === "done"}>
            <Check class="size-4 text-success" />
          </Match>
          <Match when={props.state === "now"}>
            <Spinner aria-hidden="true" class="text-accent-text" />
          </Match>
        </Switch>
      </span>
      <span>
        <span class={cn("block font-medium", props.state === "next" && "text-text-muted")}>
          {props.title}
        </span>
        <span class="block text-text-muted">{props.children}</span>
      </span>
    </li>
  );
}
