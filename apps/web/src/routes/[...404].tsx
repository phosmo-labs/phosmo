import { Title } from "@solidjs/meta";
import type { RouteDefinition } from "@solidjs/router";
import { httpStatus } from "@solidjs/web";

import { Button } from "~/components/ui/button";
import { paths } from "~/router";

// The catch-all route. httpStatus() sets the response status during SSR
// (a no-op in the browser); it runs in preload so the status code is set
// before the response head flushes.
export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

export default function NotFound() {
  return (
    <main class="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-4 pt-16 pb-24 text-center md:px-6 md:pt-24">
      <Title>Page not found - Phosmo</Title>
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
