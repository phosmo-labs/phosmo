import { Meta, Title } from "@solidjs/meta";

import { TextLink } from "~/components/app/info-page";
import { Button } from "~/components/ui/button";
import { namesHref, scoreHref } from "~/lib/token";

// Risk and terms: the one place for Phosmo's disclaimers, linked from the
// footer. A draft: the text still needs legal review before launch
// (docs/open-tasks.md), so don't add terms here without one.

export default function TermsPage() {
  return (
    <main class="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 pt-8 pb-16 md:px-6 md:pt-12">
      <Title>Risk and terms - Phosmo</Title>
      <Meta
        name="description"
        content="Phosmo is software for launching and trading community tokens. Prices are highly volatile and can fall to zero."
      />
      <header class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">Risk and terms</h1>
        <p class="text-lg text-text-muted">
          Phosmo is software for launching and trading community tokens. It doesn't issue, own or
          vouch for any token listed here.
        </p>
      </header>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Lists and scores</h2>
        <p class="text-text-muted">
          Phosmo's lists are sorted automatically by their numbers and recommend no token, and a{" "}
          <Button
            href={scoreHref}
            variant="link"
            class="inline underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] not-unavailable:hover:decoration-accent-text"
          >
            token's score
          </Button>{" "}
          describes how its launch is set up, not whether the token will hold any value.
        </p>
        <p class="text-text-muted">
          Discover leaves out one kind of token: one with the name or ticker of a well-known coin,
          such as Bitcoin or USDC, which it can't be. The list of all tokens hides it until you ask
          for it. A search still finds it, <TextLink href={namesHref}>with a warning</TextLink>.
        </p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Prices</h2>
        <p class="text-text-muted">
          Prices are highly volatile and can fall to zero. Only commit what you can afford to lose.
        </p>
      </section>
    </main>
  );
}
