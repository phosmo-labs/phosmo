import { Title } from "@solidjs/meta";
import { Loading } from "solid-js";
// Typed client env, validated and baked in at build time (see env.ts).
import { env } from "virtual:solid-env/client";

import { AppShell } from "~/components/app/app-shell";
import { Spinner } from "~/components/ui/spinner";
import { Toaster } from "~/components/ui/toast";

import { Router } from "./router";

import "~/styles/app.css";

export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <Title>{env.VITE_APP_NAME}</Title>
          <AppShell>
            <Loading
              fallback={
                <main class="flex justify-center p-12">
                  <Spinner />
                </main>
              }
            >
              {props.children}
            </Loading>
          </AppShell>
          <Toaster />
        </>
      )}
    </Router>
  );
}
