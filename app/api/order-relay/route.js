// app/api/order-relay/route.js (scape-ai). Logic: relay/order-relay-core.mjs
import { makeRelay } from "../../../relay/order-relay-core.mjs";
export const runtime = "nodejs";
export const maxDuration = 300;
const relay = makeRelay({ site: "ai", backend: "https://scape-backend-xbq1.onrender.com/api" });
const reply = (out) => Response.json(out.body, { status: out.status, headers: { "Cache-Control": "no-store" } });
export async function GET(req) {
  return reply(await relay({ method: "GET", url: req.url, body: null, authorization: req.headers.get("authorization") }));
}
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  return reply(await relay({ method: "POST", url: req.url, body, authorization: req.headers.get("authorization") }));
}
