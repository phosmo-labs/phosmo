// Whether a wallet is connected. There is no wallet connection yet, so this
// is the one place the app asks: Discover's hero shows while it answers
// false. Wallet connect replaces the body (and components/app/wallet-button.tsx);
// the callers stay.

export function isWalletConnected(): boolean {
  return false;
}
