import Globe from "@lucide/solid/icons/globe";
import Send from "@lucide/solid/icons/send";
import { dynamic } from "@solidjs/web";
import { For, Show } from "solid-js";

import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Input, InputGroup, InputGroupText } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { BrandX } from "~/lib/brand-icons";
import { formatCount } from "~/lib/format";
import { textLength } from "~/lib/launch-draft";
import { TEXT_LIMITS } from "~/lib/launch-rules";
import type { LinkKind } from "~/lib/social-links";

// What a founder says about a token, and its links. These can change after
// the launch, and while co-founders sign, so both the form and the signatures
// page have them.

type AboutFieldProps = {
  value: string;
  onChange: (text: string) => void;
  error?: string;
  class?: string;
};

export function AboutField(props: AboutFieldProps) {
  const length = () => textLength(props.value);
  return (
    <Field invalid={Boolean(props.error)} class={props.class}>
      <div class="flex items-baseline justify-between gap-3">
        <FieldLabel>About</FieldLabel>
        <span class="text-xs text-text-muted tabular-nums">
          {length() ? `${formatCount(length())} / ${formatCount(TEXT_LIMITS.about)}` : "Optional"}
        </span>
      </div>
      <Textarea
        data-field="about"
        autoResize
        rows={3}
        class="max-h-80"
        placeholder="What is it, and what is it for?"
        value={props.value}
        onValueChange={(text) => props.onChange(text)}
      />
      <Show when={props.error}>{(error) => <FieldError match>{error()}</FieldError>}</Show>
    </Field>
  );
}

const linkFields = [
  { kind: "x", label: "X name or link", Icon: BrandX },
  { kind: "telegram", label: "Telegram link", Icon: Send },
  { kind: "website", label: "Website", Icon: Globe },
] satisfies { kind: LinkKind; label: string; Icon: unknown }[];

type LinkFieldsProps = {
  links: Record<LinkKind, string>;
  onChange: (kind: LinkKind, text: string) => void;
  onLeave: (kind: LinkKind, text: string) => void;
  errorAt: (kind: LinkKind) => string | undefined;
};

export function LinkFields(props: LinkFieldsProps) {
  return (
    <div class="grid gap-2 md:grid-cols-3 md:gap-3">
      <For each={linkFields}>
        {({ kind, label, Icon }) => {
          const Logo = dynamic(() => Icon);
          return (
            <Field invalid={Boolean(props.errorAt(kind))} class="min-w-0">
              <InputGroup>
                <InputGroupText>
                  <Logo aria-hidden="true" />
                </InputGroupText>
                <Input
                  data-field={kind}
                  aria-label={label}
                  placeholder={label}
                  inputmode={kind === "website" ? "url" : undefined}
                  autocomplete="off"
                  autocapitalize="none"
                  spellcheck={false}
                  value={props.links[kind]}
                  onValueChange={(text) => props.onChange(kind, text)}
                  onBlur={() => props.onLeave(kind, props.links[kind])}
                />
              </InputGroup>
              <Show when={props.errorAt(kind)}>
                {(error) => <FieldError match>{error()}</FieldError>}
              </Show>
            </Field>
          );
        }}
      </For>
    </div>
  );
}
