// Which mock founders are the same wallet, so a wallet's page has a history
// to show. A founder with a name is one wallet on every token already; the
// ones without a name are told apart by the token and their place on it
// (founderAddress in ./tokens-mock.ts). Only tokens-mock.ts imports this.

import "server-only";

/** "<token> <place>", the first of each being the one the address comes from. */
const sameWallet = [
  // The wallet of the portfolio (./portfolio-mock.ts): one lock is releasing, one holds.
  ["Juniper 0", "Fernling 1"],
  // Every state a founder's token can be in, alone and with others.
  ["Quarry 0", "Glow Worm 0", "Soot 0", "Cinder 0", "Mudlark 0"],
  // Names that others had first, each launched alone and without a lock.
  ["FERNLING 0", "H00t 0", "USD Coin 0"],
];

const firsts = new Map(sameWallet.flatMap(([first, ...rest]) => rest.map((key) => [key, first])));

/** What a founder without a name draws their address from: the token and place, or the first of the same wallet. */
export function founderSeed(token: string, index: number): string {
  const key = `${token} ${index}`;
  return (firsts.get(key) ?? key).replace(/ (\d+)$/, " founder $1");
}
