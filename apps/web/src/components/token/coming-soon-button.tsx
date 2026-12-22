import { omit } from "solid-js";

import { Button, type ButtonProps } from "~/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";

export type ComingSoonButtonProps = ButtonProps & {
  /** Why it does nothing yet, shown on hover, focus or a press. */
  tip: string;
};

/**
 * A button for something that isn't built yet: it looks like the real one and
 * says so. aria-disabled, not disabled: a disabled button swallows the press
 * that opens the tip.
 */
export function ComingSoonButton(props: ComingSoonButtonProps) {
  const rest = omit(props, "tip");
  return (
    <Tooltip toggleable>
      <TooltipTrigger
        render={(part) => <Button {...part} {...rest} type="button" aria-disabled="true" />}
      />
      <TooltipContent>{props.tip}</TooltipContent>
    </Tooltip>
  );
}
