import Copy from "@lucide/solid/icons/copy";
import LogOut from "@lucide/solid/icons/log-out";
import UserRound from "@lucide/solid/icons/user-round";
import Wallet from "@lucide/solid/icons/wallet";
import { Dynamic } from "@solidjs/web";
import { flush, Match, onSettled, Show, Switch } from "solid-js";

import { copyToClipboard, shortenAddress } from "~/components/ui/address";
import { Avatar } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuItemIcon,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
} from "~/components/ui/menu";
import { Skeleton } from "~/components/ui/skeleton";
import { networkInfo } from "~/lib/chains";
import { cn } from "~/lib/cn";
import { walletHref } from "~/lib/profile";
import { disconnectWallet, startWallet, type WalletConnection, walletState } from "~/lib/wallet";
import { paths } from "~/router";

import { barKey } from "./bar-key";
import { ConnectDialog, createConnectOpen } from "./connect-dialog";
import { useOriginState } from "./link-origin";

// The header's wallet button. Without a wallet it is Connect, which opens the
// connect dialog; with one it is the account, which opens its menu: the
// portfolio, the wallet's public page, copy the address, the network the
// wallet is on and Disconnect. The network is information only:
// Phosmo has no network switch (docs/design/app-structure.md, "Networks").
//
// Neutral, not primary: the header keeps the accent for Launch. After a page
// load a returning visitor sees a placeholder of the account's size until the
// wallet answers, on the server too (lib/wallet.ts).

export function WalletButton(props: { class?: string }) {
  const [open, setOpen] = createConnectOpen();
  const account = () => {
    const state = walletState();
    return state.status === "connected" ? state : undefined;
  };
  onSettled(() => startWallet());

  return (
    <>
      <Switch
        fallback={
          <Button
            data-wallet-button
            variant="secondary"
            size="sm"
            aria-label="Connect wallet"
            aria-haspopup="dialog"
            class={cn(barKey, props.class)}
            onClick={() => setOpen(true)}
          >
            Connect
          </Button>
        }
      >
        <Match when={walletState().status === "reconnecting"}>
          <Skeleton class={cn("h-8 rounded-lg", accountWidth, props.class)} />
        </Match>
        <Match when={account()}>
          {(connection) => <AccountMenu connection={connection()} class={props.class} />}
        </Match>
      </Switch>
      {/* By then the button may be the account's. */}
      <ConnectDialog open={open()} onOpenChange={setOpen} finalFocus="[data-wallet-button]" />
    </>
  );
}

// Fixed, so the placeholder and every account are the same width. On a phone
// it is the avatar alone: the header has no room for an address there.
const accountWidth = "w-8 min-[30rem]:w-34";

function AccountMenu(props: { connection: WalletConnection; class?: string }) {
  const network = () => networkInfo(props.connection.chainId);
  const origin = useOriginState();

  const onAction = (value: string) => {
    if (value === "copy") copyToClipboard(props.connection.address, "address");
    if (value === "disconnect") {
      disconnectWallet();
      // The menu's trigger is gone with the account: focus goes to Connect.
      flush();
      document.querySelector<HTMLElement>("[data-wallet-button]")?.focus();
    }
  };

  return (
    <Menu onAction={onAction}>
      <MenuTrigger
        render={(part) => (
          <Button
            {...part}
            data-wallet-button
            variant="secondary"
            size="sm"
            press="still"
            aria-label={`Wallet ${shortenAddress(props.connection.address)}`}
            class={cn(barKey, "px-0", accountWidth, props.class)}
          >
            <Avatar
              decorative
              look="shapes"
              size="sm"
              address={props.connection.address}
              class="size-5"
            />
            <span class="font-mono max-[30rem]:hidden">
              {shortenAddress(props.connection.address)}
            </span>
          </Button>
        )}
      />
      <MenuContent align="end" class="min-w-56">
        <MenuGroup>
          <MenuLabel class="flex flex-col gap-1 pb-2 font-normal">
            {/* On a wider screen the button right above says it. */}
            <span class="font-mono text-sm text-text min-[30rem]:hidden">
              {shortenAddress(props.connection.address)}
            </span>
            <span class="flex items-center gap-1">
              {props.connection.wallet.name} on{" "}
              <Show when={network().Icon}>
                {(Icon) => <Dynamic component={Icon()} class="size-3.5" />}
              </Show>
              {network().name}
            </span>
          </MenuLabel>
          <MenuItem value="portfolio" render={(part) => <a {...part} href={paths.portfolio()} />}>
            <MenuItemIcon>
              <Wallet />
            </MenuItemIcon>
            Portfolio
          </MenuItem>
          {/* Not preloaded: our server gets the address only from a click, as from
              anyone who opens this page (app-structure.md, "Wallet page"). */}
          <MenuItem
            value="profile"
            render={(part) => (
              <a
                {...part}
                href={walletHref(props.connection.address)}
                state={origin()}
                preload="false"
              />
            )}
          >
            <MenuItemIcon>
              <UserRound />
            </MenuItemIcon>
            Profile
          </MenuItem>
          <MenuItem value="copy">
            <MenuItemIcon>
              <Copy />
            </MenuItemIcon>
            Copy address
          </MenuItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem value="disconnect" destructive>
          <MenuItemIcon>
            <LogOut />
          </MenuItemIcon>
          Disconnect
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
