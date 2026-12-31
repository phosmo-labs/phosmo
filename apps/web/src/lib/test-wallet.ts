// A mock wallet for tests: an EIP-1193 provider that announces itself through
// EIP-6963, as an installed extension does. No imports, so it can also be
// injected into a real browser page to try the flow by hand.

type Listener = (...args: never[]) => void;

type TestWalletOptions = {
  name?: string;
  rdns?: string;
  icon?: string;
  address?: string;
  chainId?: number;
  /** The site already has permission, from an earlier visit. */
  authorized?: boolean;
  /** What a request to connect or to switch gets: approval, a refusal, no answer yet, or "already open". */
  answer?: "approve" | "reject" | "hold" | "busy";
  /** Takes its permission back on request, as MetaMask does; true by default. */
  revokes?: boolean;
};

export const testAddress = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";

const rpcError = (code: number, message: string) => Object.assign(new Error(message), { code });

export function createTestWallet(options: TestWalletOptions = {}) {
  const info = {
    uuid: crypto.randomUUID(),
    name: options.name ?? "Test Wallet",
    rdns: options.rdns ?? "com.example.wallet",
    icon:
      options.icon ??
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%23246'/%3E%3C/svg%3E",
  };
  const listeners = new Map<string, Set<Listener>>();
  const requests: string[] = [];
  let accounts = [options.address ?? testAddress];
  let chainId = options.chainId ?? 143;
  let authorized = options.authorized ?? false;
  let locked = false;
  let held: { approve: () => void; reject: () => void } | undefined;

  const emit = (event: string, value: unknown) => {
    for (const listener of listeners.get(event) ?? []) listener(value as never);
  };
  const visible = () => (authorized && !locked ? accounts : []);

  async function ask() {
    const answer = wallet.answer;
    if (answer === "busy") throw rpcError(-32002, "Request already pending");
    if (answer === "reject") throw rpcError(4001, "User rejected the request");
    if (answer === "hold") {
      await new Promise<void>((resolve, reject) => {
        held = { approve: resolve, reject: () => reject(rpcError(4001, "User rejected")) };
      });
    }
    authorized = true;
    locked = false;
  }

  const provider = {
    async request({ method, params }: { method: string; params?: unknown }): Promise<unknown> {
      requests.push(method);
      switch (method) {
        case "eth_accounts":
          return visible();
        case "eth_chainId":
          return `0x${chainId.toString(16)}`;
        case "eth_requestAccounts":
          await ask();
          return visible();
        case "wallet_requestPermissions":
          await ask();
          return [{ parentCapability: "eth_accounts", caveats: [{ value: accounts }] }];
        case "wallet_revokePermissions":
          if (options.revokes === false) throw rpcError(-32601, "Method not found");
          authorized = false;
          return null;
        case "wallet_switchEthereumChain": {
          await ask();
          const [{ chainId: wanted }] = params as [{ chainId: string }];
          wallet.switchChain(Number(wanted));
          return null;
        }
        default:
          throw rpcError(-32601, "Method not found");
      }
    },
    on(event: string, listener: Listener) {
      const set = listeners.get(event) ?? new Set();
      listeners.set(event, set.add(listener));
    },
    removeListener(event: string, listener: Listener) {
      listeners.get(event)?.delete(listener);
    },
  };

  const announce = () => {
    window.dispatchEvent(
      new CustomEvent("eip6963:announceProvider", { detail: Object.freeze({ info, provider }) }),
    );
  };

  const wallet = {
    info,
    provider,
    /** Every method the page asked for, in order. */
    requests,
    answer: options.answer ?? "approve",
    /** Settles a request that `answer: "hold"` keeps waiting. */
    approve: () => held?.approve(),
    reject: () => held?.reject(),
    /** Announces it now and whenever the page asks. */
    install() {
      window.addEventListener("eip6963:requestProvider", announce);
      announce();
    },
    uninstall() {
      window.removeEventListener("eip6963:requestProvider", announce);
    },
    switchAccount(address: string) {
      accounts = [address];
      emit("accountsChanged", visible());
    },
    switchChain(id: number) {
      chainId = id;
      emit("chainChanged", `0x${id.toString(16)}`);
    },
    lock() {
      locked = true;
      emit("accountsChanged", []);
    },
    unlock() {
      locked = false;
      emit("accountsChanged", visible());
    },
  };
  return wallet;
}

export type TestWallet = ReturnType<typeof createTestWallet>;
