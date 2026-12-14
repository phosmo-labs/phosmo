import Compass from "@lucide/solid/icons/compass";
import Rocket from "@lucide/solid/icons/rocket";
import { For } from "solid-js";

import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";
import { launchHref } from "~/lib/token";
import { NetworkMonad, type Web3Icon } from "~/lib/web3-icons";

// Discover's opening for visitors without a wallet: one plate of brushed
// metal from the logo's materials, the headline, a line on launching and one
// on what every token shows, then the two ways in. Text only: the header
// already shows the logo. On a phone the second line drops out. Connected
// wallets skip it.

/**
 * Where a token can launch, named with its logo. One today; the line is a
 * slot so a second network joins it rather than replacing the wording.
 */
const networks = [{ name: "Monad", Icon: NetworkMonad }] satisfies {
  name: string;
  Icon: Web3Icon;
}[];

// 40 tall like the app's md button, in the hero's smaller type.
const heroButton = "h-10 pr-4.5 pl-4 text-sm [&_svg]:size-4.5 max-md:flex-1";

export function DiscoverHero(props: { exploreHref: string; class?: string }) {
  return (
    <section
      class={cn(
        "flex flex-col gap-4 rounded-2xl plate p-4 md:gap-6 md:rounded-[1.25rem] md:px-9 md:py-7.5",
        props.class,
      )}
    >
      <div class="flex flex-col gap-2 md:gap-2.5">
        {/* Lit in dark: white at the top right, greying toward the bottom
            left, over the text's own box, with a soft shadow under it. */}
        <h1 class="w-fit text-[1.375rem] leading-7 font-bold tracking-[-0.02em] text-balance md:text-[2rem] md:leading-[2.375rem] dark:bg-[linear-gradient(to_bottom_left,#fff,#eeeeec_35%,#d8d8d5_70%,#c6c6c3)] dark:bg-clip-text dark:text-transparent dark:drop-shadow-[-1px_2px_5px_rgb(0_0_0/0.4)]">
          See through every launch.
        </h1>
        <div class="text-sm text-text-muted md:text-base md:leading-5">
          <p>
            Launch a token on{" "}
            <For each={networks}>
              {(network) => (
                <span class="font-medium whitespace-nowrap text-text">
                  <network.Icon class="mr-1 inline-block size-4 align-[-0.1875rem] md:size-4.5 md:align-[-0.25rem]" />
                  {network.name}
                </span>
              )}
            </For>{" "}
            in minutes.
          </p>
          <p class="max-md:hidden">
            Every pool is locked for good, and every token shows its score.
          </p>
        </div>
      </div>
      <div class="flex gap-2">
        <Button href={launchHref} class={heroButton}>
          <Rocket aria-hidden="true" />
          Launch a token
        </Button>
        <Button href={props.exploreHref} variant="secondary" class={heroButton}>
          <Compass aria-hidden="true" />
          Explore tokens
        </Button>
      </div>
    </section>
  );
}
