import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { testToken } from "~/components/discover/test-token";
import { TokenCard } from "~/components/discover/token-card";
import { TokenRows, TokenTable } from "~/components/discover/token-table";
import type { KnownMatch } from "~/lib/known-tokens";
import type { SimilarToken } from "~/lib/same-name";

import { NameHint } from "./name-hint";

const similar: SimilarToken = {
  chain: "monad",
  address: "0x1111111111111111111111111111111111111111",
  name: "Fern Ling",
};
const known: KnownMatch = {
  label: "Circle's USDC",
  shares: "name and ticker",
  address: "0x2222222222222222222222222222222222222222",
};

describe("<NameHint />", () => {
  const box = (token: Parameters<typeof testToken>[0]) =>
    render(() => <NameHint token={testToken(token)} />).container;

  test("says that the names are similar, and links to the other token", () => {
    expect(box({ similar })).toHaveTextContent(
      "Another token has a similar nameDid you mean Fern Ling? Learn more",
    );
    expect(screen.getByRole("link", { name: "Fern Ling" })).toHaveAttribute(
      "href",
      `/token/monad/${similar.address}`,
    );
    // Part of the page, not news: a screen reader isn't interrupted.
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("says which well-known token it isn't, and where the real one is", () => {
    expect(box({ known })).toHaveTextContent(
      "This isn't Circle's USDCIt only shares the name and ticker. The real one is",
    );
    expect(screen.getByRole("link", { name: /Monadscan/ }).getAttribute("href")).toContain(
      `/address/${known.address}`,
    );
  });

  test("a well-known one that isn't on this network has no address to show", () => {
    const container = box({ known: { label: "Bitcoin", shares: "ticker" } });
    expect(container).toHaveTextContent("This isn't BitcoinIt only shares the ticker.");
    expect(container).not.toHaveTextContent("The real one");
    expect(screen.queryByRole("link", { name: /Monadscan/ })).toBeNull();
  });

  test("both lead to what they mean, beside the form they stand in", () => {
    for (const token of [{ known }, { similar }]) {
      box(token);
      const link = screen.getByRole("link", { name: /^Learn more\s*\(opens in a new tab\)/ });
      expect(link).toHaveAttribute("href", "/how-it-works#names");
      expect(link).toHaveAttribute("target", "_blank");
      cleanup();
    }
  });

  test("the well-known one is said alone", () => {
    expect(box({ known, similar })).not.toHaveTextContent("similar");
  });

  test("a token with a name of its own says nothing", () => {
    expect(box({})).toBeEmptyDOMElement();
  });
});

describe("<NameHintIcon /> by the name", () => {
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

  test("a well-known name is named, and in the warning's colour", () => {
    render(() => <TokenCard token={testToken({ known, similar })} />);
    expect(icon()).toBeNull();
    expect(screen.getByRole("button", { name: "This isn't Circle's USDC" })).toHaveClass(
      "text-warning-text",
    );
  });
});
