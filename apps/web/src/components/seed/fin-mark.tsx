import { cn } from "~/lib/cn";

// The fin from Phosmo's mark, alone, as a seed's placeholder cover draws it
// in the seed's own colour (Figma "Fallback cover", "fin mark"). Part of the
// Phosmo identity: not covered by the repository's licences (TRADEMARKS.md).
// Redrawn as a few curves from the Figma vector; the header's logo is still
// a placeholder and gets the full mark in its own change.

export function FinMark(props: { class?: string }) {
  return (
    <svg
      viewBox="0 0 42 33"
      fill="currentColor"
      aria-hidden="true"
      class={cn("shrink-0", props.class)}
    >
      <path d="M40.67.61c.78-.6 1.02-.43.74.51l-9.17 30c-.17.54-.53.75-1.09.61Q16.5 28.4 1.2 31.63c-.95.2-1.04 0-.27-.58Z" />
    </svg>
  );
}
