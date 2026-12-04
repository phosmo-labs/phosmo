import { Title } from "@solidjs/meta";
import type { RouteDefinition } from "@solidjs/router";
import { httpStatus } from "@solidjs/web";

// The catch-all route. httpStatus() sets the response status during SSR
// (a no-op in the browser); it runs in preload so the status code is set
// before the response head flushes.
export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

export default function NotFound() {
  return (
    <main class="px-4 py-12 text-center">
      <Title>Not Found - Solid App</Title>
      <h1 class="mb-4 text-3xl font-semibold">Page Not Found</h1>
      <p>
        Visit{" "}
        <a
          href="https://docs.solidjs.com"
          target="_blank"
          rel="noreferrer"
          class="font-semibold text-accent-text underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] transition-colors duration-fast hover:decoration-accent-text"
        >
          docs.solidjs.com
        </a>{" "}
        to learn how to build Solid apps.
      </p>
    </main>
  );
}
