// The wagmi half of the wallet connection. Loaded on demand by wallet.ts, in
// the browser only: never import it statically, or every visitor downloads
// wagmi and viem. Wallets are found through EIP-6963, where each one announces
// itself with a name and an icon.

import {
  connect,
  ConnectorAlreadyConnectedError,
  type Connector,
  createConfig,
  createStorage,
  disconnect,
  getConnections,
  hydrate,
  injected,
  reconnect,
  switchChain,
  watchConnection,
  watchConnectors,
} from "@wagmi/core";
import { type Address, http, type HttpTransport } from "viem";

import { type ChainId, chains } from "./chains";
import { safeStorage } from "./safe-storage";

/** A wallet the visitor can pick. */
export type WalletOption = {
  /** This wallet on this page, for connecting. */
  uid: string;
  /** The wallet's own id, like `io.rabby`, the same on every visit. */
  id: string;
  name: string;
  /** Its icon as a data URI, from the wallet itself: only ever show it in an `<img>`. */
  icon?: string;
};

export type WalletConnection = {
  address: Address;
  /** The network the wallet is on, which can be one Phosmo doesn't run on. */
  chainId: number;
  wallet: WalletOption;
};

/** `busy`: the wallet already shows a request and takes no second one. */
type Refusal = "rejected" | "busy" | "failed";
export type ConnectResult = "connected" | Refusal;
export type SwitchResult = "switched" | Refusal;

type WalletEvents = {
  onConnection: (connection: WalletConnection | null) => void;
  onWallets: (wallets: WalletOption[]) => void;
};

export type WalletClient = Awaited<ReturnType<typeof createWalletClient>>;

// The connector for a wallet that only sets window.ethereum and announces nothing.
const LEGACY_ID = "injected";

// EIP-1193 and EIP-1474 error codes.
const USER_REJECTED = 4001;
const REQUEST_ALREADY_OPEN = -32002;

/** How long a remembered wallet may take to announce itself, then to answer. */
const ANNOUNCE_MS = 1000;
const ANSWER_MS = 4000;

function refusalOf(error: unknown): Refusal {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === USER_REJECTED) return "rejected";
  if (code === REQUEST_ALREADY_OPEN) return "busy";
  return "failed";
}

const wait = (ms: number) => new Promise<undefined>((resolve) => setTimeout(resolve, ms));

function toOption({ uid, id, name, icon }: Connector): WalletOption {
  return {
    uid,
    id,
    name: id === LEGACY_ID ? "Browser wallet" : name,
    icon: icon?.trim().startsWith("data:image/") ? icon.trim() : undefined,
  };
}

function toOptions(connectors: readonly Connector[]): WalletOption[] {
  const announced = connectors.filter((connector) => connector.id !== LEGACY_ID);
  const legacyOnly = announced.length === 0 && "ethereum" in window;
  return (legacyOnly ? connectors : announced).map(toOption);
}

export async function createWalletClient(events: WalletEvents) {
  const config = createConfig({
    chains,
    // No request goes through these yet: connecting only talks to the wallet.
    transports: Object.fromEntries(chains.map((chain) => [chain.id, http()])) as Record<
      ChainId,
      HttpTransport
    >,
    connectors: [injected()],
    storage: createStorage({ key: "phosmo", storage: safeStorage }),
    // Not for a server: it makes `hydrate` below load the storage and then
    // collect every wallet, so one that announces itself in between isn't lost.
    ssr: true,
  });
  await hydrate(config, { reconnectOnMount: false }).onMount();

  // After Disconnect, a wallet that can't take its permission back connects
  // again by itself when the visitor switches accounts in it. It is refused
  // until they connect again.
  let refused = false;

  async function disconnectAll() {
    refused = true;
    // All of them: with one gone, wagmi moves on to the next.
    for (const { connector } of getConnections(config)) {
      await disconnect(config, { connector }).catch(() => {});
    }
  }

  const unwatchConnection = watchConnection(config, {
    onChange(connection) {
      if (connection.status === "connected") {
        if (refused) {
          void disconnectAll();
          return;
        }
        const { address, chainId, connector } = connection;
        events.onConnection({ address, chainId, wallet: toOption(connector) });
      } else if (connection.status === "disconnected") {
        events.onConnection(null);
      }
    },
  });
  const unwatchWallets = watchConnectors(config, {
    onChange: (connectors) => events.onWallets(toOptions(connectors)),
  });
  events.onWallets(toOptions(config.connectors));

  function findConnector(id: string): Promise<Connector | undefined> {
    const find = () => config.connectors.find((connector) => connector.id === id);
    const found = find();
    if (found) return Promise.resolve(found);
    let unwatch = () => {};
    const announced = new Promise<Connector>((resolve) => {
      unwatch = watchConnectors(config, {
        onChange() {
          const connector = find();
          if (connector) resolve(connector);
        },
      });
    });
    return Promise.race([announced, wait(ANNOUNCE_MS)]).finally(unwatch);
  }

  return {
    async connect(uid: string): Promise<ConnectResult> {
      const connector = config.connectors.find((candidate) => candidate.uid === uid);
      if (!connector) return "failed";
      refused = false;
      try {
        await connect(config, { connector });
        return "connected";
      } catch (error) {
        if (error instanceof ConnectorAlreadyConnectedError) return "connected";
        return refusalOf(error);
      }
    },
    /** Asks the wallet to move to one of our networks, and to add it if it doesn't know it. */
    async switchTo(chainId: ChainId): Promise<SwitchResult> {
      try {
        await switchChain(config, { chainId });
        return "switched";
      } catch (error) {
        return refusalOf(error);
      }
    },
    /**
     * Connects to the wallet of the last visit without asking, if it still
     * allows it. Only that one, so another wallet with an old permission never
     * takes its place. A wallet that answers late (it was locked) still
     * connects, through `onConnection`.
     */
    async reconnect(id: string): Promise<void> {
      const connector = await findConnector(id);
      const connections = connector
        ? await Promise.race([reconnect(config, { connectors: [connector] }), wait(ANSWER_MS)])
        : undefined;
      if (!connections?.length) events.onConnection(null);
    },
    disconnect: disconnectAll,
    stop() {
      unwatchConnection();
      unwatchWallets();
      config._internal.mipd?.destroy();
    },
  };
}
