import { Button } from "~/components/ui/button";

// Discover's opening for visitors without a wallet: the whole idea in a line,
// then where to learn more or start. Connected wallets skip it (the page then
// carries an sr-only heading instead).

export function DiscoverHero() {
  return (
    <section class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
      <div class="flex max-w-2xl flex-col gap-3">
        <h1 class="text-3xl font-bold tracking-tight text-balance md:text-5xl">
          Back tokens before they exist.
        </h1>
        <p class="text-text-muted md:text-lg">
          <span class="md:hidden">
            Commit MON to a seed. Minimum reached → token launches. Missed → full refund.
          </span>
          <span class="max-md:hidden">
            Commit MON to a seed. If it reaches its minimum, the token launches with liquidity. If
            not, everyone is refunded in full.
          </span>
        </p>
      </div>
      <div class="grid shrink-0 grid-cols-2 gap-3 md:flex">
        <Button href="/how-it-works" variant="outline">
          How it works
        </Button>
        <Button href="/create" variant="primary">
          Create a seed
        </Button>
      </div>
    </section>
  );
}
