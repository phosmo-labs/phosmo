import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { testToken } from "~/components/discover/test-token";
import { TokenCard } from "~/components/discover/token-card";
import { TokenRows, TokenTable } from "~/components/discover/token-table";
import type { SimilarToken } from "~/lib/same-name";

import { SimilarTokenHint } from "./similar-token";

const similar: SimilarToken = {
  chain: "monad",
  address: "0x1111111111111111111111111111111111111111",
  name: "Fern Ling",
};

describe("<SimilarTokenHint />", () => {
  test("says that the names are similar, and links to the other token", () => {
    const { container } = render(() => <SimilarTokenHint similar={similar} />);
    expect(container).toHaveTextContent("Another token has a similar nameDid you mean Fern Ling?");
    expect(screen.getByRole("link", { name: "Fern Ling" })).toHaveAttribute(
      "href",
      `/token/monad/${similar.address}`,
    );
    // Part of the page, not news: a screen reader isn't interrupted.
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("a token without one says nothing", () => {
    expect(render(() => <SimilarTokenHint similar={undefined} />).container).toBeEmptyDOMElement();
  });
});

describe("<SimilarTokenIcon /> by the name", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const sort = { key: "new", dir: "desc" } as const;
  const token = testToken({ similar });
  const icon = () => screen.queryByRole("button", { name: "Another token has a similar name" });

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
  ])("%s has it outside the token's link, and leads nowhere else", (_, marked, unmarked) => {
    render(marked);
    flush();
    expect(icon()).toBeInTheDocument();
    expect(icon()?.closest("a")).toBeNull();
    expect(screen.queryByRole("link", { name: "Fern Ling" })).toBeNull();
    cleanup();
    render(unmarked);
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
    expect(screen.getByRole("tooltip")).toHaveTextContent("Another token has a similar name");
  });
});
