import type { JSX } from "@solidjs/web";

/** One titled demo on /dev/ui. */
export function Demo(props: { title: string; hint?: string; children: JSX.Element }) {
  return (
    <div class="flex flex-col gap-2">
      <h3 class="text-sm font-semibold text-text-muted">{props.title}</h3>
      {props.hint && <p class="text-xs text-text-muted">{props.hint}</p>}
      {props.children}
    </div>
  );
}
