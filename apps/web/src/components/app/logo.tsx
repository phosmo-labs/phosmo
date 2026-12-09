import { cn } from "~/lib/cn";
import { paths } from "~/router";

// The name in the header, linking home. A placeholder: the real mark and
// wordmark (fin mark, Zalando Sans Expanded Bold slanted 17°, lockup I3) come
// from the Figma file "Phosmo — Logo exploration" in their own change, as a
// brand asset outside both licences (TRADEMARKS.md).

export function Logo(props: { class?: string }) {
  return (
    <a
      href={paths()}
      aria-label="Phosmo"
      class={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-sm text-base font-bold tracking-tight text-text",
        props.class,
      )}
    >
      <span aria-hidden="true" class="size-5 rounded-[0.3rem] bg-text" />
      <span aria-hidden="true">PHOSMO</span>
    </a>
  );
}
