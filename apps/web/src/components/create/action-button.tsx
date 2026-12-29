import Copy from "@lucide/solid/icons/copy";
import Rocket from "@lucide/solid/icons/rocket";
import { Match, Switch } from "solid-js";

import { ConnectDialog } from "~/components/app/connect-dialog";
import { copyToClipboard, shortenAddress } from "~/components/ui/address";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { networkInfo } from "~/lib/chains";
import { walletState } from "~/lib/wallet";

import { type LaunchAction, launchNetwork, useLaunchForm } from "./create-state";

// The page's one main button. It always does the next thing that is needed:
// connect, switch the network, ask the co-founders, copy their link, launch.
// It stands beside the form on a wide screen and in the bar on a narrow one.
// To copy the co-founders' link it stands beside that link instead: under
// "You pay" it would look like a step of paying.

const marked = "[data-create-action]";

export function ActionButton(props: {
  /** For the bar, which has room for two words. */
  compact?: boolean;
  class?: string;
}) {
  const form = useLaunchForm();
  const copyLink = () => copyToClipboard(form.inviteLink(), "link");
  /** A promise keeps the button busy until it settles. */
  const press = (): Promise<void> | void => {
    switch (form.action()) {
      case "connect":
        form.setConnecting(true);
        return;
      case "switch":
        return form.switchToLaunchNetwork();
      case "copy":
        copyLink();
        return;
      case "renew":
        return form.renew().then((renewed) => {
          if (renewed) copyLink();
        });
      case "ask":
      case "launch":
        form.review();
        return;
      default:
    }
  };
  return (
    <Button
      data-create-action
      aria-haspopup={["connect", "ask", "launch"].includes(form.action()) ? "dialog" : undefined}
      loading={form.action() === "wait"}
      disabled={form.action() === "short"}
      focusableWhenDisabled
      class={props.class}
      onClick={press}
    >
      <Switch
        fallback={
          <>
            <Rocket aria-hidden="true" class="size-4" />
            Launch
          </>
        }
      >
        <Match when={form.action() === "connect"}>Connect wallet</Match>
        <Match when={form.action() === "switch"}>Switch to {launchNetwork.name}</Match>
        <Match when={form.action() === "short"}>Not enough {form.short()}</Match>
        <Match when={form.action() === "ask"}>
          {props.compact ? "Ask to sign" : "Ask for signatures"}
        </Match>
        <Match when={form.action() === "copy"}>
          <Copy aria-hidden="true" class="size-4" />
          Copy link
        </Match>
        <Match when={form.action() === "renew"}>
          <Copy aria-hidden="true" class="size-4" />
          Copy new link
        </Match>
      </Switch>
    </Button>
  );
}

/** Why the button isn't Launch yet, under it. */
function ActionNote() {
  const form = useLaunchForm();
  const walletOn = () => {
    const wallet = walletState();
    return wallet.status === "connected" ? networkInfo(wallet.chainId).name : "";
  };
  return (
    <Switch>
      <Match when={form.action() === "switch"}>
        <p class="text-text-muted">
          Your wallet is on {walletOn()}. Phosmo launches on {launchNetwork.name}.
        </p>
      </Match>
      <Match when={form.action() === "ask"}>
        <SignedFirst />
      </Match>
      <Match
        when={form.action() === "launch" && form.plan().pair === "USDC" && form.cost().tokens > 0n}
      >
        <p class="text-text-muted">
          Your wallet asks twice: first to allow the USDC, then to launch.
        </p>
      </Match>
    </Switch>
  );
}

function SignedFirst() {
  const form = useLaunchForm();
  return (
    <p class="text-text-muted">
      You can launch once {form.coFounders() === 1 ? "your co-founder has" : "they have all"}{" "}
      signed.
    </p>
  );
}

/** The next step is to send the co-founders their link. */
const sendsLink = (action: LaunchAction) => action === "copy" || action === "renew";

/** In the button's place while a wallet is connected that can't use the signatures. */
function OtherAccount() {
  const form = useLaunchForm();
  const issuer = () => form.plan().founders[0].address;
  return (
    <Alert>
      <AlertTitle>Another account is connected</AlertTitle>
      <AlertDescription>
        The signatures are for a launch by{" "}
        <span class="font-mono text-text">{shortenAddress(issuer())}</span>. Switch to it in your
        wallet to launch.
      </AlertDescription>
    </Alert>
  );
}

/** Opened by the button; once a wallet has connected, focus is back on it. */
export function CreateConnectDialog() {
  const form = useLaunchForm();
  return (
    <ConnectDialog
      open={form.connecting()}
      onOpenChange={form.setConnecting}
      finalFocus={() =>
        // The one of the two that shows.
        [...document.querySelectorAll<HTMLElement>(marked)].find((el) => el.offsetParent) ?? null
      }
    />
  );
}

/** The button, or what stands in for it. */
export function ActionPlace() {
  const form = useLaunchForm();
  return (
    <Switch
      fallback={
        <>
          <ActionButton class="w-full max-lg:hidden" />
          <ActionNote />
        </>
      }
    >
      <Match when={form.action() === "other"}>
        <OtherAccount />
      </Match>
      <Match when={sendsLink(form.action())}>
        <SignedFirst />
      </Match>
    </Switch>
  );
}
