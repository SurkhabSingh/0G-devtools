import { Wallet, parseEther } from "ethers";
import { createProviders } from "./provider.js";

/**
 * Create a signer (wallet) connected to 0G RPC.
 * @param {{ privateKey: string, rpcUrl: string, chainId?: number, name?: string }} cfg
 */
export function createWallet(cfg) {
  const { http } = createProviders(cfg);
  const wallet = new Wallet(cfg.privateKey, http);
  return { wallet, provider: http };
}

/** Convenience: send native token (e.g., 0G gas coin). */
export async function sendNative({ wallet, to, valueEth, overrides = {} }) {
  const tx = await wallet.sendTransaction({
    to,
    value: parseEther(String(valueEth)),
    ...overrides,
  });
  return await tx.wait();
}
