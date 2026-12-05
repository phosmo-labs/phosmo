import CircleCheck from "@lucide/solid/icons/circle-check";
import CircleX from "@lucide/solid/icons/circle-x";
import Info from "@lucide/solid/icons/info";
import TriangleExclamationPoint from "@lucide/solid/icons/triangle-exclamation-point";
import type { ComponentProps } from "@solidjs/web";
import {
  ToastAction as SdkToastAction,
  ToastClose as SdkToastClose,
  ToastDescription as SdkToastDescription,
  ToastRegion as SdkToastRegion,
  ToastTitle as SdkToastTitle,
  Toast as SdkToast,
} from "@ui-sdk/solid/toast";
import { Match, omit, Show, Switch } from "solid-js";

import { cn } from "~/lib/cn";

import { asButton } from "./popup";
import { Spinner } from "./spinner";

// A short note after something happened, like a transaction confirming.
// `toast("Committed")`, `toast.success`, `.error`, `.loading`, or
// `toast.promise(tx, { loading, success, error })` from anywhere; the one
// Toaster in App.tsx shows them, newest in front.

export { toast } from "@ui-sdk/solid/toast";

export type ToasterProps = Omit<
  ComponentProps<typeof SdkToastRegion>,
  "class" | "children" | "side" | "align"
> & { class?: string };

// The stack from ui-sdk's toast docs: collapsed, each toast behind the front
// one peeks out --spacing(2) and shrinks 5%; hovered or focused, it fans out.
const toastClass =
  "absolute inset-x-0 bottom-0 z-[calc(100-var(--toast-index))] flex h-(--toast-height) items-start gap-3 overflow-hidden rounded-xl border border-border bg-surface p-4 text-text shadow-lg transition-[translate,scale,opacity,height] duration-slow ease-out outline-none select-none [--y:calc(var(--toast-index)*-1*--spacing(2))] [scale:calc(1-var(--toast-index)*0.05)] [translate:var(--toast-swipe-x,0px)_calc(var(--y)+var(--toast-swipe-y,0px))] not-data-expanded:not-data-front:h-(--toast-front-height) data-ending-style:opacity-0 data-expanded:[--y:calc(-1*(var(--toast-offset)+var(--toast-index)*--spacing(2)))] data-expanded:[scale:1] data-starting-style:transition-none data-starting-style:not-data-front:opacity-0 data-starting-style:data-front:[--y:100%] data-swiping:transition-none";

/** The region that shows the toasts: once, in App.tsx. Bottom right; across a phone's width. */
export function Toaster(props: ToasterProps) {
  const rest = omit(props, "class");
  return (
    <SdkToastRegion
      {...rest}
      side="bottom"
      align="end"
      class={cn(
        "fixed inset-auto end-4 bottom-[max(--spacing(4),env(safe-area-inset-bottom))] m-0 h-(--toast-front-height) w-[min(24rem,calc(100vw-2rem))] overflow-visible border-0 bg-transparent p-0 transition-[height] duration-slow ease-out outline-none data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*--spacing(2))]",
        props.class,
      )}
    >
      {(t) => (
        <SdkToast class={toastClass}>
          <Switch>
            <Match when={t.type === "success"}>
              <CircleCheck aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-success" />
            </Match>
            <Match when={t.type === "error"}>
              <CircleX aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-danger-text" />
            </Match>
            <Match when={t.type === "warning"}>
              <TriangleExclamationPoint aria-hidden="true" class="mt-0.5 size-4 shrink-0" />
            </Match>
            <Match when={t.type === "info"}>
              <Info aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-accent-text" />
            </Match>
            <Match when={t.type === "loading"}>
              <Spinner aria-hidden="true" class="mt-0.5 text-text-muted" />
            </Match>
          </Switch>
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <SdkToastTitle class="text-sm font-medium" />
            <SdkToastDescription class="text-sm text-text-muted" />
          </div>
          <Show when={t.action}>
            <SdkToastAction class="-my-1.5" render={asButton({ variant: "outline", size: "sm" })} />
          </Show>
          <Show when={t.cancel}>
            {(cancel) => (
              <SdkToastClose
                class="-my-1.5"
                action={(event, details) => t.cancel?.onCancel?.(event, details)}
                render={asButton({ variant: "ghost", size: "sm" })}
              >
                {cancel().label}
              </SdkToastClose>
            )}
          </Show>
        </SdkToast>
      )}
    </SdkToastRegion>
  );
}
