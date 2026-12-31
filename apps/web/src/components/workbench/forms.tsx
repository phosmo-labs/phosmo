// Forms demos for /dev/ui. Imported only by the dev-only workbench page, so
// production builds drop it with the page.

import AtSign from "@lucide/solid/icons/at-sign";
import Bookmark from "@lucide/solid/icons/bookmark";
import Clock from "@lucide/solid/icons/clock";
import ImagePlus from "@lucide/solid/icons/image-plus";
import LayoutGrid from "@lucide/solid/icons/layout-grid";
import List from "@lucide/solid/icons/list";
import Pin from "@lucide/solid/icons/pin";
import Search from "@lucide/solid/icons/search";
import Star from "@lucide/solid/icons/star";
import Wallet from "@lucide/solid/icons/wallet";
import { createSignal, For } from "solid-js";

import { AmountInput } from "~/components/ui/amount-input";
import { Button } from "~/components/ui/button";
import { Checkbox, CheckboxGroup } from "~/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "~/components/ui/field";
import { FileInput, FileInputDropzone, FileInputTrigger } from "~/components/ui/file-input";
import { Input, InputClear, InputGroup, InputGroupText } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { NumberStepper } from "~/components/ui/number-stepper";
import { Radio, RadioGroup } from "~/components/ui/radio-group";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { Textarea } from "~/components/ui/textarea";
import { Toggle, ToggleGroup, ToggleIcon } from "~/components/ui/toggle";

import { Demo } from "./demo";

const sorts = [
  { value: "trending", label: "Trending" },
  { value: "newest", label: "Newest" },
  { value: "ending", label: "Ending soon" },
  { value: "raised", label: "Most raised" },
];
const fileInputs: { label: string; invalid?: "true"; disabled?: boolean }[] = [
  { label: "Add picture" },
  { label: "Invalid", invalid: "true" },
  { label: "Disabled", disabled: true },
];
const launchTypes = [
  {
    value: "presale",
    label: "Presale",
    description: "Backers commit MON until the target or the deadline.",
  },
  {
    value: "quick",
    label: "Quick launch",
    description: "Trading opens right away on a bonding curve.",
  },
];
const statuses = ["All", "Live", "Upcoming", "Launched"];
const balance = "1250.5";
const splits = [
  { value: "25", label: "25%" },
  { value: "50", label: "50%" },
  { value: "75", label: "75%" },
  { value: "100", label: "Max" },
];

function SortSelect(props: { size?: "sm" | "md" | "lg"; disabled?: boolean; label?: string }) {
  return (
    <Select items={sorts} defaultValue="trending" disabled={props.disabled}>
      <SelectTrigger size={props.size} aria-label={props.label} class="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <For each={sorts}>{(sort) => <SelectItem value={sort.value}>{sort.label}</SelectItem>}</For>
      </SelectContent>
    </Select>
  );
}

export function Forms() {
  const [bio, setBio] = createSignal("");
  const [share, setShare] = createSignal<number | null>(2.5);
  const [amount, setAmount] = createSignal("");
  const [split, setSplit] = createSignal<string | null>(null);
  const [submitted, setSubmitted] = createSignal("");
  const [bookmarked, setBookmarked] = createSignal(false);
  const [filters, setFilters] = createSignal<string[]>(["watching"]);

  const pickSplit = (value: string | null) => {
    setSplit(value);
    if (!value) return;
    // Demo only: real amounts go through bigint, not Number.
    const share = (Number(balance) * Number(value)) / 100;
    setAmount(value === "100" ? balance : String(Math.floor(share * 100) / 100));
  };

  return (
    <div class="flex flex-col gap-8">
      <Demo title="Input in a Field" hint="Label, description, error. Required marks the label.">
        <div class="grid max-w-3xl grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-5">
          <Field>
            <FieldLabel>Seed name</FieldLabel>
            <Input placeholder="Glowcap" />
            <FieldDescription>Shown on the card and the seed page.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel>Ticker</FieldLabel>
            <Input required defaultValue="GLOW" />
            <FieldDescription>3 to 6 letters.</FieldDescription>
          </Field>
          <Field invalid>
            <FieldLabel>Website</FieldLabel>
            <Input defaultValue="glowcap" />
            <FieldError match>Enter a full address, like https://glowcap.xyz.</FieldError>
          </Field>
          <Field disabled>
            <FieldLabel>Chain</FieldLabel>
            <Input defaultValue="Monad" />
            <FieldDescription>More chains later.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel>Contract</FieldLabel>
            <Input readonly class="font-mono" defaultValue="0x3f5c…9a1e" />
            <FieldDescription>Read-only: focusable and copyable.</FieldDescription>
          </Field>
        </div>
      </Demo>

      <Demo
        title="Input sizes and groups"
        hint="sm, md, lg; search with clear; handle with a prefix."
      >
        <div class="flex max-w-3xl flex-col gap-3">
          <div class="flex flex-wrap items-center gap-3">
            <Input size="sm" aria-label="Small" placeholder="sm" class="w-40" />
            <Input aria-label="Medium" placeholder="md" class="w-40" />
            <Input size="lg" aria-label="Large" placeholder="lg" class="w-40" />
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <InputGroup class="w-72">
              <InputGroupText>
                <Search />
              </InputGroupText>
              <Input
                type="search"
                aria-label="Search seeds"
                placeholder="Name, ticker or @handle"
              />
              <InputClear label="Clear search" />
            </InputGroup>
            <InputGroup class="w-56">
              <InputGroupText>
                <AtSign />
              </InputGroupText>
              <Input aria-label="Handle" placeholder="mira" autocomplete="username" />
            </InputGroup>
          </div>
        </div>
      </Demo>

      <Demo
        title="AmountInput and SegmentedControl"
        hint='The commit box: a decimal string, Max, a token suffix; "," becomes "."; the split steps fill it in.'
      >
        <div class="flex w-80 flex-col gap-3">
          <Field>
            <FieldLabel>Amount</FieldLabel>
            <AmountInput
              value={amount()}
              onValueChange={(value) => {
                setAmount(value);
                setSplit(null);
              }}
              max={balance}
              symbol="MON"
              decimals={18}
            />
            <FieldDescription>Balance {balance} MON</FieldDescription>
          </Field>
          <SegmentedControl
            aria-label="Share of balance"
            value={split()}
            onValueChange={pickSplit}
            class="w-full"
          >
            <For each={splits}>
              {(step) => (
                <SegmentedControlItem value={step.value}>{step.label}</SegmentedControlItem>
              )}
            </For>
          </SegmentedControl>
          <p class="text-xs text-text-muted tabular-nums">value: "{amount()}"</p>
        </div>
      </Demo>

      <Demo
        title="NumberStepper"
        hint="For a small number changed by the same step: joined and flat on a wide screen, apart and with a stronger fill on a phone. Minus and plus look the same, since neither is the better one. Empty, full (no room left for more), invalid, disabled."
      >
        <div class="flex flex-wrap items-center gap-4">
          <NumberStepper
            label="Share"
            value={share()}
            onValueChange={setShare}
            step={0.5}
            digits={4}
            min={0}
            max={100}
            percent
          />
          <NumberStepper label="Share, full" value={20} onValueChange={() => {}} step={1} full />
          <NumberStepper
            label="Share, invalid"
            value={23}
            onValueChange={() => {}}
            step={1}
            invalid
          />
          <NumberStepper
            label="Share, disabled"
            value={5}
            onValueChange={() => {}}
            step={1}
            disabled
          />
        </div>
      </Demo>

      <Demo
        title="FileInput"
        hint="Opens the system's picker, and takes a dropped file: it turns accent over one it can use and red over any other. Its size comes from the page."
      >
        <div class="flex flex-wrap gap-4">
          <For each={fileInputs}>
            {(state) => (
              <FileInput
                accept={["image/png", "image/jpeg"]}
                value={[]}
                disabled={state.disabled}
                onValueChange={(_files, details) => details.cancel()}
              >
                <FileInputDropzone class="size-32">
                  <FileInputTrigger class="size-full" aria-invalid={state.invalid}>
                    <ImagePlus aria-hidden="true" />
                    <span class="font-medium">{state.label}</span>
                  </FileInputTrigger>
                </FileInputDropzone>
              </FileInput>
            )}
          </For>
        </div>
      </Demo>

      <Demo
        title="SegmentedControl"
        hint="sm and md; disabled; toned, for buy (up) and sell (down)."
      >
        <div class="flex flex-wrap items-center gap-4">
          <SegmentedControl aria-label="Buy or sell" defaultValue="buy">
            <SegmentedControlItem value="buy" tone="up">
              Buy
            </SegmentedControlItem>
            <SegmentedControlItem value="sell" tone="down">
              Sell
            </SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl size="sm" aria-label="Status" defaultValue="All">
            <For each={statuses}>
              {(status) => <SegmentedControlItem value={status}>{status}</SegmentedControlItem>}
            </For>
          </SegmentedControl>
          <SegmentedControl size="sm" aria-label="Status (disabled)" defaultValue="Live" disabled>
            <For each={statuses}>
              {(status) => <SegmentedControlItem value={status}>{status}</SegmentedControlItem>}
            </For>
          </SegmentedControl>
        </div>
      </Demo>

      <Demo
        title="Toggle"
        hint="Outline keeps its border and tints; ghost fills like a secondary; chip is a pill, for one choice from a row of filters, raised like an outline button and solid, inverted when pressed. The icon always shows; fill marks a pressed bookmark or star."
      >
        <div class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center gap-3">
            <Toggle pressed={bookmarked()} onPressedChange={setBookmarked}>
              <ToggleIcon fill>
                <Bookmark />
              </ToggleIcon>
              Bookmark
            </Toggle>
            <Toggle defaultPressed>
              <ToggleIcon fill>
                <Bookmark />
              </ToggleIcon>
              Bookmark
            </Toggle>
            <Toggle variant="ghost" label="Watch seed">
              <ToggleIcon fill>
                <Star />
              </ToggleIcon>
            </Toggle>
            <Toggle label="Pin seed">
              <ToggleIcon fill>
                <Pin />
              </ToggleIcon>
            </Toggle>
            <Toggle disabled>
              <ToggleIcon fill>
                <Bookmark />
              </ToggleIcon>
              Disabled
            </Toggle>
            <Toggle disabled defaultPressed variant="ghost" label="Watch seed (disabled)">
              <ToggleIcon fill>
                <Star />
              </ToggleIcon>
            </Toggle>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <For each={["sm", "md", "lg"] as const}>
              {(size) => (
                <Toggle size={size} defaultPressed={size === "md"}>
                  <ToggleIcon fill>
                    <Star />
                  </ToggleIcon>
                  {size}
                </Toggle>
              )}
            </For>
            <For each={["sm", "md", "lg"] as const}>
              {(size) => (
                <Toggle variant="ghost" size={size} label={`Watch (${size})`}>
                  <ToggleIcon fill>
                    <Star />
                  </ToggleIcon>
                </Toggle>
              )}
            </For>
          </div>
          <div class="flex flex-wrap items-center gap-6">
            <ToggleGroup multiple aria-label="Show" value={filters()} onValueChange={setFilters}>
              <Toggle size="sm" value="watching">
                <ToggleIcon fill>
                  <Star />
                </ToggleIcon>
                Watching
              </Toggle>
              <Toggle size="sm" value="backed">
                <ToggleIcon>
                  <Wallet />
                </ToggleIcon>
                Backed
              </Toggle>
              <Toggle size="sm" value="ending">
                <ToggleIcon>
                  <Clock />
                </ToggleIcon>
                Ending soon
              </Toggle>
            </ToggleGroup>
            <ToggleGroup aria-label="View" defaultValue={["grid"]} deselectable={false}>
              <Toggle variant="ghost" size="sm" value="grid" label="Grid">
                <ToggleIcon>
                  <LayoutGrid />
                </ToggleIcon>
              </Toggle>
              <Toggle variant="ghost" size="sm" value="list" label="List">
                <ToggleIcon>
                  <List />
                </ToggleIcon>
              </Toggle>
            </ToggleGroup>
          </div>
          <div class="flex flex-wrap items-center gap-6">
            <ToggleGroup aria-label="Status" defaultValue={["All"]} deselectable={false}>
              <For each={statuses}>
                {(status) => (
                  <Toggle variant="chip" size="sm" value={status}>
                    {status}
                  </Toggle>
                )}
              </For>
            </ToggleGroup>
            <Toggle variant="chip" size="sm" disabled>
              Disabled
            </Toggle>
            <Toggle variant="chip" size="sm" disabled defaultPressed>
              Disabled
            </Toggle>
          </div>
          <p class="text-xs text-text-muted">
            bookmarked: {String(bookmarked())}, show: [{filters().join(", ")}]
          </p>
        </div>
      </Demo>

      <Demo title="Textarea" hint="Grows with the text up to a max height; a character count.">
        <Field class="max-w-md">
          <FieldLabel>About the seed</FieldLabel>
          <Textarea
            autoResize
            class="max-h-60"
            maxlength={280}
            value={bio()}
            onValueChange={setBio}
            placeholder="What it is and why it should grow."
          />
          <FieldDescription class="tabular-nums">{bio().length} / 280</FieldDescription>
        </Field>
      </Demo>

      <Demo title="Checkbox" hint="With a description; a group; checked, indeterminate, disabled.">
        <div class="flex max-w-3xl flex-wrap gap-10">
          <Field orientation="horizontal" class="max-w-sm">
            <Checkbox />
            <FieldContent>
              <FieldLabel>I understand commitments lock at go-live</FieldLabel>
              <FieldDescription>You can withdraw until the presale starts.</FieldDescription>
            </FieldContent>
          </Field>
          <FieldSet>
            <FieldLegend class="text-sm">Notify me about</FieldLegend>
            <CheckboxGroup name="notify" defaultValue={["launch"]}>
              <Label>
                <Checkbox value="launch" />
                Launches I backed
              </Label>
              <Label>
                <Checkbox value="ending" />
                Presales ending soon
              </Label>
              <Label>
                <Checkbox value="refund" disabled />
                Refunds (always on)
              </Label>
            </CheckboxGroup>
          </FieldSet>
          <div class="flex flex-col gap-3">
            <Label>
              <Checkbox defaultChecked />
              Checked
            </Label>
            <Label>
              <Checkbox defaultChecked="indeterminate" />
              Indeterminate
            </Label>
            <Label>
              <Checkbox defaultChecked disabled />
              Disabled
            </Label>
          </div>
        </div>
      </Demo>

      <Demo
        title="RadioGroup"
        hint="Options with descriptions, each in its own Field; plain labels."
      >
        <div class="flex max-w-3xl flex-wrap gap-10">
          <Field class="max-w-sm">
            <FieldLabel>Launch type</FieldLabel>
            <RadioGroup defaultValue="presale" name="launch">
              <For each={launchTypes}>
                {(type) => (
                  <Field orientation="horizontal">
                    <Radio value={type.value} />
                    <FieldContent>
                      <FieldLabel>{type.label}</FieldLabel>
                      <FieldDescription>{type.description}</FieldDescription>
                    </FieldContent>
                  </Field>
                )}
              </For>
            </RadioGroup>
          </Field>
          <Field class="w-auto">
            <FieldLabel>Visibility</FieldLabel>
            <RadioGroup defaultValue="public">
              <Label>
                <Radio value="public" />
                Public
              </Label>
              <Label>
                <Radio value="unlisted" />
                Unlisted
              </Label>
              <Label>
                <Radio value="private" disabled />
                Private (soon)
              </Label>
            </RadioGroup>
          </Field>
        </div>
      </Demo>

      <Demo title="Switch" hint="Settings that apply at once.">
        <div class="flex max-w-md flex-col gap-4">
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel>Show testnet seeds</FieldLabel>
              <FieldDescription>Seeds on Monad testnet appear in Discover.</FieldDescription>
            </FieldContent>
            <Switch />
          </Field>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel>Compact cards</FieldLabel>
            </FieldContent>
            <Switch defaultChecked />
          </Field>
          <Field orientation="horizontal" disabled>
            <FieldContent>
              <FieldLabel>Email alerts</FieldLabel>
              <FieldDescription>Needs a verified email.</FieldDescription>
            </FieldContent>
            <Switch />
          </Field>
        </div>
      </Demo>

      <Demo title="Select" hint="Discover's sort; sm, md, lg; disabled.">
        <div class="flex flex-wrap items-end gap-3">
          <Field class="w-auto">
            <FieldLabel>Sort by</FieldLabel>
            <SortSelect />
          </Field>
          <SortSelect size="sm" label="Sort (sm)" />
          <SortSelect size="lg" label="Sort (lg)" />
          <SortSelect disabled label="Sort (disabled)" />
        </div>
      </Demo>

      <Demo
        title="Validation"
        hint="Submit empty: errors show after the attempt and focus the first invalid field."
      >
        <form
          class="flex max-w-md flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            setSubmitted(JSON.stringify(Object.fromEntries(data)));
          }}
          onReset={() => setSubmitted("")}
        >
          <FieldGroup>
            <Field name="name">
              <FieldLabel>Seed name</FieldLabel>
              <Input required />
              <FieldError match="valueMissing">Give the seed a name.</FieldError>
            </Field>
            <Field name="amount">
              <FieldLabel>First commitment</FieldLabel>
              <AmountInput required symbol="MON" />
              <FieldError match="valueMissing">Enter an amount.</FieldError>
            </Field>
            <Field name="sort">
              <FieldLabel>Default sort</FieldLabel>
              <Select items={sorts} placeholder="Choose one" required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <For each={sorts}>
                    {(sort) => <SelectItem value={sort.value}>{sort.label}</SelectItem>}
                  </For>
                </SelectContent>
              </Select>
              <FieldError match="valueMissing">Pick a sort.</FieldError>
            </Field>
            <Field orientation="horizontal" name="terms">
              <Checkbox required value="yes" />
              <FieldContent>
                <FieldLabel>I accept the terms</FieldLabel>
                <FieldError match="valueMissing">Accept the terms to continue.</FieldError>
              </FieldContent>
            </Field>
          </FieldGroup>
          <div class="flex gap-2">
            <Button type="submit">Create seed</Button>
            <Button type="reset" variant="ghost">
              Reset
            </Button>
          </div>
          {submitted() && <p class="font-mono text-xs text-text-muted">{submitted()}</p>}
        </form>
      </Demo>
    </div>
  );
}
