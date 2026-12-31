// The well-known tokens that nothing launched on Phosmo can be, and the rule
// that spots their names. Every token here was launched here, so a "USDC" is
// never Circle's: that is a fact, where the hint at a similar name
// (./same-name.ts) is only an observation. Both are explained in
// docs/design/name-checks.md; a change to the list or the rule goes there too.

import { nameKeys } from "./same-name";
import type { Token } from "./token";

type KnownToken = {
  /** Finishes the sentence "This isn't …". */
  label: string;
  /**
   * A token is flagged when its name or its ticker is one of these, however it
   * is written. Leave a word out when an honest token could use it: "Cake" and
   * "LINK" are words, "PancakeSwap" and "Chainlink" are one project's name.
   */
  words: string[];
  /** The real one on each network, where there is one. The sources are in the doc. */
  addresses?: Partial<Record<Token["chain"], string>>;
};

const knownTokens: KnownToken[] = [
  { label: "Monad's MON", words: ["MON", "Monad"] },
  {
    label: "Wrapped MON",
    words: ["WMON", "Wrapped MON"],
    addresses: { monad: "0x3bd359C1119dA7Da1D913D1C4D2B7c461115433A" },
  },
  {
    label: "aPriori's aprMON",
    words: ["aprMON", "aPriori Monad LST"],
    addresses: { monad: "0x0c65A0BC65a5D819235B71F554D210D3F80E0852" },
  },
  {
    label: "Magma's gMON",
    words: ["gMON"],
    addresses: { monad: "0x8498312A6B3CbD158bf0c93AbdCF29E6e4F55081" },
  },
  {
    label: "Kintsu's sMON",
    words: ["sMON", "Kintsu Staked Monad"],
    addresses: { monad: "0xA3227C5969757783154C60bF0bC1944180ed81B9" },
  },
  {
    label: "FastLane's shMON",
    words: ["shMON", "ShMonad"],
    addresses: { monad: "0x1B68626dCa36c7fE922fD2d55E4f631d962dE19c" },
  },

  // Dollars
  {
    label: "Circle's USDC",
    words: ["USDC", "USD Coin", "USDC.e"],
    addresses: { monad: "0x754704Bc059F8C67012fEd69BC8A327a5aafb603" },
  },
  {
    label: "Tether's USDT",
    words: ["USDT", "USDT0", "Tether", "Tether USD"],
    addresses: { monad: "0xe7cd86e13AC4309349F30B3435a9d337750fC82D" },
  },
  {
    label: "Agora's AUSD",
    words: ["AUSD", "Agora USD"],
    addresses: { monad: "0x00000000eFE302BEAA2b3e6e1b18d08D69a9012a" },
  },
  {
    label: "Ethena's USDe",
    words: ["USDe", "Ethena USDe"],
    addresses: { monad: "0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34" },
  },
  {
    label: "World Liberty's USD1",
    words: ["USD1", "World Liberty Financial USD"],
    addresses: { monad: "0x111111d2bf19e43C34263401e0CAd979eD1cdb61" },
  },
  { label: "DAI", words: ["DAI", "Dai Stablecoin"] },

  // Coins of other networks, and their wrapped versions
  { label: "Bitcoin", words: ["BTC", "Bitcoin"] },
  {
    label: "Wrapped Bitcoin",
    words: ["WBTC", "Wrapped BTC", "Wrapped Bitcoin"],
    addresses: { monad: "0x0555E30da8f98308EdB960aa94C0Db47230d2B9c" },
  },
  {
    label: "Coinbase's cbBTC",
    words: ["cbBTC", "Coinbase Wrapped BTC"],
    addresses: { monad: "0xd18B7EC58Cdf4876f6AFebd3Ed1730e4Ce10414b" },
  },
  { label: "Ethereum's ETH", words: ["ETH", "Ether", "Ethereum"] },
  {
    label: "Wrapped Ether",
    words: ["WETH", "Wrapped Ether"],
    addresses: { monad: "0xEE8c0E9f1BFFb4Eb878d8f15f368A02a35481242" },
  },
  { label: "Solana's SOL", words: ["SOL", "Solana", "Wrapped SOL"] },
  { label: "BNB", words: ["BNB", "Binance Coin"] },
  { label: "XRP", words: ["XRP"] },
  { label: "Dogecoin", words: ["DOGE", "Dogecoin"] },

  // Projects whose ticker is a word: only the project's own name counts.
  { label: "Chainlink's LINK", words: ["Chainlink", "Chainlink Token"] },
  { label: "PancakeSwap's CAKE", words: ["PancakeSwap", "PancakeSwap Token"] },
  { label: "Uniswap's UNI", words: ["Uniswap"] },
  { label: "Hyperliquid's HYPE", words: ["Hyperliquid"] },

  { label: "Phosmo's own token", words: ["Phosmo"] },
];

const bySpelling = new Map<string, KnownToken>();
const byDrawing = new Map<string, KnownToken>();
for (const known of knownTokens) {
  for (const word of known.words) {
    const { spelled, drawn } = nameKeys(word);
    bySpelling.set(spelled, known);
    byDrawing.set(drawn, known);
  }
}

/** The well-known token that has this name or ticker. */
function knownAs(text: string): KnownToken | undefined {
  const { spelled, drawn } = nameKeys(text);
  return bySpelling.get(spelled) ?? byDrawing.get(drawn);
}

/** What a token shares with a well-known one that it isn't. */
export type KnownMatch = {
  /** Finishes the sentence "This isn't …": "Circle's USDC". */
  label: string;
  shares: "name" | "ticker" | "name and ticker";
  /** The real one's address on this token's network. */
  address?: string;
};

/** The well-known token someone may take this one for. The name decides when its ticker is another one's. */
export function knownMatch(
  token: Pick<Token, "chain" | "name" | "ticker">,
): KnownMatch | undefined {
  const [named, ticked] = [knownAs(token.name), knownAs(token.ticker)];
  const known = named ?? ticked;
  if (!known) return undefined;
  const shares = !named ? "ticker" : named === ticked ? "name and ticker" : "name";
  return { label: known.label, shares, address: known.addresses?.[token.chain] };
}
