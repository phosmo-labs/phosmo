import { Button } from "~/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";

// Where the wallet button goes. Neutral, not primary: the header keeps the
// accent for Launch, and once connected this becomes the account's button. There is no wallet connection yet, so it
// looks like the real button and says why it does nothing. Wallet connect
// replaces this file and the answer in ~/lib/wallet.ts.

export function WalletButton(props: { class?: string }) {
  return (
    <Tooltip toggleable>
      <TooltipTrigger
        render={(part) => (
          // aria-disabled, not disabled: a disabled button swallows the press
          // that opens the tip.
          <Button
            {...part}
            variant="secondary"
            size="sm"
            aria-disabled="true"
            aria-label="Connect wallet"
            class={props.class}
          >
            Connect
          </Button>
        )}
      />
      <TooltipContent side="bottom">Wallet connection is coming soon</TooltipContent>
    </Tooltip>
  );
}
