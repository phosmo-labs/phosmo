import { Title } from "@solidjs/meta";
import { Loading } from "solid-js";
// Typed client env, validated and baked in at build time (see env.ts).
import { env } from "virtual:solid-env/client";

import { Toaster } from "~/components/ui/toast";

import { paths, Router } from "./router";

import "~/styles/app.css";

// Demo navigation, styled with tokens until real pages replace it.
const navLink =
  "rounded-md px-3 py-1.5 text-sm font-semibold text-text-muted transition-colors duration-fast hover:bg-surface-hover hover:text-text aria-[current=page]:text-text";

export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <Title>{env.VITE_APP_NAME}</Title>
          <nav class="flex justify-center gap-1 border-b border-border bg-surface p-3">
            <a href={paths()} class={navLink}>
              Home
            </a>
            <a href={paths.users()} class={navLink}>
              Users
            </a>
          </nav>
          <Loading fallback={<main class="p-12 text-center">Loading…</main>}>
            {props.children}
          </Loading>
          <Toaster />
        </>
      )}
    </Router>
  );
}
