import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { testToken } from "~/components/discover/test-token";
import { TokenCard } from "~/components/discover/token-card";
import { TokenRows, TokenTable } from "~/components/discover/token-table";
import type { OlderToken } from "~/lib/same-name";

import { OlderTokenHint } from "./older-token";

const HOUR = 60 * 60_000;

const older: OlderToken = {
  chain: "monad",
  address: "0x1111111111111111111111111111111111111111",
  name: "Fern Ling",
  shares: "both",
  by: 80 * HOUR,
};

describe("<OlderTokenHint />", () => {
  test("says what the older token has too, and links to it", () => {
    const { container } = render(() => <OlderTokenHint older={older} />);
    expect(container).toHaveTextContent(
      "An older token has this name and tickerDid you mean Fern Ling? It's 3 days older.",
    );
    expect(screen.getByRole("link", { name: "Fern Ling" })).toHaveAttribute(
      "href",
      `/token/monad/${older.address}`,
    );
    // Part of the page, not news: a screen reader isn't interrupted.
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("a token without an older one says nothing", () => {
    expect(render(() => <OlderTokenHint older={undefined} />).container).toBeEmptyDOMElement();
  });
});

describe("<OlderTokenIcon /> by the name", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const sort = { key: "new", dir: "desc" } as const;
  const token = testToken({ older });
  const icon = () =>
    screen.queryByRole("button", { name: "An older token has this name and ticker" });

  test.each([
    ["a card", () => <TokenCard token={token} />, () => <TokenCard token={testToken()} />],
    [
      "the table",
      () => <TokenTable tokens={[token]} sort={sort} onSort={() => {}} />,
      () => <TokenTable tokens={[testToken()]} sort={sort} onSort={() => {}} />,
    ],
    [
      "a phone's rows",
      () => <TokenRows tokens={[token]} sort={sort} />,
      () => <TokenRows tokens={[testToken()]} sort={sort} />,
    ],
  ])("%s has it, outside the token's link, and only with an older token", (_, later, oldest) => {
    render(later);
    flush();
    expect(icon()).toBeInTheDocument();
    expect(icon()?.closest("a")).toBeNull();
    expect(screen.queryByRole("link", { name: "Fern Ling" })).toBeNull();
    cleanup();
    render(oldest);
    flush();
    expect(icon()).toBeNull();
  });

  test("its tip says the same", () => {
    render(() => <TokenCard token={token} />);
    flush();
    fireEvent.pointerEnter(icon()!, { pointerType: "mouse" });
    flush();
    vi.advanceTimersByTime(1_000);
    flush();
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "An older token has this name and ticker",
    );
  });
});
