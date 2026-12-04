import { Title } from "@solidjs/meta";
import type { RouteDefinition } from "@solidjs/router";
import { For, Show, createMemo } from "solid-js";

import Counter from "../components/Counter";
import { getCurrentUser, getUsers, login, logout } from "../lib/users";
import logo from "../logo.svg";
import { paths } from "../router";

// The preload starts these fetches as navigation begins — and it doubles as
// the page's single-flight manifest: after a mutation, the server reruns it
// to put the refreshed data on the action response itself.
export const route = {
  preload: () => {
    void getCurrentUser();
    void getUsers();
  },
} satisfies RouteDefinition;

// Dev only. Vite replaces import.meta.env.DEV with false in production builds.
// Decide here at module level, not with `{import.meta.env.DEV && …}` in JSX:
// Solid wraps JSX conditions in a memo, which keeps the dead branch in the bundle.
const WorkbenchLink = import.meta.env.DEV
  ? () => (
      <a
        href={paths.dev.ui()}
        class="font-semibold text-accent-text underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] transition-colors duration-fast hover:decoration-accent-text"
      >
        UI Workbench
      </a>
    )
  : () => null;

export default function Home() {
  // Server-function reads: the signed-in user comes off the session cookie
  // (see src/server/session.ts); the user list feeds the sign-in form.
  const me = createMemo(() => getCurrentUser());
  const users = createMemo(() => getUsers());

  return (
    <main class="flex flex-col items-center gap-4 px-4 py-12 text-center">
      <Title>Home - Solid App</Title>
      <img src={logo} class="h-[24vmin]" alt="Solid logo" />
      <h1 class="text-3xl font-semibold">Hello Solid!</h1>
      <Counter />
      <p>
        Edit <code class="font-mono text-sm">src/routes/index.tsx</code> and save to reload.
      </p>
      {/* The session pillar: login/logout are form actions posting to server
          functions — plain form posts, so they work before hydration too. */}
      <Show
        when={me()}
        fallback={
          <form action={login} method="post" class="flex items-center gap-2">
            <select name="id" class="rounded-md border border-border bg-surface px-3 py-2 text-sm">
              <For each={users()}>{(user) => <option value={user.id}>{user.name}</option>}</For>
            </select>
            <button
              type="submit"
              class="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-fg transition-colors duration-fast hover:bg-accent-hover active:bg-accent-pressed"
            >
              Sign in
            </button>
          </form>
        }
      >
        {(user) => (
          <form action={logout} method="post" class="flex items-center gap-2">
            Signed in as {user().name}.
            <button
              type="submit"
              class="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-fg transition-colors duration-fast hover:bg-accent-hover active:bg-accent-pressed"
            >
              Sign out
            </button>
          </form>
        )}
      </Show>
      <a
        href="https://v2.solidjs.com/"
        target="_blank"
        rel="noopener noreferrer"
        class="font-semibold text-accent-text underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] transition-colors duration-fast hover:decoration-accent-text"
      >
        Learn Solid
      </a>
      <WorkbenchLink />
    </main>
  );
}
