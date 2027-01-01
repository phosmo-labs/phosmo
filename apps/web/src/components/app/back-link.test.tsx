import { createRouter } from "@solidjs/router";
import { cleanup, fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { TokenLink } from "~/components/discover/token-link";
import { Button } from "~/components/ui/button";

import { BackLink } from "./back-link";
import { LinkOrigin, type OriginState, useOriginRef } from "./link-origin";

const token = "/token/monad/0x0b9c5f502a39b0bbd1ede30d12a26eae1f03ac56";

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

/** A token's page in its own history entry, as opened from another page. */
function open(from?: string) {
  history.pushState(from ? ({ from } satisfies OriginState) : null, "", token);
  const Router = createRouter({
    routes: [{ path: "/token/:chain/:address", component: BackLink }],
  });
  render(() => <Router />);
}
const link = () => screen.findByRole("link", { name: "Back" });

describe("<BackLink />", () => {
  test.each(["/?show=new&view=table", "/portfolio"])("leads back to %s", async (from) => {
    open(from);
    await waitFor(async () => expect(await link()).toHaveAttribute("href", from));
  });

  test("says Back wherever it leads, so the word never changes once it is drawn", async () => {
    open();
    expect((await link()).textContent).toBe("Back");
    cleanup();
    open("/?show=new");
    expect((await link()).textContent).toBe("Back");
  });

  test("a click goes back in history; one for a new tab doesn't", async () => {
    history.replaceState(null, "", "/?q=fern");
    open("/?q=fern");
    const back = await link();
    await waitFor(() => expect(back).toHaveAttribute("href", "/?q=fern"));
    const go = vi.spyOn(history, "go").mockImplementation(() => {});
    // jsdom can't open a link in a new tab: stop it once BackLink has seen it.
    const stop = (event: Event) => event.preventDefault();
    window.addEventListener("click", stop, { once: true });
    fireEvent.click(back, { metaKey: true });
    expect(go).not.toHaveBeenCalled();
    fireEvent.click(back);
    expect(go).toHaveBeenCalledWith(-1);
  });

  test.each(["/?q=hoot", "/portfolio"])("a new tab opened from %s leads there", async (from) => {
    vi.spyOn(document, "referrer", "get").mockReturnValue(location.origin + from);
    open();
    await waitFor(async () => expect(await link()).toHaveAttribute("href", from));
  });

  test.each([
    ["a pasted link", ""],
    ["another site", "https://example.com/portfolio"],
    ["the token's own page", location.origin + token],
    ["an address that would be another site's as a link", `${location.origin}//example.com/`],
  ])("from %s it leads to Discover", async (_, from) => {
    vi.spyOn(document, "referrer", "get").mockReturnValue(from);
    open();
    const back = await link();
    // Past the first render, which links to Discover in every case.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(back).toHaveAttribute("href", "/");
  });
});

describe("useOriginRef", () => {
  test("a button that leads to Create carries the page it is on", async () => {
    history.replaceState(null, "", "/portfolio");
    const Launch = () => {
      const origin = useOriginRef();
      return (
        <Button href="/create" ref={origin}>
          Launch
        </Button>
      );
    };
    const Router = createRouter({ routes: [{ path: "/portfolio", component: Launch }] });
    render(() => <Router>{(props) => <LinkOrigin>{props.children}</LinkOrigin>}</Router>);
    const launch = await screen.findByRole("link", { name: "Launch" });
    expect(JSON.parse(launch.getAttribute("state") ?? "")).toEqual({ from: "/portfolio" });
  });
});

describe("<TokenLink />", () => {
  const link = () => <TokenLink token={{ chain: "monad", address: "0xa" }}>Fernling</TokenLink>;

  test.each(["/?show=top", "/portfolio"])("on %s it carries that page", async (page) => {
    history.replaceState(null, "", page);
    const Router = createRouter({
      routes: ["/", "/portfolio"].map((path) => ({ path, component: link })),
    });
    render(() => <Router>{(props) => <LinkOrigin>{props.children}</LinkOrigin>}</Router>);
    const fernling = await screen.findByRole("link", { name: "Fernling" });
    expect(fernling).toHaveAttribute("href", "/token/monad/0xa");
    expect(JSON.parse(fernling.getAttribute("state") ?? "")).toEqual({ from: page });
  });

  test("on its own it carries nothing", () => {
    render(link);
    expect(screen.getByRole("link", { name: "Fernling" })).not.toHaveAttribute("state");
  });
});
