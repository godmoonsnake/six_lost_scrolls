import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const { sequence, hints } = JSON.parse(
  readFileSync(new URL("../assets/hampi/story.json", import.meta.url), "utf8"),
);
const version = createHash("sha256")
  .update(JSON.stringify([sequence, hints]))
  .digest("hex");
const origins = (
  process.env.HINT_ORIGINS ||
  "http://localhost:5173,http://127.0.0.1:5173,scrolls://game"
).split(",");
let remaining = 100;
setInterval(() => (remaining = 100), 86400000).unref();
export const server = createServer(async (req, res) => {
  const origin = req.headers.origin;
  const reply = (status, data = {}) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  if (origin && !origins.includes(origin)) return reply(403);
  if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  if (req.method === "OPTIONS") return reply(204);
  if (req.method !== "POST" || req.url !== "/v1/hints") return reply(404);
  let body = "";
  for await (const piece of req) {
    body += piece;
    if (body.length > 1024) return reply(413);
  }
  try {
    const { round, attempts, tier, puzzle } = JSON.parse(body);
    if (
      puzzle !== "hampi-1" ||
      ![3, 4, 5].includes(round) ||
      ![0, 1].includes(tier) ||
      !Array.isArray(attempts) ||
      !attempts.length ||
      attempts.length > 2 ||
      !attempts.every(
        (a) =>
          Array.isArray(a) &&
          a.length === round &&
          a.every((v) => [1, 2, 3, 4].includes(v)),
      )
    )
      return reply(400);
    if (!process.env.OPENAI_API_KEY) return reply(503);
    if (remaining-- <= 0) return reply(429);
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.OPENAI_API_KEY,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(2200),
      body: JSON.stringify({
        model: process.env.HINT_MODEL || "gpt-6.3-astra",
        store: false,
        input:
          "Choose the most relevant hint for the latest mistake, considering repeated errors. Use order for swapped notes, glyph for a wrong animal. Return exactly one ID: order0, order1, glyph0 or glyph1. " +
          JSON.stringify({
            target: sequence.slice(0, round),
            attempts,
            order: hints.order[tier],
            glyph: hints.glyph[tier],
          }),
      }),
    });
    const result = await response.json();
    const kind = result.output
      ?.find((item) => item.type === "message")
      ?.content?.[0]?.text?.trim();
    if (!/^(order|glyph)[01]$/.test(kind)) return reply(502);
    res.setHeader("Access-Control-Expose-Headers", "X-Hint-Version");
    res.setHeader("X-Hint-Version", version);
    reply(200, { kind: kind.slice(0, -1), tier, variant: Number(kind.at(-1)) });
  } catch {
    reply(400);
  }
}).listen(8787, "127.0.0.1");
