import type { RouteDefinition } from "@solidjs/router";
import type { ParentProps } from "solid-js";
import { For, createMemo } from "solid-js";

import { getUsers } from "../lib/users";
import { paths } from "../router";

export const route = {
  preload: () => void getUsers(),
} satisfies RouteDefinition;

// A layout route: pairing users.tsx with the users/ directory nests every
// page inside it under this component.
export default function UsersLayout(props: ParentProps) {
  // Data loading through a server function: on the server a direct call,
  // in the browser a typed fetch (see src/lib/users.ts).
  const users = createMemo(() => getUsers());

  return (
    <main class="px-4 py-12 text-center">
      <h1 class="mb-4 text-3xl font-semibold">Users</h1>
      <nav class="mb-8 flex flex-wrap justify-center gap-1.5" aria-label="Users">
        <For each={users()}>
          {(user) => (
            <a
              href={paths.users(user.id)}
              class="rounded-md px-3 py-1.5 text-accent-text transition-colors duration-fast hover:bg-accent-subtle aria-[current=page]:bg-accent-subtle"
            >
              {user.name}
            </a>
          )}
        </For>
      </nav>
      {props.children}
    </main>
  );
}
