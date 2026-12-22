// Screenshots of the core components in both themes, compared with the same
// ones taken from another commit on the same machine (apps/web/AGENTS.md,
// Tests). Keep the set small: what a stray token or class change would show in.

import CircleAlert from "@lucide/solid/icons/circle-exclamation-point";
import Clock from "@lucide/solid/icons/clock";
import Copy from "@lucide/solid/icons/copy";
import { render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { Address } from "./address";
import { Alert, AlertDescription, AlertTitle } from "./alert";
import { Amount } from "./amount";
import { AmountInput } from "./amount-input";
import { Avatar } from "./avatar";
import { Badge } from "./badge";
import { overlay, poll, settled } from "./browser-testing";
import { Button, type ButtonSize, type ButtonVariant } from "./button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";
import { Checkbox } from "./checkbox";
import { Countdown } from "./countdown";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerFooter, DrawerTitle } from "./drawer";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field";
import { IconButton } from "./icon-button";
import { Input } from "./input";
import { Label } from "./label";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuGroup,
  MenuSeparator,
  MenuTrigger,
} from "./menu";
import { Price, PriceChange } from "./price";
import { Progress, ProgressLabel, ProgressValue } from "./progress";
import { Radio, RadioGroup } from "./radio-group";
import { ScoreBar } from "./score-bar";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control";
import { Switch } from "./switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";
import { Tabs, TabsList, TabsTab } from "./tabs";
import { TimeAgo } from "./time-ago";
import { Toggle } from "./toggle";

const now = Date.UTC(2026, 0, 15, 12);
const variants: ButtonVariant[] = [
  "primary",
  "secondary",
  "tinted",
  "outline",
  "ghost",
  "danger",
  "link",
];
const sizes: ButtonSize[] = ["sm", "md", "lg"];
const wallets = [
  "0x71c4b2e19f3a8d0c6e55a2b9d1f04e7c3a9a2f00",
  "0x3a9be1f0c27d84a5f6e3b0c9d12e7a4f58b1e1f0",
  "0xb71c44c2a9e0d35f81b6c2e7a09d4f3c5e8b44c2",
];
const mon = (amount: number) => BigInt(amount) * 10n ** 18n;

const scenes: Record<string, () => JSX.Element> = {
  buttons: () => (
    <>
      <For each={variants}>
        {(variant) => (
          <div class="flex items-center gap-3">
            <For each={sizes}>
              {(size) => (
                <Button variant={variant} size={size}>
                  Commit
                </Button>
              )}
            </For>
            <Button variant={variant} disabled>
              Disabled
            </Button>
          </div>
        )}
      </For>
      <div class="flex items-center gap-3">
        <IconButton label="Copy" variant="secondary">
          <Copy />
        </IconButton>
        <Toggle>Watch</Toggle>
        <Toggle defaultPressed>Watching</Toggle>
      </div>
    </>
  ),
  fields: () => (
    <div class="grid grid-cols-2 gap-6">
      <Field>
        <FieldLabel>Token name</FieldLabel>
        <Input placeholder="Glowcap" />
        <FieldDescription>Shown on the card.</FieldDescription>
      </Field>
      <Field invalid>
        <FieldLabel>Website</FieldLabel>
        <Input defaultValue="glowcap" />
        <FieldError match>Enter a full address.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Amount</FieldLabel>
        <AmountInput defaultValue="25.5" max="1250.5" symbol="MON" decimals={18} />
      </Field>
      <Field disabled>
        <FieldLabel>Chain</FieldLabel>
        <Input defaultValue="Monad" />
      </Field>
      <div class="flex flex-col gap-3">
        <Label>
          <Checkbox defaultChecked />
          Checked
        </Label>
        <Label>
          <Checkbox />
          Unchecked
        </Label>
        <RadioGroup defaultValue="public" aria-label="Visibility">
          <Label>
            <Radio value="public" />
            Public
          </Label>
          <Label>
            <Radio value="unlisted" />
            Unlisted
          </Label>
        </RadioGroup>
      </div>
      <div class="flex flex-col items-start gap-3">
        <Switch defaultChecked aria-label="On" />
        <Switch aria-label="Off" />
        <SegmentedControl aria-label="Status" defaultValue="Live">
          <SegmentedControlItem value="All">All</SegmentedControlItem>
          <SegmentedControlItem value="Live">Live</SegmentedControlItem>
        </SegmentedControl>
        <Tabs defaultValue="holders">
          <TabsList aria-label="Token">
            <TabsTab value="holders">Holders</TabsTab>
            <TabsTab value="trades">Trades</TabsTab>
          </TabsList>
        </Tabs>
      </div>
    </div>
  ),
  data: () => (
    <>
      <div class="flex items-center gap-2">
        <Badge>Upcoming</Badge>
        <Badge variant="accent">
          <Clock />
          Live
        </Badge>
        <Badge variant="success">Launched</Badge>
        <Badge variant="danger">Failed</Badge>
        <Badge variant="outline">Refund only</Badge>
        <Countdown to={now + 26 * 3_600_000} />
      </div>
      <Progress value={4200} max={10_000}>
        <ProgressLabel>Raised</ProgressLabel>
        <ProgressValue>4,200 / 10,000 MON</ProgressValue>
      </Progress>
      <For each={[28, 57, 86]}>{(score) => <ScoreBar value={score} showLevel />}</For>
      <div class="flex items-center gap-4 text-sm">
        <Price value="0.000042137" symbol="MON" />
        <PriceChange value={0.124} />
        <PriceChange value={-0.031} />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Holder</TableHead>
            <TableHead numeric>Amount</TableHead>
            <TableHead numeric>When</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <For each={wallets}>
            {(address, i) => (
              <TableRow>
                <TableCell>
                  <span class="flex items-center gap-2">
                    <Avatar size="sm" address={address} decorative />
                    <Address value={address} copyable={false} />
                  </span>
                </TableCell>
                <TableCell numeric>
                  <Amount value={mon(250 * (i() + 1))} symbol="MON" />
                </TableCell>
                <TableCell numeric>
                  <TimeAgo from={now - (i() + 1) * 7 * 60_000} />
                </TableCell>
              </TableRow>
            )}
          </For>
        </TableBody>
      </Table>
    </>
  ),
  surfaces: () => (
    <>
      <Card class="w-80">
        <CardHeader>
          <CardTitle>Glowcap</CardTitle>
          <CardDescription>$GLOW · by @mira</CardDescription>
        </CardHeader>
        <CardContent>412 / 500 MON</CardContent>
        <CardFooter>
          <Button size="sm">Commit</Button>
        </CardFooter>
      </Card>
      <Alert>
        <AlertTitle>Commitments lock at go-live</AlertTitle>
        <AlertDescription>You can withdraw until the presale starts.</AlertDescription>
      </Alert>
      <Alert variant="danger">
        <CircleAlert />
        <AlertTitle>This seed failed</AlertTitle>
        <AlertDescription>Your 25 MON can be refunded.</AlertDescription>
      </Alert>
    </>
  ),
  dialog: () => (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Commit to Glowcap</DialogTitle>
          <DialogDescription>Refunded in full if it misses its target.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose variant="primary">Confirm</DialogClose>
          <DialogClose variant="ghost">Cancel</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  menu: () => (
    <Menu defaultOpen>
      <MenuTrigger class="self-start">Wallet</MenuTrigger>
      <MenuContent aria-label="Wallet">
        <MenuItem value="copy">Copy address</MenuItem>
        <MenuGroup>
          <MenuLabel>Networks</MenuLabel>
          <MenuCheckboxItem value="monad" checked>
            Monad
          </MenuCheckboxItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem value="disconnect" destructive>
          Disconnect
        </MenuItem>
      </MenuContent>
    </Menu>
  ),
  drawer: () => (
    <Drawer defaultOpen>
      <DrawerContent>
        <DrawerTitle>Commit to Glowcap</DrawerTitle>
        <DrawerFooter>
          <DrawerClose variant="primary">Confirm</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
};

const root = document.documentElement;

beforeEach(async () => {
  // Only the clock is fixed: the overlays still need their timers.
  vi.useFakeTimers({ toFake: ["Date"], now });
  await Promise.all(
    ["400 1em 'Phosmo Sans'", "400 1em 'Commit Mono'", "500 1em 'Commit Mono'"].map((font) =>
      document.fonts.load(font),
    ),
  );
});

afterEach(() => {
  vi.useRealTimers();
  delete root.dataset.theme;
});

const cases = Object.keys(scenes).flatMap((name) => [
  { name, theme: "light" },
  { name, theme: "dark" },
]);

test.each(cases)("$name, $theme", async ({ name, theme }) => {
  // On <html>, as in the app, so the page behind an overlay switches too.
  root.dataset.theme = theme;
  render(() => (
    <main data-testid="scene" class="flex min-h-[600px] flex-col gap-4 bg-bg p-6">
      {scenes[name]()}
    </main>
  ));
  if (["dialog", "menu", "drawer"].includes(name)) {
    await poll(overlay).toBeVisible();
    await settled(overlay()!);
  }
  await expect(screen.getByTestId("scene")).toMatchScreenshot(`${name}-${theme}`);
});
