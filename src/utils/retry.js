// packages/sdk/src/utils/retry.js
/**
 * Basic exponential backoff retry helper.
 * @param {() => Promise<any>} fn
 * @param {{ attempts?: number, baseMs?: number, maxMs?: number }} [opts]
 */
export async function withRetry(fn, opts = {}) {
  const attempts = opts.attempts ?? 5;
  const baseMs = opts.baseMs ?? 200;
  const maxMs = opts.maxMs ?? 4000;

  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      const delay = Math.min(maxMs, baseMs * Math.pow(2, i));
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}
