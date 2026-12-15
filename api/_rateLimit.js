// Per-visitor rate limit for Ask Bu.
// Uses Upstash Redis (REST) when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
// are set, so limits hold across all function instances. Without them it falls back
// to an in-memory counter, which only limits within one warm instance.
import { createHash } from "node:crypto";

export const LIMITS = {
  burst: { max: Number(process.env.ASK_BU_LIMIT_10MIN) || 12, windowS: 600 },
  day: { max: Number(process.env.ASK_BU_LIMIT_DAY) || 40, windowS: 86400 },
  globalDay: { max: Number(process.env.ASK_BU_DAILY_CAP) || 500, windowS: 86400 },
};

const memory = new Map();

const memIncr = (key, ttlS) => {
  const now = Date.now();
  const hit = memory.get(key);
  if (!hit || hit.reset <= now) {
    memory.set(key, { n: 1, reset: now + ttlS * 1000 });
    if (memory.size > 5000) for (const [k, v] of memory) if (v.reset <= now) memory.delete(k);
    return 1;
  }
  hit.n += 1;
  return hit.n;
};

const redisIncr = async (keys) => {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const cmds = keys.flatMap(([key, ttl]) => [
    ["INCR", key],
    ["EXPIRE", key, String(ttl), "NX"],
  ]);
  const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!res.ok) throw new Error(`rate limit store returned ${res.status}`);
  const out = await res.json();
  return keys.map((_, i) => Number(out[i * 2]?.result) || 0);
};

// Hash the IP so raw addresses are never stored.
const visitorId = (ip) => createHash("sha256").update(`ask-bu:${ip}`).digest("hex").slice(0, 32);

export const checkRateLimit = async (ip) => {
  const id = visitorId(ip || "unknown");
  const now = Math.floor(Date.now() / 1000);
  const win = (s) => Math.floor(now / s);
  const keys = [
    [`askbu:v:${id}:b:${win(LIMITS.burst.windowS)}`, LIMITS.burst.windowS + 60],
    [`askbu:v:${id}:d:${win(LIMITS.day.windowS)}`, LIMITS.day.windowS + 600],
    [`askbu:all:d:${win(LIMITS.globalDay.windowS)}`, LIMITS.globalDay.windowS + 600],
  ];
  let counts;
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      counts = await redisIncr(keys);
    } catch (err) {
      console.error("ask-bu: rate limit store failed, using memory", err?.message);
    }
  }
  if (!counts) counts = keys.map(([k, ttl]) => memIncr(k, ttl));
  const [burst, day, all] = counts;
  if (all > LIMITS.globalDay.max) return { ok: false, reason: "busy" };
  if (burst > LIMITS.burst.max || day > LIMITS.day.max) return { ok: false, reason: "visitor" };
  return { ok: true };
};
