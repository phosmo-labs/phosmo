import type { RouteDefinition } from "@solidjs/router";

import { AllTokens } from "~/components/discover/all-tokens";
import { allTokensFilter } from "~/components/discover/list-params";
import { getAllTokens } from "~/lib/tokens";

// Every token, page by page, and what the header's search finds: `/tokens`.
// The filter, the page and the search live in the URL (lib/tokens.ts).

export const route = {
  preload: ({ location }) => void getAllTokens(allTokensFilter(location.search)),
} satisfies RouteDefinition;

export default AllTokens;
