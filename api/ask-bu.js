// Ask Bu: answers visitors' questions about Richard from his resume and project
// notes (./_knowledge.js) by calling the Claude API, streaming plain text back.
//
// Environment variables (set in the Vercel project, never committed):
//   ANTHROPIC_API_KEY          required. Without it this returns 503 and the site
//                              falls back to Bu's pre-written answers.
//   ASK_BU_MODEL               optional model id (default below).
//   UPSTASH_REDIS_REST_URL     optional, with UPSTASH_REDIS_REST_TOKEN, for a rate
//   UPSTASH_REDIS_REST_TOKEN   limit shared by all instances.
//   ASK_BU_DAILY_CAP           optional, total questions per day across all visitors (500).
//   ASK_BU_LIMIT_10MIN         optional, per visitor per 10 minutes (12).
//   ASK_BU_LIMIT_DAY           optional, per visitor per day (40).
//   ASK_BU_ALLOWED_ORIGINS     optional, comma-separated extra origins allowed to call this.
import Anthropic from "@anthropic-ai/sdk";

import { getSystemPrompt } from "./_knowledge.js";
import { checkRateLimit } from "./_rateLimit.js";

const MODEL = process.env.ASK_BU_MODEL || "claude-sonnet-5-5";
const MAX_MESSAGES = 9;
const MAX_CHARS = 600;
const CONTACT = "puigrichardxx@gmail.com";

const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(body));
};

const clientIp = (req) => {
  const h = req.headers;
  const first = (v) => (Array.isArray(v) ? v[0] : v || "").split(",")[0].trim();
  return first(h["x-vercel-forwarded-for"]) || first(h["x-real-ip"]) || first(h["x-forwarded-for"]) || req.socket?.remoteAddress || "";
};

// Only this site (and any extra origins you list) may call the function.
const originAllowed = (req) => {
  const origin = req.headers.origin;
  if (!origin) return false;
  let host;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  if (host === req.headers["x-forwarded-host"] || host === req.headers.host) return true;
  const extra = (process.env.ASK_BU_ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return extra.includes(origin.replace(/\/$/, ""));
};

// Expect [{ role: "user" | "assistant", content: string }, ...] ending with a user turn.
const cleanMessages = (body) => {
  const list = body && Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : null;
  if (!list || !list.length) return null;
  const out = [];
  for (const m of list) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.trim().slice(0, m.role === "user" ? MAX_CHARS : MAX_CHARS * 3);
    if (!content) return null;
    if (out.length && out[out.length - 1].role === m.role) return null;
    out.push({ role: m.role, content });
  }
  while (out.length && out[0].role !== "user") out.shift();
  if (!out.length || out[out.length - 1].role !== "user") return null;
  return out;
};

let client;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("allow", "POST");
    return json(res, 405, { error: "Use POST." });
  }
  if (!originAllowed(req)) return json(res, 403, { error: "Not allowed." });
  if (!process.env.ANTHROPIC_API_KEY) return json(res, 503, { error: "Ask Bu isn't set up yet." });

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  const messages = cleanMessages(body);
  if (!messages) return json(res, 400, { error: "Send a short question." });

  const limit = await checkRateLimit(clientIp(req));
  if (!limit.ok) {
    res.setHeader("retry-after", "600");
    return json(res, 429, {
      error:
        limit.reason === "busy"
          ? `I've answered a lot of questions today, so I'm taking a break. You can email Richard at ${CONTACT}.`
          : `You've asked me a lot in a short time! Try again in a little while, or email Richard at ${CONTACT}.`,
    });
  }

  client ??= new Anthropic();
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    res.statusCode = 200;
    res.setHeader("content-type", "text/plain; charset=utf-8");
    res.setHeader("cache-control", "no-store");
    res.setHeader("x-accel-buffering", "no");
  };

  // Server-side fallbacks: if a safety classifier declines on the main model,
  // the API retries on a fallback model in the same stream.
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 1024,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system: [{ type: "text", text: getSystemPrompt(), cache_control: { type: "ephemeral" } }],
    messages,
  });
  stream.on("error", () => {}); // handled by finalMessage() below
  res.on("close", () => {
    if (!res.writableEnded) stream.abort();
  });
  stream.on("text", (t) => {
    start();
    res.write(t);
  });

  try {
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal" && !started) {
      start();
      res.write(`That's not something I can help with. I'm happy to talk about Richard's work, or you can email him at ${CONTACT}.`);
    }
    if (!started) {
      start();
      res.write(`Hmm, I'm not sure. You could email Richard at ${CONTACT}.`);
    }
    res.end();
  } catch (err) {
    if (err instanceof Anthropic.APIUserAbortError || res.destroyed) return;
    const status = err instanceof Anthropic.APIError ? err.status : undefined;
    console.error("ask-bu: Claude API error", status, err?.message);
    if (!started) {
      if (status === 429 || status === 529) return json(res, 503, { error: "Bu is busy right now." });
      return json(res, 502, { error: "Bu couldn't answer right now." });
    }
    res.end();
  }
}
