import ArrowUpRight from "@lucide/solid/icons/arrow-up-right";
import Wallet from "@lucide/solid/icons/wallet";
import { Dynamic, isServer, type JSX } from "@solidjs/web";
import {
  type ComponentProps,
  createMemo,
  createSignal,
  For,
  Match,
  onSettled,
  Show,
  Switch,
} from "solid-js";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Skeleton } from "~/components/ui/skeleton";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/cn";
import {
  type ConnectResult,
  connectWallet,
  findWallets,
  installedWallets,
  isWalletConnected,
  type WalletOption,
} from "~/lib/wallet";
import { WalletMetaMask, WalletRabby, type Web3Icon } from "~/lib/web3-icons";

// The connect dialog: the wallets installed in this browser, or where to get
// one. Picking a wallet hands over to it, so the dialog only says what is
// going on: waiting for an answer, declined, already asking, or failed. Every
// one of those leaves the list usable. It closes once a wallet connects
// (createConnectOpen). The header and the trade box each have their own.

/** Wallets with a logo of ours and their site; both support Monad (docs.monad.xyz). */
const suggested: { id: string; name: string; href: string; Icon: Web3Icon<"background"> }[] = [
  {
    id: "io.metamask",
    name: "MetaMask",
    href: "https://metamask.io/download",
    Icon: WalletMetaMask,
  },
  { id: "io.rabby", name: "Rabby", href: "https://rabby.io", Icon: WalletRabby },
];

type Attempt = { wallet: WalletOption; status: "waiting" | Exclude<ConnectResult, "connected"> };

const messages = {
  waiting: (name) => `Confirm in ${name} to connect.`,
  rejected: (name) => `You declined in ${name}. Pick a wallet to try again.`,
  busy: (name) => `${name} already has a request open. Open ${name} to answer it.`,
  failed: (name) => `${name} couldn't connect. Try again, or unlock it first.`,
} satisfies Record<Attempt["status"], (name: string) => string>;

/**
 * Whether a connect dialog is open: closed again whenever a wallet connects
 * or goes, from the wallet's side too.
 */
export function createConnectOpen() {
  const connected = createMemo(() => isWalletConnected());
  return createSignal(() => {
    connected();
    return false;
  });
}

type ConnectDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Where focus goes as it closes. Name it: the button that opened the dialog
   * may have become something else by then, and Safari doesn't focus a pressed one.
   */
  finalFocus: ComponentProps<typeof DialogContent>["finalFocus"];
};

export function ConnectDialog(props: ConnectDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={(open) => props.onOpenChange(open)}>
      {/* In <body>, not in place: the token page hides its trade column on a
          narrow window, and a dialog in there would go with it while the page
          stays locked (a tablet turned upright). */}
      <DialogContent container={isServer ? undefined : document.body} finalFocus={props.finalFocus}>
        <DialogHeader>
          <DialogTitle>Connect a wallet</DialogTitle>
          <DialogDescription>
            Phosmo sees your address, and nothing moves unless you approve it in your wallet.
          </DialogDescription>
        </DialogHeader>
        <Wallets />
      </DialogContent>
    </Dialog>
  );
}

// Mounts with the open dialog, so each opening starts without old messages.
function Wallets() {
  const [attempt, setAttempt] = createSignal<Attempt | null>(null);
  const [unavailable, setUnavailable] = createSignal(false);

  const look = () => {
    setUnavailable(false);
    findWallets().catch(() => setUnavailable(true));
  };
  onSettled(() => {
    look();
  });

  const pick = async (wallet: WalletOption) => {
    setAttempt({ wallet, status: "waiting" });
    const status = await connectWallet(wallet.uid);
    // A wallet picked since then has the floor.
    setAttempt((current) => {
      if (current?.wallet.uid !== wallet.uid) return current;
      return status === "connected" ? null : { wallet, status };
    });
  };
  const waitingFor = (wallet: WalletOption) => {
    const current = attempt();
    return current?.status === "waiting" && current.wallet.uid === wallet.uid;
  };
  const message = () => {
    const current = attempt();
    return current ? messages[current.status](current.wallet.name) : "";
  };

  return (
    <Switch>
      <Match when={unavailable()}>
        <div class="flex flex-col items-start gap-3">
          <p role="alert" class="text-sm text-danger-text">
            Couldn't look for wallets. Check your connection and try again.
          </p>
          <Button variant="secondary" size="sm" class="shadow-xs" onClick={look}>
            Try again
          </Button>
        </div>
      </Match>
      <Match when={!installedWallets()}>
        <div class="flex flex-col gap-2">
          <Skeleton class="h-12 rounded-lg" />
          <Skeleton class="h-12 rounded-lg" />
        </div>
      </Match>
      <Match when={installedWallets()?.length === 0}>
        <NoWallets />
      </Match>
      <Match when={installedWallets()}>
        {(wallets) => (
          <div class="flex flex-col gap-3">
            <ul class="flex flex-col gap-2">
              <For each={wallets()} keyed={(wallet) => wallet.uid}>
                {(wallet) => (
                  <li>
                    <WalletRow
                      onClick={() => void pick(wallet())}
                      logo={<WalletLogo wallet={wallet()} />}
                      name={wallet().name}
                      end={
                        <Show when={waitingFor(wallet())}>
                          <Spinner aria-hidden="true" class="size-4 text-text-muted" />
                        </Show>
                      }
                    />
                  </li>
                )}
              </For>
            </ul>
            {/* Always there, so screen readers hear each message; its line is
                kept free, so the dialog doesn't grow with the first one. */}
            <p role="status" class="min-h-5 text-sm text-text-muted">
              {message()}
            </p>
          </div>
        )}
      </Match>
    </Switch>
  );
}

function NoWallets() {
  return (
    <div class="flex flex-col gap-3">
      <p class="text-sm">No wallet found in this browser. Get one that supports Monad:</p>
      <ul class="flex flex-col gap-2">
        <For each={suggested}>
          {(wallet) => (
            <li>
              <WalletRow
                href={wallet.href}
                logo={<wallet.Icon variant="background" class={logoClass} />}
                name={wallet.name}
                end={
                  <>
                    <span class="sr-only">(opens in a new tab)</span>
                    <ArrowUpRight aria-hidden="true" class="size-4 text-text-muted" />
                  </>
                }
              />
            </li>
          )}
        </For>
      </ul>
      <p class="text-sm text-text-muted">
        <span class="pointer-coarse:hidden">Reload this page once it's installed.</span>
        <span class="pointer-fine:hidden">Then open Phosmo in the wallet app's own browser.</span>
      </p>
    </div>
  );
}

function WalletRow(props: {
  logo: JSX.Element;
  name: string;
  end: JSX.Element;
  /** A link to the wallet's site, in a new tab, instead of a button. */
  href?: string;
  onClick?: () => void;
}) {
  return (
    <Button
      variant="secondary"
      href={props.href}
      onClick={props.onClick}
      class="h-12 w-full px-3 shadow-xs [&>span]:w-full [&>span]:gap-3"
      {...(props.href ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {props.logo}
      <span class="min-w-0 flex-1 truncate text-start">{props.name}</span>
      {props.end}
    </Button>
  );
}

const logoClass = "size-7 rounded-md";

/** A wallet's logo: ours where there is one, else the icon it announces. */
function WalletLogo(props: { wallet: WalletOption; class?: string }) {
  const ours = () => suggested.find((known) => known.id === props.wallet.id)?.Icon;
  return (
    <Switch
      fallback={
        <span
          class={cn(
            "inline-flex items-center justify-center bg-surface-active",
            logoClass,
            props.class,
          )}
        >
          <Wallet aria-hidden="true" class="size-4 text-text-muted" />
        </span>
      }
    >
      <Match when={ours()}>
        {(Logo) => (
          <Dynamic component={Logo()} variant="background" class={cn(logoClass, props.class)} />
        )}
      </Match>
      {/* An <img> never runs a script inside an SVG. */}
      <Match when={props.wallet.icon}>
        <img
          src={props.wallet.icon}
          alt=""
          class={cn("shrink-0 object-contain", logoClass, props.class)}
        />
      </Match>
    </Switch>
  );
}
