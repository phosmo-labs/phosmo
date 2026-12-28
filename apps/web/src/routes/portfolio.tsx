import type { RouteDefinition } from "@solidjs/router";

import { PortfolioPage } from "~/components/portfolio/portfolio-page";
import { getPortfolio } from "~/lib/tokens";
import { walletState } from "~/lib/wallet";

// The connected wallet's own page, `/portfolio`. Only a browser with a
// connected wallet can fill it, so nothing is asked on the server.

export const route = {
  preload: () => {
    if (walletState().status === "connected") void getPortfolio();
  },
} satisfies RouteDefinition;

export default PortfolioPage;
