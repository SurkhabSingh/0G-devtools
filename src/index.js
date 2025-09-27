export * from "./provider.js";
export * from "./wallet.js";
export * from "./contracts.js";
export * from "./events.js";

//packages/sdk/src/provider.js
import { JsonRpcProvider, WebSocketProvider } from "ethers";

/**
 * Create JSON-RPC & optional WS providers for 0G.
 * @param {{ rpcUrl: string, wsUrl?: string, chainId?: number, name?: string }} cfg
 */
export function createProviders(cfg) {
  if (!cfg?.rpcUrl) throw new Error("rpcUrl is required");
  const chain = {
    name: cfg.name ?? "0G",
    chainId: cfg.chainId ?? 99999, // replace with actual 0G chain id if known
  };
  const http = new JsonRpcProvider(cfg.rpcUrl, chain);
  const ws = cfg.wsUrl ? new WebSocketProvider(cfg.wsUrl, chain) : null;
  return { http, ws };
}

/** Get latest block number with retry. */
export async function getBlockNumber(provider) {
  return await provider.getBlockNumber();
}

/** Get a block (optionally by number or hash). */
export async function getBlock(provider, block) {
  return block ? provider.getBlock(block) : provider.getBlock("latest");
}
