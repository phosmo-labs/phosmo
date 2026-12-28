import { type RouteDefinition, useParams } from "@solidjs/router";
import { httpStatus } from "@solidjs/web";
import { createMemo, Loading, Match, Show, Switch } from "solid-js";

import { BackLink } from "~/components/token/back-link";
import { CountdownPage } from "~/components/token/countdown-page";
import { RefundPage } from "~/components/token/refund-page";
import { TokenNotFound } from "~/components/token/token-not-found";
import { TokenPage } from "~/components/token/token-page";
import { TokenPageSkeleton } from "~/components/token/token-page-skeleton";
import { asCountdown, asLaunched, asMissed, tokenFromParams } from "~/lib/token";
import { getToken, getTokenChart } from "~/lib/tokens";

// A token's page, `/token/<chain>/<address>` (tokenHref in lib/token.ts). One
// query fills it, with skeletons until it answers; the chart streams in by
// its own. The token's state picks the page: launched, in its countdown, or
// after one that missed its minimum raise.

export const route = {
  preload: ({ params }) => {
    const link = tokenFromParams(params);
    // A link that can't be a token's is a 404 before anything is asked.
    if (!link) return httpStatus(404);
    void getToken(link.id);
    void getTokenChart(link.id, "all");
  },
} satisfies RouteDefinition;

export default function TokenRoute() {
  const params = useParams<{ chain: string; address: string }>();
  const link = createMemo(() => tokenFromParams(params));
  const token = createMemo(() => {
    const id = link()?.id;
    return id ? getToken(id) : null;
  });
  return (
    <main class="mx-auto flex w-full max-w-[83rem] flex-col gap-4 px-4 pt-5 roomy md:gap-6 md:px-6 md:pt-7 lg:pb-16">
      <BackLink />
      <Loading on={link()?.id} fallback={<TokenPageSkeleton />}>
        <Show when={token()} fallback={<Missing address={link()?.address} />}>
          {(found) => (
            <Switch>
              <Match when={asLaunched(found())}>
                {(launched) => <TokenPage token={launched()} />}
              </Match>
              <Match when={asCountdown(found())}>
                {(running) => <CountdownPage token={running()} />}
              </Match>
              <Match when={asMissed(found())}>{(missed) => <RefundPage token={missed()} />}</Match>
            </Switch>
          )}
        </Show>
      </Loading>
    </main>
  );
}

function Missing(props: { address?: string }) {
  // During SSR only, and only while the response hasn't started.
  httpStatus(404);
  return <TokenNotFound address={props.address} />;
}
