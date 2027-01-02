import { For, Show } from "solid-js";

import { TextLink } from "~/components/app/info-page";
import { launchTypes, signCard, SignCardBody } from "~/components/app/sign-card";
import { sectionCard, sectionTitle } from "~/components/token/section-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "~/components/ui/field";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { cn } from "~/lib/cn";
import type { LaunchType } from "~/lib/token";
import { paths } from "~/router";

import { useLaunchForm } from "./create-state";

// How the token launches, in one slim row, with a dialog that says what the
// two types mean. The row takes the colour of the type that is picked. While
// only one is open it is picked already; with a choice to make nothing is,
// and the launch button leads here until the founder has decided.

/** Its button on the row: the word, and where it stands for the light, at the bottom on a phone, else at the end. */
/** The picked one's icon is filled: in light with its bright colour, as on the cards. */
const picked = {
  instant: "group-data-checked/type:fill-signal-instant-fill",
  auction: "group-data-checked/type:fill-signal-auction-fill",
} satisfies Record<LaunchType, string>;

const buttons: Record<LaunchType, { short: string; light: string }> = {
  instant: {
    short: "Instant",
    light: "[--glow-at:27%_calc(100%-2.25rem)] md:[--glow-at:calc(100%-11rem)_50%]",
  },
  auction: {
    short: "Auction",
    light: "[--glow-at:73%_calc(100%-2.25rem)] md:[--glow-at:calc(100%-5rem)_50%]",
  },
};

const allTypes: LaunchType[] = ["instant", "auction"];

export function LaunchTypeSection() {
  const form = useLaunchForm();
  const isOpen = (type: LaunchType) => form.types().includes(type);
  const error = () => form.errorAt("type");
  const line = () => {
    const type = form.type();
    if (!type) return "Pick how trading starts.";
    const { line } = launchTypes[type];
    return isOpen("auction") ? line : `${line} Auctions come later.`;
  };
  const lit = () => {
    const type = form.type();
    return type && [signCard(launchTypes[type]), buttons[type].light];
  };
  return (
    <Card class={cn(sectionCard, "md:py-5", lit())}>
      <Field
        invalid={Boolean(error())}
        class="grid grid-cols-[minmax(0,1fr)] items-center gap-3 px-(--card-inset) md:grid-cols-[minmax(0,1fr)_auto] md:gap-4"
      >
        <div class="flex flex-col gap-0.5">
          <h2 class="flex">
            <FieldLabel class={sectionTitle}>Launch type</FieldLabel>
          </h2>
          <div class="text-sm text-text-muted">
            <Show
              when={error()}
              fallback={<FieldDescription class="inline">{line()}</FieldDescription>}
            >
              {(text) => (
                <FieldError match class="inline">
                  {text()}.
                </FieldError>
              )}
            </Show>{" "}
            <LaunchTypesDialog />
          </div>
        </div>
        <SegmentedControl
          data-field="type"
          value={form.type() ?? null}
          onValueChange={(type) => type && form.setType(type as LaunchType)}
          class="bg-well inset-ring inset-ring-well-edge aria-invalid:inset-ring-transparent max-md:w-full"
        >
          <For each={allTypes}>
            {(type) => {
              const { Icon, color } = launchTypes[type];
              return (
                <SegmentedControlItem value={type} disabled={!isOpen(type)} class="group/type">
                  <Icon
                    aria-hidden="true"
                    class={cn("dark:group-data-checked/type:fill-current/30", color, picked[type])}
                  />
                  {buttons[type].short}
                </SegmentedControlItem>
              );
            }}
          </For>
        </SegmentedControl>
      </Field>
    </Card>
  );
}

function LaunchTypesDialog() {
  const form = useLaunchForm();
  const later = (type: LaunchType) => !form.types().includes(type);
  return (
    <Dialog>
      <DialogTrigger
        render={(part) => (
          <Button
            {...part}
            variant="link"
            class="relative inline text-sm text-text underline decoration-border-strong underline-offset-4 not-unavailable:hover:decoration-current pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-3"
          >
            How they differ
          </Button>
        )}
      />
      <DialogContent class="w-[min(42rem,calc(100%-2rem))]">
        <DialogHeader>
          <DialogTitle>Launch types</DialogTitle>
          <DialogDescription>
            {later("auction")
              ? "Phosmo opens with instant launches."
              : "Two ways for a token to start trading."}
          </DialogDescription>
        </DialogHeader>
        <div class="grid gap-3 sm:grid-cols-2">
          <For each={allTypes}>
            {(type) => (
              <section
                class={cn(
                  "flex flex-col gap-4 rounded-xl border p-4 [--lit-surface:light-dark(var(--color-surface),var(--color-surface-2))]",
                  signCard(launchTypes[type]),
                )}
              >
                <SignCardBody
                  facts={launchTypes[type]}
                  title={
                    <h3 class="text-base font-semibold text-text">{launchTypes[type].name}</h3>
                  }
                  corner={
                    <Show when={later(type)}>
                      <Badge>Coming later</Badge>
                    </Show>
                  }
                />
              </section>
            )}
          </For>
        </div>
        <p class="text-sm text-text-muted">
          Both cost the same and lock the pool for good.{" "}
          <TextLink href={paths["how-it-works"]()} newTab class="text-sm">
            How it works
          </TextLink>
        </p>
      </DialogContent>
    </Dialog>
  );
}
