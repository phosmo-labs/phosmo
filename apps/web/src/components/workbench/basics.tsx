// Basics demos for /dev/ui. Imported only by the dev-only workbench page, so
// production builds drop it with the page.

import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import { Button, type ButtonSize, type ButtonVariant } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { Copy, Info, networkMonad, Plus, X } from "~/components/ui/icons";
import { Spinner } from "~/components/ui/spinner";
import { Web3Icon } from "~/components/ui/web3-icon";

const variants: ButtonVariant[] = ["primary", "secondary", "outline", "ghost", "danger", "link"];
const iconVariants = variants.filter((variant) => variant !== "link");
const icons: { label: string; icon: () => JSX.Element }[] = [
  { label: "Add", icon: () => <Plus /> },
  { label: "Copy address", icon: () => <Copy /> },
  { label: "Score details", icon: () => <Info /> },
  { label: "Close", icon: () => <X /> },
];
const sizes: ButtonSize[] = ["sm", "md", "lg"];
const iconSamples = sizes.map((size, i) => ({ size, ...icons[i] }));
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function Demo(props: { title: string; hint?: string; children: JSX.Element }) {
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
      <Demo
        title="Button: variant × size"
        hint="Hover, press and Tab to see those states. Link has no box, so it sits inline with text."
      >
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

      <Demo
        title="IconButton: variant × size"
        hint="Named by its label prop (here: Add, Copy address, Score details, Close), not by the icon."
      >
        <div class="grid w-fit grid-cols-[auto_repeat(6,max-content)] items-center gap-x-3 gap-y-3">
          <For each={iconVariants}>
            {(variant) => (
              <>
                <span class="text-xs text-text-muted">{variant}</span>
                <For each={iconSamples}>
                  {(sample) => (
                    <IconButton variant={variant} size={sample.size} label={sample.label}>
                      {sample.icon()}
                    </IconButton>
                  )}
                </For>
                <IconButton variant={variant} label="Close" disabled>
                  <X />
                </IconButton>
                <IconButton variant={variant} label="Add" loading>
                  <Plus />
                </IconButton>
                <IconButton variant={variant} label="Copy address" onClick={() => wait(1500)}>
                  <Copy />
                </IconButton>
              </>
            )}
          </For>
        </div>
      </Demo>

      <Demo title="Web3Icon" hint="Branded logos from web3icons, rendered as images.">
        <div class="flex items-center gap-4">
          <Web3Icon svg={networkMonad} label="Monad" class="size-4" />
          <Web3Icon svg={networkMonad} label="Monad" />
          <Web3Icon svg={networkMonad} label="Monad" class="size-8" />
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
