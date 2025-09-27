// packages/sdk/src/events.js
import { Interface } from "ethers";
import { createProviders } from "./provider.js";
import { withRetry } from "./utils/retry.js";

/**
 * Get past logs (optionally filtered by event name).
 * @param {{
 *   rpcUrl: string,
 *   address: string,
 *   abi: any[],
 *   eventName?: string,
 *   fromBlock?: number | string,
 *   toBlock?: number | string
 * }} cfg
 */
export async function getPastEvents(cfg) {
  const { http } = createProviders({
    rpcUrl: cfg.rpcUrl,
    chainId: cfg.chainId,
  });
  const iface = new Interface(cfg.abi);

  const filter = {
    address: cfg.address,
    fromBlock: cfg.fromBlock ?? 0,
    toBlock: cfg.toBlock ?? "latest",
    topics: cfg.eventName
      ? [iface.getEvent(cfg.eventName).topicHash]
      : undefined,
  };

  const logs = await withRetry(() => http.getLogs(filter));
  return logs.map((log) => {
    let parsed = null;
    try {
      parsed = iface.parseLog(log);
    } catch {}
    return { ...log, parsed };
  });
}

/**
 * Watch events: prefers WS; falls back to polling.
 * @param {{
 *   rpcUrl: string,
 *   wsUrl?: string,
 *   address: string,
 *   abi: any[],
 *   eventName?: string,
 *   fromBlock?: number,
 *   pollIntervalMs?: number,
 *   onEvent: (e) => void,
 *   onError?: (err) => void
 * }} cfg
 * @returns {() => void} stop function
 */
export function watchEvents(cfg) {
  const { http, ws } = createProviders({
    rpcUrl: cfg.rpcUrl,
    wsUrl: cfg.wsUrl,
  });
  const iface = new Interface(cfg.abi);
  const pollMs = cfg.pollIntervalMs ?? 2500;

  // If WS is available, use provider.on(filter)
  if (ws) {
    const topic = cfg.eventName
      ? [iface.getEvent(cfg.eventName).topicHash]
      : undefined;
    const wsFilter = { address: cfg.address, topics: topic };

    const handler = (log) => {
      let parsed = null;
      try {
        parsed = iface.parseLog(log);
      } catch {}
      cfg.onEvent({ ...log, parsed });
    };

    ws.on(wsFilter, handler);
    ws._0g_internal_handler = handler; // tag for cleanup

    return () => {
      try {
        ws.off(wsFilter, handler);
      } catch {}
      try {
        ws.destroy?.();
      } catch {}
    };
  }

  // Polling fallback with simple reorg guard
  let aborted = false;
  let cursor = cfg.fromBlock;

  (async function loop() {
    while (!aborted) {
      try {
        const latest = await http.getBlockNumber();
        const from = cursor ?? latest - 3; // start a few blocks behind (reorg guard)
        const to = latest;
        const logs = await http.getLogs({
          address: cfg.address,
          fromBlock: from < 0 ? 0 : from,
          toBlock: to,
          topics: cfg.eventName
            ? [iface.getEvent(cfg.eventName).topicHash]
            : undefined,
        });

        for (const log of logs) {
          let parsed = null;
          try {
            parsed = iface.parseLog(log);
          } catch {}
          cfg.onEvent({ ...log, parsed });
        }
        cursor = to + 1;
      } catch (e) {
        cfg.onError?.(e);
      }
      await new Promise((r) => setTimeout(r, pollMs));
    }
  })();

  return () => {
    aborted = true;
  };
}
