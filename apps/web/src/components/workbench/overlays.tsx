// Overlays demos for /dev/ui. Imported only by the dev-only workbench page, so
// production builds drop it with the page.

import Copy from "@lucide/solid/icons/copy";
import ExternalLink from "@lucide/solid/icons/external-link";
import Info from "@lucide/solid/icons/info";
import LogOut from "@lucide/solid/icons/log-out";
import Wallet from "@lucide/solid/icons/wallet";
import { createSignal, For } from "solid-js";

import { AmountInput } from "~/components/ui/amount-input";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "~/components/ui/drawer";
import { Field, FieldLabel } from "~/components/ui/field";
import { IconButton } from "~/components/ui/icon-button";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuItemIcon,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "~/components/ui/menu";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "~/components/ui/popover";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { toast } from "~/components/ui/toast";
import { SdkToaster, sdkToast } from "~/components/ui/toast-sdk";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";

import { Demo } from "./demo";

const wallets = ["MetaMask", "Rabby", "Phantom", "WalletConnect"];
const networks = ["Monad", "Ethereum", "Base", "Arbitrum"];
const sorts = [
  { value: "trending", label: "Trending" },
  { value: "newest", label: "Newest" },
  { value: "ending", label: "Ending soon" },
];
const score = [
  { label: "Liquidity locked", value: "40 / 40" },
  { label: "Team tokens vested", value: "25 / 30" },
  { label: "Contract verified", value: "20 / 20" },
  { label: "Holder spread", value: "3 / 10" },
];
const commits = [
  { who: "0x3a9…e1f0", amount: "250 MON", when: "2m ago" },
  { who: "0xb71…44c2", amount: "1,000 MON", when: "6m ago" },
  { who: "0x09d…a7b3", amount: "40 MON", when: "11m ago" },
  { who: "0xe52…0c9d", amount: "500 MON", when: "18m ago" },
  { who: "0x7f1…b2a8", amount: "75 MON", when: "25m ago" },
  { who: "0xc4e…19f6", amount: "2,500 MON", when: "31m ago" },
  { who: "0x5a0…d3e7", amount: "120 MON", when: "44m ago" },
  { who: "0x2be…8f01", amount: "300 MON", when: "52m ago" },
  { who: "0x91c…6a4d", amount: "60 MON", when: "1h ago" },
  { who: "0xd08…c5b2", amount: "900 MON", when: "1h ago" },
  { who: "0x6e3…07fa", amount: "15 MON", when: "2h ago" },
  { who: "0xa17…e94c", amount: "1,800 MON", when: "3h ago" },
];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const confirmTx = () => wait(2000).then(() => "0x8f2…c41d");

function DialogDemos() {
  return (
    <Demo
      title="Dialog"
      hint={
        'Escape, the X or a press outside closes it, and focus returns to the trigger. presentation="auto" makes it a sheet on a phone; "sheet" forces it.'
      }
    >
      <div class="flex flex-wrap gap-3">
        <Dialog>
          <DialogTrigger variant="primary">
            <Wallet aria-hidden="true" class="size-4" />
            Connect wallet
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Connect a wallet</DialogTitle>
              <DialogDescription>Phosmo never holds your funds.</DialogDescription>
            </DialogHeader>
            <div class="flex flex-col gap-2">
              <For each={wallets}>
                {(wallet) => (
                  <DialogClose variant="secondary" class="justify-start" value={wallet}>
                    <Wallet aria-hidden="true" class="size-5 text-text-muted" />
                    {wallet}
                  </DialogClose>
                )}
              </For>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog>
          <DialogTrigger>Commit</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Commit to Fernweh</DialogTitle>
              <DialogDescription>Refunded in full if the seed misses its target.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel>Amount</FieldLabel>
              <AmountInput symbol="MON" max="1250.5" />
            </Field>
            <DialogFooter>
              <DialogClose variant="ghost">Cancel</DialogClose>
              <DialogClose
                variant="primary"
                action={() =>
                  wait(1500).then(() => {
                    toast.success("Committed 100 MON", { description: "Fernweh · 42% funded" });
                  })
                }
              >
                Commit
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog presentation="sheet">
          <DialogTrigger>As a sheet</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Connect a wallet</DialogTitle>
              <DialogDescription>Swipe down or press outside to close.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose variant="primary">Done</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Demo>
  );
}

function DrawerDemos() {
  // ui-sdk's "auto" driver moves a bottom sheet by native scrolling on a
  // touch screen and with a spring otherwise; "pointer" always springs. The
  // switch compares them on a phone (docs/open-tasks.md, "Sheet drag").
  const [driver, setDriver] = createSignal<"auto" | "pointer">("auto");
  return (
    <Demo
      title="Drawer"
      hint="Drag it toward its edge, press outside or Escape to close. Snap points rest at a third, two thirds and full; the handle steps through them. The switch picks how bottom drawers follow a finger: auto (ui-sdk's default) scrolls natively on a touch screen, pointer always uses a spring. Dialog sheets always use auto."
    >
      <SegmentedControl
        aria-label="Bottom drawer driver"
        size="sm"
        value={driver()}
        onValueChange={(value) => value && setDriver(value as "auto" | "pointer")}
      >
        <SegmentedControlItem value="auto">auto driver</SegmentedControlItem>
        <SegmentedControlItem value="pointer">pointer driver</SegmentedControlItem>
      </SegmentedControl>
      <div class="flex flex-wrap gap-3">
        <Drawer driver={driver()}>
          <DrawerTrigger>Commit sheet</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Commit to Fernweh</DrawerTitle>
              <DrawerDescription>Refunded in full if the seed misses its target.</DrawerDescription>
            </DrawerHeader>
            <Field>
              <FieldLabel>Amount</FieldLabel>
              <AmountInput symbol="MON" max="1250.5" />
            </Field>
            <DrawerFooter>
              <DrawerClose variant="ghost">Cancel</DrawerClose>
              <DrawerClose variant="primary" action={() => wait(1500)}>
                Commit
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>

        <Drawer driver={driver()} snapPoints={[0.33, 0.66, 1]} expandOnScroll>
          <DrawerTrigger>Snap points</DrawerTrigger>
          <DrawerContent class="h-[85dvh]">
            <DrawerHandle />
            <DrawerHeader>
              <DrawerTitle>Recent commits</DrawerTitle>
              <DrawerDescription>Fernweh · 42% funded</DrawerDescription>
            </DrawerHeader>
            <ul class="-mx-(--drawer-inset) min-h-0 flex-1 overflow-y-auto overscroll-contain px-(--drawer-inset)">
              <For each={commits}>
                {(commit) => (
                  <li class="flex items-center justify-between gap-3 border-b border-border py-3 text-sm last:border-b-0">
                    <span class="font-mono">{commit.who}</span>
                    <span class="flex flex-col items-end">
                      <span class="font-medium tabular-nums">{commit.amount}</span>
                      <span class="text-xs text-text-muted">{commit.when}</span>
                    </span>
                  </li>
                )}
              </For>
            </ul>
          </DrawerContent>
        </Drawer>

        <Drawer side="right">
          <DrawerTrigger>From the right</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Filters</DrawerTitle>
              <DrawerDescription>Narrow down the seeds.</DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <DrawerClose variant="primary">Show 24 seeds</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>
    </Demo>
  );
}

function PopoverDemos() {
  return (
    <Demo title="Popover" hint="Opens on press, so touch works; Tab moves into it.">
      <div>
        <Popover>
          <PopoverTrigger variant="ghost" size="sm">
            Score 88
          </PopoverTrigger>
          <PopoverContent align="start">
            <PopoverTitle>Strong</PopoverTitle>
            <PopoverDescription>How this seed protects its backers.</PopoverDescription>
            <dl class="mt-1 flex flex-col gap-1.5 text-sm">
              <For each={score}>
                {(row) => (
                  <div class="flex justify-between gap-4">
                    <dt class="text-text-muted">{row.label}</dt>
                    <dd class="font-medium tabular-nums">{row.value}</dd>
                  </div>
                )}
              </For>
            </dl>
          </PopoverContent>
        </Popover>
      </div>
    </Demo>
  );
}

function TooltipDemos() {
  return (
    <Demo
      title="Tooltip"
      hint="Hover or Tab to a trigger. A tap never shows a tip, unless the trigger is toggleable: the info button, and Claim while it can't be used. Copy answers a tap with a toast instead."
    >
      <div class="flex flex-wrap items-center gap-3">
        <Tooltip>
          <TooltipTrigger
            onClick={() => {
              // No clipboard API off a secure origin, like the dev server on a phone.
              const copied = navigator.clipboard?.writeText("0x71c…9a2f") ?? Promise.reject();
              copied.then(
                () => toast("Address copied"),
                () => toast.error("Couldn't copy the address"),
              );
            }}
            render={(part) => (
              <IconButton {...part} label="Copy address" variant="ghost" size="sm">
                <Copy aria-hidden="true" />
              </IconButton>
            )}
          />
          <TooltipContent>Copy address</TooltipContent>
        </Tooltip>

        <span class="inline-flex items-center gap-1 text-sm text-text-muted">
          Score
          <Tooltip toggleable>
            <TooltipTrigger
              render={(part) => (
                <IconButton {...part} label="About the score" variant="ghost" size="sm">
                  <Info aria-hidden="true" />
                </IconButton>
              )}
            />
            <TooltipContent>How well a seed protects its backers, from 0 to 100.</TooltipContent>
          </Tooltip>
        </span>

        <Tooltip toggleable>
          <TooltipTrigger
            render={(part) => (
              // aria-disabled, not disabled: a disabled button swallows the
              // press that opens the tip. Claim's own action would check it.
              <Button {...part} variant="outline" aria-disabled="true">
                Claim
              </Button>
            )}
          />
          <TooltipContent side="right">Claiming opens when the seed launches</TooltipContent>
        </Tooltip>
      </div>
    </Demo>
  );
}

function MenuDemos() {
  const [shown, setShown] = createSignal(["Monad"]);
  const [sort, setSort] = createSignal("trending");
  return (
    <Demo
      title="Menu"
      hint='Arrow keys move, typing jumps to an item. Beside its trigger on a phone too; presentation="sheet" forces a sheet.'
    >
      <div class="flex flex-wrap gap-3">
        <Menu onAction={(value) => toast(`Chose ${value}`)}>
          <MenuTrigger variant="secondary">
            <Wallet aria-hidden="true" class="size-4" />
            <span class="font-mono">0x71c…9a2f</span>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem value="copy">
              <MenuItemIcon>
                <Copy />
              </MenuItemIcon>
              Copy address
            </MenuItem>
            <MenuItem value="explorer">
              <MenuItemIcon>
                <ExternalLink />
              </MenuItemIcon>
              View on explorer
            </MenuItem>
            <MenuSeparator />
            <MenuItem value="disconnect" destructive>
              <MenuItemIcon>
                <LogOut />
              </MenuItemIcon>
              Disconnect
            </MenuItem>
          </MenuContent>
        </Menu>

        <Menu>
          <MenuTrigger>Networks ({shown().length})</MenuTrigger>
          <MenuContent>
            <MenuGroup>
              <MenuLabel>Show seeds on</MenuLabel>
              <For each={networks}>
                {(network) => (
                  <MenuCheckboxItem
                    value={network}
                    checked={shown().includes(network)}
                    onCheckedChange={(checked) =>
                      setShown((list) =>
                        checked ? [...list, network] : list.filter((n) => n !== network),
                      )
                    }
                  >
                    {network}
                  </MenuCheckboxItem>
                )}
              </For>
            </MenuGroup>
            <MenuSeparator />
            <MenuRadioGroup value={sort()} onValueChange={setSort}>
              <MenuLabel>Sort by</MenuLabel>
              <For each={sorts}>
                {(option) => <MenuRadioItem value={option.value}>{option.label}</MenuRadioItem>}
              </For>
            </MenuRadioGroup>
          </MenuContent>
        </Menu>

        <Menu presentation="sheet">
          <MenuTrigger>As a sheet</MenuTrigger>
          <MenuContent>
            <MenuItem value="copy">Copy address</MenuItem>
            <MenuItem value="disconnect" destructive>
              Disconnect
            </MenuItem>
          </MenuContent>
        </Menu>

        <Select defaultValue="trending" presentation="sheet">
          <SelectTrigger aria-label="Sort seeds (sheet)" class="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <For each={sorts}>
              {(option) => <SelectItem value={option.value}>{option.label}</SelectItem>}
            </For>
          </SelectContent>
        </Select>
      </div>
    </Demo>
  );
}

// Both toasts take the same calls, apart from the action's handler name.
const toastSamples = [
  {
    label: "Default",
    show: () => toast("Seed saved as draft"),
    sdk: () => sdkToast("Seed saved as draft"),
  },
  {
    label: "Success",
    show: () => toast.success("Committed 100 MON", { description: "Fernweh · 42% funded" }),
    sdk: () => sdkToast.success("Committed 100 MON", { description: "Fernweh · 42% funded" }),
  },
  {
    label: "Error",
    show: () =>
      toast.error("Transaction failed", { description: "The wallet rejected the request." }),
    sdk: () =>
      sdkToast.error("Transaction failed", { description: "The wallet rejected the request." }),
  },
  {
    label: "Info",
    show: () => toast.info("A new seed launched on Monad"),
    sdk: () => sdkToast.info("A new seed launched on Monad"),
  },
  {
    label: "Warning",
    show: () => toast.warning("Wrong network"),
    sdk: () => sdkToast.warning("Wrong network"),
  },
  {
    label: "Transaction",
    show: () =>
      toast.promise(confirmTx, {
        loading: "Waiting for confirmation…",
        success: (hash) => ({
          message: "Transaction confirmed",
          description: hash,
          action: { label: "View", onClick: () => {} },
        }),
        error: "Transaction failed",
      }),
    sdk: () =>
      sdkToast.promise(confirmTx, {
        loading: "Waiting for confirmation…",
        success: (hash) => ({
          title: "Transaction confirmed",
          description: hash,
          action: { label: "View", onAction: () => {} },
        }),
        error: "Transaction failed",
      }),
  },
  {
    label: "With actions",
    show: () =>
      toast("Commitment withdrawn", {
        action: { label: "Undo", onClick: () => toast.success("Commitment restored") },
        cancel: { label: "Dismiss", onClick: () => {} },
      }),
    sdk: () =>
      sdkToast("Commitment withdrawn", {
        action: { label: "Undo", onAction: () => sdkToast.success("Commitment restored") },
        cancel: { label: "Dismiss" },
      }),
  },
];

function ToastDemos() {
  return (
    <>
      <Demo
        title="Toast (solid-sonner, the app's)"
        hint="Bottom right. Hover the stack to fan it out; swipe one away; Alt+T focuses it."
      >
        <div class="flex flex-wrap gap-3">
          <For each={toastSamples}>
            {(sample) => (
              <Button variant="outline" onClick={sample.show}>
                {sample.label}
              </Button>
            )}
          </For>
        </div>
      </Demo>
      <Demo
        title="Toast (ui-sdk, for comparison)"
        hint="Bottom left, only on this page. F6 focuses it."
      >
        <div class="flex flex-wrap gap-3">
          <For each={toastSamples}>
            {(sample) => (
              <Button variant="outline" onClick={sample.sdk}>
                {sample.label}
              </Button>
            )}
          </For>
        </div>
        <SdkToaster class="start-4 end-auto" />
      </Demo>
    </>
  );
}

export function Overlays() {
  return (
    <div class="flex flex-col gap-8">
      <DialogDemos />
      <DrawerDemos />
      <PopoverDemos />
      <TooltipDemos />
      <MenuDemos />
      <ToastDemos />
    </div>
  );
}
