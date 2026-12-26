import type { JSX } from "@solidjs/web";

import { cn } from "~/lib/cn";

import { ComingSoonButton } from "./coming-soon-button";

/** Reports a token: beside its links, and on a phone at the end of its page. */
export function ReportButton(props: { class?: string; children: JSX.Element }) {
  return (
    <ComingSoonButton
      tip="Reporting is coming soon"
      variant="ghost"
      size="sm"
      class={cn("text-text-muted", props.class)}
    >
      {props.children}
    </ComingSoonButton>
  );
}
