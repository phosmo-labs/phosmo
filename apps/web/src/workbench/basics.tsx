// Basics demos for /dev/ui. Imported only by the dev-only workbench page, so
// production builds drop it with the page.

import { For } from "solid-js";

import { Button, type ButtonSize, type ButtonVariant } from "../components/ui/button";
import { Spinner } from "../components/ui/spinner";

const variants: ButtonVariant[] = ["primary", "secondary", "ghost", "danger"];
const sizes: ButtonSize[] = ["sm", "md", "lg"];
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function Demo(props: {
  title: string;
  hint?: string;
  children: import("@solidjs/web").JSX.Element;
}) {
  return (
    <div class="flex flex-col gap-2">
      <h3 class="text-sm font-semibold text-text-muted">{props.title}</h3>
      {props.hint && <p class="text-xs text-text-muted">{props.hint}</p>}
      {props.children}
    </div>
  );
}

export function Basics() {
  return (
    <div class="flex flex-col gap-8">
      <Demo title="Button: variant × size" hint="Hover, press and Tab to see those states.">
        <div class="grid w-fit grid-cols-[auto_repeat(3,max-content)] items-center gap-x-4 gap-y-3">
          <For each={variants}>
            {(variant) => (
              <>
                <span class="text-xs text-text-muted">{variant}</span>
                <For each={sizes}>
                  {(size) => (
                    <Button variant={variant} size={size}>
                      Commit {size}
                    </Button>
                  )}
                </For>
              </>
            )}
          </For>
        </div>
      </Demo>

      <Demo
        title="Button: states"
        hint="Pending runs a 1.5 s action: the spinner replaces the label without changing the width."
      >
        <div class="grid w-fit grid-cols-[auto_repeat(4,max-content)] items-center gap-x-4 gap-y-3">
          <For each={variants}>
            {(variant) => (
              <>
                <span class="text-xs text-text-muted">{variant}</span>
                <Button variant={variant} disabled>
                  Disabled
                </Button>
                <Button variant={variant} loading>
                  Loading
                </Button>
                <Button
                  variant={variant}
                  onClick={() => wait(1500)}
                  pendingAnnouncement="Committing"
                >
                  Pending
                </Button>
                <Button variant={variant} href="#basics">
                  Link
                </Button>
              </>
            )}
          </For>
        </div>
      </Demo>

      <Demo title="Spinner">
        <div class="flex items-center gap-4 text-text-muted">
          <Spinner />
          <Spinner class="size-6" />
          <Spinner class="size-8 text-accent-text" label="Confirming transaction" />
        </div>
      </Demo>
    </div>
  );
}
