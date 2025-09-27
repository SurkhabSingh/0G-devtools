// packages/sdk/src/contracts.js
import { ContractFactory, Interface, Contract } from "ethers";
import { createProviders } from "./provider.js";

/**
 * Deploy a contract.
 * @param {{
 *   rpcUrl: string,
 *   privateKey: string,
 *   abi: any[],
 *   bytecode: string,           // 0x...
 *   constructorArgs?: any[],
 *   overrides?: object          // gasLimit, gasPrice, maxFeePerGas, maxPriorityFeePerGas
 * }} cfg
 * @returns {Promise<{address: string, txHash: string}>}
 */
export async function deployContract(cfg) {
  const { http } = createProviders({ rpcUrl: cfg.rpcUrl });
  const factory = new ContractFactory(
    new Interface(cfg.abi),
    cfg.bytecode,
    (await import("ethers")).Wallet.createRandom().connect(http)
  );
  // replace random with your provided PK signer
  const { Wallet } = await import("ethers");
  const signer = new Wallet(cfg.privateKey, http);

  const fac = new ContractFactory(new Interface(cfg.abi), cfg.bytecode, signer);
  const contract = await fac.deploy(
    ...(cfg.constructorArgs ?? []),
    cfg.overrides ?? {}
  );
  const receipt = await contract.deploymentTransaction().wait();
  return { address: contract.target, txHash: receipt.hash };
}

/**
 * Call a read method.
 * @param {{ rpcUrl: string, address: string, abi: any[], functionName: string, args?: any[] }} cfg
 */
export async function callRead(cfg) {
  const { http } = createProviders({
    rpcUrl: cfg.rpcUrl,
    chainId: cfg.chainId,
  });
  const contract = new Contract(cfg.address, cfg.abi, http);
  return await contract[cfg.functionName](...(cfg.args ?? []));
}

/**
 * Send a write tx using private key.
 * @param {{ rpcUrl: string, privateKey: string, address: string, abi: any[], functionName: string, args?: any[], overrides?: object }} cfg
 */
export async function sendWrite(cfg) {
  const { Wallet } = await import("ethers");
  const { http } = createProviders({ rpcUrl: cfg.rpcUrl });
  const signer = new Wallet(cfg.privateKey, http);
  const contract = new Contract(cfg.address, cfg.abi, signer);
  const tx = await contract[cfg.functionName](
    ...(cfg.args ?? []),
    cfg.overrides ?? {}
  );
  return await tx.wait();
}
