import Info from "@lucide/solid/icons/info";
import TriangleAlert from "@lucide/solid/icons/triangle-exclamation-point";
import { createSignal, Show } from "solid-js";

import { LearnMore } from "~/components/app/name-hint";
import { SectionCard } from "~/components/token/section-card";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { formatCount } from "~/lib/format";
import { textLength } from "~/lib/launch-draft";
import { TEXT_LIMITS } from "~/lib/launch-rules";
import { paths } from "~/router";

import { useLaunchForm } from "./create-state";
import { PictureInput } from "./picture-input";
import { AboutField, LinkFields } from "./text-fields";

// What the token is called and looks like. Only the name and the ticker are
// needed. About stands beside the picture with room for it and under it on a
// phone, in one grid, so there is one field either way.

export function TokenSection() {
  const form = useLaunchForm();
  const { draft, setDraft } = form;
  const [problem, setProblem] = createSignal<string | undefined>(undefined);
  const nameLength = () => textLength(draft.name.trim());
  return (
    <SectionCard title="Token" note="Name and ticker are final, the rest can change">
      <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-4 md:grid-rows-[auto_minmax(0,1fr)] md:gap-x-5 md:gap-y-3.5">
        <PictureInput
          picture={form.picture()}
          onChange={(picture) => form.setPicture(picture)}
          onProblem={setProblem}
          invalid={Boolean(problem())}
          class="w-24 self-start md:row-span-2 md:w-39"
        />
        <div class="grid gap-3 md:grid-cols-[minmax(0,1fr)_10rem] md:items-start md:gap-4">
          <Field invalid={Boolean(form.errorAt("name"))} class="min-w-0">
            <div class="flex items-baseline justify-between gap-3">
              <FieldLabel>Name</FieldLabel>
              <Show when={nameLength() > 0}>
                <span class="text-xs text-text-muted tabular-nums">
                  {nameLength()} / {TEXT_LIMITS.name}
                </span>
              </Show>
            </div>
            <Input
              data-field="name"
              placeholder="Pocket Comet"
              autocomplete="off"
              value={draft.name}
              onValueChange={(text) =>
                setDraft((now) => {
                  now.name = text;
                })
              }
              onBlur={() => form.leave("name", draft.name)}
            />
            <Show when={form.errorAt("name")}>
              {(error) => <FieldError match>{error()}</FieldError>}
            </Show>
          </Field>
          <Field invalid={Boolean(form.errorAt("ticker"))} class="min-w-0">
            <FieldLabel>Ticker</FieldLabel>
            {/* Shown in capitals, as it launches; the draft keeps what was typed. */}
            <Input
              data-field="ticker"
              placeholder="COMET"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck={false}
              class="uppercase"
              value={draft.ticker}
              onValueChange={(text) =>
                setDraft((now) => {
                  now.ticker = text;
                })
              }
              onBlur={() => form.leave("ticker", draft.ticker)}
            />
            <Show when={form.errorAt("ticker")}>
              {(error) => <FieldError match>{error()}</FieldError>}
            </Show>
          </Field>
        </div>
        <AboutField
          value={draft.about}
          onChange={(text) =>
            setDraft((now) => {
              now.about = text;
            })
          }
          error={form.errorAt("about")}
          class="col-span-2 md:col-span-1 md:col-start-2"
        />
      </div>
      <Show when={problem()}>
        {(text) => (
          <p role="alert" class="text-danger-text">
            {text()}
          </p>
        )}
      </Show>
      <NameCheck />
      <LinkFields
        links={draft.links}
        onChange={(kind, text) =>
          setDraft((now) => {
            now.links[kind] = text;
          })
        }
        onLeave={form.leave}
        errorAt={form.errorAt}
      />
    </SectionCard>
  );
}

/**
 * What the token's page and Discover will make of the name, said before the
 * launch (docs/design/name-checks.md). Every name is allowed, so it blocks nothing.
 */
function NameCheck() {
  const form = useLaunchForm();
  return (
    <div role="status" class="contents">
      <Show when={form.known()} fallback={<SameNames />}>
        {(known) => (
          <Alert variant="warning">
            <TriangleAlert aria-hidden="true" />
            <AlertTitle>
              {known().label} has this {known().shares}
            </AlertTitle>
            <AlertDescription>
              You can still launch. Your token will say that it isn't {known().label}, and Discover
              shows it only in a search. <LearnMore />
            </AlertDescription>
          </Alert>
        )}
      </Show>
    </div>
  );
}

/** Other tokens already have the name: a fact, with a way to look at them. */
function SameNames() {
  const form = useLaunchForm();
  const several = () => form.sameNames() !== 1;
  return (
    <Show when={form.sameNames() > 0}>
      <p class="flex gap-2 rounded-lg bg-surface-2 px-3.5 py-2.5">
        <Info aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-text-muted" />
        <span>
          {several()
            ? `${formatCount(form.sameNames())} other tokens are called`
            : "Another token is called"}{" "}
          {form.sameNamesFor()}.{" "}
          <Button
            href={`${paths()}?q=${encodeURIComponent(form.sameNamesFor())}`}
            variant="link"
            class="inline text-[length:inherit] underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] not-unavailable:hover:decoration-accent-text"
            // The form stays open beside it.
            {...{ target: "_blank" }}
          >
            See {several() ? "them" : "it"}
            <span class="sr-only"> (opens in a new tab)</span>
          </Button>
          . You can still use the name.
        </span>
      </p>
    </Show>
  );
}
