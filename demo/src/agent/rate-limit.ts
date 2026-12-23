/**
 * Sliding window kept in memory. On Vercel every instance has its own copy, so
 * this stops a single impatient visitor, not a botnet. The hard ceiling is the
 * free Gemini quota: with no billing on the key the demo pauses, it never costs.
 */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): { ok: true } | { ok: false; retryAfterSec: number } => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return { ok: false, retryAfterSec: Math.ceil((recent[0] + windowMs - now) / 1000) };
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5_000) for (const [k, v] of hits) if (now - v[v.length - 1] >= windowMs) hits.delete(k);
    return { ok: true };
  };
}
