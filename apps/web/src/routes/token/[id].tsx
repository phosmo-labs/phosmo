import ArrowLeft from "@lucide/solid/icons/arrow-left";
import { type RouteDefinition, useParams } from "@solidjs/router";
import { httpStatus } from "@solidjs/web";
import { createMemo, Loading, Show } from "solid-js";

import { TokenNotFound } from "~/components/token/token-not-found";
import { TokenPage } from "~/components/token/token-page";
import { TokenPageSkeleton } from "~/components/token/token-page-skeleton";
import { parseTokenId } from "~/lib/token";
import { getToken, getTokenChart } from "~/lib/tokens";
import { paths } from "~/router";

// A token's page, `/token/<chain>-<address>` (tokenHref in lib/token.ts). One
// query fills it, with skeletons until it answers; the chart streams in by
// its own. A token in its countdown has no page yet, so its link ends in the
// not-found state.

export const route = {
  preload: ({ params }) => {
    const id = params.id ?? "";
    // A link that can't be a token is a 404 before anything is asked.
    if (!parseTokenId(id)) return httpStatus(404);
    void getToken(id);
    void getTokenChart(id, "all");
  },
} satisfies RouteDefinition;

export default function TokenRoute() {
  const params = useParams<{ id: string }>();
  const token = createMemo(() => (parseTokenId(params.id) ? getToken(params.id) : null));
  return (
    <main class="mx-auto flex w-full max-w-[83rem] flex-col gap-4 px-4 pt-3 md:gap-6 md:px-6 md:pt-6 lg:pb-16">
      <a
        href={paths()}
        class="-mx-2 -my-1.5 flex items-center gap-1.5 self-start rounded-md px-2 py-1.5 text-sm font-medium text-text-muted transition-colors duration-fast hover:text-text"
      >
        <ArrowLeft aria-hidden="true" class="size-4" />
        Discover
      </a>
      <Loading on={params.id} fallback={<TokenPageSkeleton />}>
        <Show when={token()} fallback={<Missing id={params.id} />}>
          {(found) => <TokenPage token={found()} />}
        </Show>
      </Loading>
    </main>
  );
}

function Missing(props: { id: string }) {
  // During SSR only, and only while the response hasn't started.
  httpStatus(404);
  return <TokenNotFound id={props.id} />;
}
