import { Show } from "solid-js";

import { PageMeta } from "~/components/app/page-meta";
import { shortenAddress } from "~/components/ui/address";
import { Button } from "~/components/ui/button";
import { paths } from "~/router";

/** The page for an address where nothing has launched, or a link that can't be a token's. */
export function TokenNotFound(props: { address?: string }) {
  return (
    <div class="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-6 py-24 text-center md:py-36">
      <PageMeta title="No token at this address" />
      <div class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">No token at this address</h1>
        <p class="text-lg text-balance text-text-muted">
          <Show
            when={props.address}
            fallback="This link doesn't lead to a token. Check it, or find a token on Discover."
          >
            {(address) => (
              <>
                Nothing has launched at{" "}
                <span class="font-mono whitespace-nowrap text-text" title={address()}>
                  {shortenAddress(address())}
                </span>{" "}
                on Monad. Check the address, or find a token on Discover.
              </>
            )}
          </Show>
        </p>
      </div>
      <Button href={paths()}>Go to Discover</Button>
    </div>
  );
}
