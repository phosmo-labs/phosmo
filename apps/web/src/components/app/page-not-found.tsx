import { PageMeta } from "~/components/app/page-meta";
import { Button } from "~/components/ui/button";
import { paths } from "~/router";

/** For an address that leads nowhere, or to a page that is switched off. The route sets the 404 status. */
export function PageNotFound() {
  return (
    <main class="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-4 pt-16 pb-24 text-center md:px-6 md:pt-24">
      <PageMeta title="Page not found" />
      <div class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">Page not found</h1>
        <p class="text-lg text-balance text-text-muted">
          This link leads nowhere. The page may have moved, or the address has a typo.
        </p>
      </div>
      <Button href={paths()}>Back to Discover</Button>
    </main>
  );
}
