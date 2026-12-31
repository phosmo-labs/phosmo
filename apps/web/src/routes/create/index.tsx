import type { RouteDefinition } from "@solidjs/router";

import { CreatePage } from "~/components/create/create-page";
import { getLaunchTerms } from "~/lib/launch-queries";

// Launching a token, `/create`. The server only knows what the contract asks
// for; the draft is in the visitor's browser.

export const route = {
  preload: () => {
    void getLaunchTerms();
  },
} satisfies RouteDefinition;

export default CreatePage;
