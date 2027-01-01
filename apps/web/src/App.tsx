import { Loading } from "solid-js";

import { AppShell } from "~/components/app/app-shell";
import { AuctionsProvider } from "~/components/app/auctions";
import { LinkOrigin } from "~/components/app/link-origin";
import { SiteMeta } from "~/components/app/page-meta";
import { Spinner } from "~/components/ui/spinner";
import { Toaster } from "~/components/ui/toast";

import { Router } from "./router";

import "~/styles/app.css";

export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <SiteMeta />
          <AuctionsProvider>
            <LinkOrigin>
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
            </LinkOrigin>
          </AuctionsProvider>
          <Toaster />
        </>
      )}
    </Router>
  );
}
