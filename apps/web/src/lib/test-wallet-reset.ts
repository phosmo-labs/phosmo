// Takes a test's wallet away again. Test files share wallet.ts and the
// browser's storage (AGENTS.md, "State shared between files"), and wagmi still
// writes to that storage after a test has ended.

import { disconnectWallet, findWallets, startWallet } from "./wallet";

/** After each test with a wallet, once its page is gone: none connected, none found, nothing stored. */
export async function resetWallet() {
  // A client that is still loading would write once it is there.
  await findWallets();
  disconnectWallet();
  // Forgets the wallets it found, and stops the client.
  startWallet()();
  // The mock wallet answers at once, so by the next turn wagmi has written its last.
  await new Promise((resolve) => setTimeout(resolve));
  localStorage.clear();
}
