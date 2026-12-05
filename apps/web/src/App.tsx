import { Title } from "@solidjs/meta";
import { Loading } from "solid-js";
// Typed client env, validated and baked in at build time (see env.ts).
import { env } from "virtual:solid-env/client";

import { NavLink } from "~/components/ui/nav-link";
import { Toaster } from "~/components/ui/toast";

import { paths, Router } from "./router";

import "~/styles/app.css";

export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <Title>{env.VITE_APP_NAME}</Title>
          {/* Demo navigation until real pages replace it. */}
          <nav
            aria-label="Main"
            class="flex justify-center gap-1 border-b border-border bg-surface p-3"
          >
            <NavLink href={paths()}>Home</NavLink>
            <NavLink href={paths.users()}>Users</NavLink>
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
