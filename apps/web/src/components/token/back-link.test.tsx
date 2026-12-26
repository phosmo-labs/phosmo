import { createRouter } from "@solidjs/router";
import { cleanup, fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { ListUrl, TokenLink, type TokenLinkState } from "~/components/discover/token-link";

import { BackLink } from "./back-link";

const token = "/token/monad/0x0b9c5f502a39b0bbd1ede30d12a26eae1f03ac56";

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

/** A token's page in its own history entry, as opened from `list`. */
function open(list?: string) {
  history.pushState(list ? ({ list } satisfies TokenLinkState) : null, "", token);
  const Router = createRouter({
    routes: [{ path: "/token/:chain/:address", component: BackLink }],
  });
  render(() => <Router />);
}
const link = () => screen.findByRole("link", { name: "Back to Discover" });

describe("<BackLink />", () => {
  test("keeps the list's address, with its filters", async () => {
    open("/?show=new&view=table");
    await waitFor(async () =>
      expect(await link()).toHaveAttribute("href", "/?show=new&view=table"),
    );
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

  test("a new tab opened from a list leads to that list", async () => {
    vi.spyOn(document, "referrer", "get").mockReturnValue(`${location.origin}/?q=hoot`);
    open();
    await waitFor(async () => expect(await link()).toHaveAttribute("href", "/?q=hoot"));
  });

  test.each(["", "https://example.com/?q=hoot"])("from %j it leads to Discover", async (from) => {
    vi.spyOn(document, "referrer", "get").mockReturnValue(from);
    open();
    expect(await link()).toHaveAttribute("href", "/");
  });
});

describe("<TokenLink />", () => {
  test("carries the list it is in, and nothing outside one", () => {
    render(() => (
      <>
        <ListUrl value={() => "/?show=top"}>
          <TokenLink token={{ chain: "monad", address: "0xa" }}>In a list</TokenLink>
        </ListUrl>
        <TokenLink token={{ chain: "monad", address: "0xb" }}>On its own</TokenLink>
      </>
    ));
    const inList = screen.getByRole("link", { name: "In a list" });
    expect(inList).toHaveAttribute("href", "/token/monad/0xa");
    expect(JSON.parse(inList.getAttribute("state") ?? "")).toEqual({ list: "/?show=top" });
    expect(screen.getByRole("link", { name: "On its own" })).not.toHaveAttribute("state");
  });
});
