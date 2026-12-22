import { Title } from "@solidjs/meta";
import { Show } from "solid-js";

import { shortenAddress } from "~/components/ui/address";
import { Button } from "~/components/ui/button";
import { parseTokenId } from "~/lib/token";
import { paths } from "~/router";

/** The page for an address where nothing has launched, or a link that holds no address. */
export function TokenNotFound(props: { id: string }) {
  return (
    <div class="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-6 py-24 text-center md:py-36">
      <Title>No token at this address - Phosmo</Title>
      <div class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">No token at this address</h1>
        <p class="text-lg text-balance text-text-muted">
          <Show
            when={parseTokenId(props.id)}
            fallback="This link holds no token address. Check it, or find a token on Discover."
          >
            {(at) => (
              <>
                Nothing has launched at{" "}
                <span class="font-mono whitespace-nowrap text-text" title={at().address}>
                  {shortenAddress(at().address)}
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
