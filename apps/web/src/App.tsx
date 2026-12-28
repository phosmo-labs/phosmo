import { Meta, Title } from "@solidjs/meta";
import { Loading } from "solid-js";
// Typed client env, validated and baked in at build time (see env.ts).
import { env } from "virtual:solid-env/client";

import { AppShell } from "~/components/app/app-shell";
import { TokenLinkOrigin } from "~/components/discover/token-link";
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
          {/* What search results show under the title. A page with more to
              say sets its own, which replaces this one. */}
          <Meta
            name="description"
            content="Transparent, non-custodial launches for community tokens on Monad. Every pool is locked for good, and every token shows its score."
          />
          <TokenLinkOrigin>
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
          </TokenLinkOrigin>
          <Toaster />
        </>
      )}
    </Router>
  );
}
