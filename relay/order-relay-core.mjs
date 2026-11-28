// relay/order-relay-core.mjs
// Durable order relay shared by the storefronts. An order is saved here (Upstash Redis)
// and confirmed at once; it reaches the Django backend in the background, so the page
// never waits on a sleeping server.
import { randomUUID } from "node:crypto";

const TRANSIENT = new Set([0, 429, 502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function makeRelay({ site, backend }) {
  const BACKEND = (process.env.RELAY_BACKEND_URL || backend).replace(/\/$/, "");
  const K = (s) => `${site}:${s}`;
  const KV_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const KV_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  async function kv(...args) {
    if (!KV_URL || !KV_TOKEN) throw new Error("Redis environment variables are not set");
    const r = await fetch(KV_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${KV_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j.result;
  }

  const getOrder = async (id) => {
    const v = await kv("GET", K(`ord:${id}`));
    return v ? JSON.parse(v) : null;
  };
  const putOrder = (o) => {
    o.updatedAt = Date.now();
    return kv("SET", K(`ord:${o.id}`), JSON.stringify(o));
  };

  async function backendCall(path, { method = "GET", body, timeoutMs = 60000 } = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(`${BACKEND}${path}`, {
        method,
        signal: ctrl.signal,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      let data = null;
      try { data = await r.json(); } catch { /* empty body */ }
      return { ok: r.ok, status: r.status, data };
    } catch {
      return { ok: false, status: 0, data: null };
    } finally {
      clearTimeout(timer);
    }
  }

  const firstError = (d) => {
    if (!d || typeof d !== "object") return "Please check your details and try again.";
    const k = Object.keys(d)[0];
    const v = k ? d[k] : null;
    const m = Array.isArray(v) ? v[0] : v;
    return typeof m === "string" ? m : "Please check your details and try again.";
  };

  async function refreshCatalog() {
    const r = await backendCall(`/orders/catalog/?site=${site}`, { timeoutMs: 45000 });
    if (r.ok) await kv("SET", K("cache:catalog"), JSON.stringify(r.data));
  }

  // Delivers queued operations in order. A lock stops two runs sending the same step twice.
  async function drain(id) {
    const lock = K(`lock:${id}`);
    if (!(await kv("SET", lock, "1", "NX", "EX", 120))) return getOrder(id);
    try {
      let o = await getOrder(id);
      if (!o || o.status === "done" || o.status === "failed") {
        await kv("LREM", K("pending"), 0, id);
        return o;
      }
      while (o.ops.length) {
        const op = o.ops[0];
        let r;
        if (op.type === "start") {
          r = await backendCall("/orders/start/", { method: "POST", body: { ...op.body, site }, timeoutMs: 80000 });
        } else if (op.type === "save") {
          r = await backendCall(`/orders/${encodeURIComponent(o.backendToken)}/`, { method: "PATCH", body: op.body });
        } else {
          r = await backendCall(`/orders/${encodeURIComponent(o.backendToken)}/submit/`, { method: "POST", body: op.body || {}, timeoutMs: 80000 });
        }
        if (TRANSIENT.has(r.status)) {
          o.error = "waiting for our server";
          await putOrder(o);
          return o;
        }
        if (!r.ok) {
          o.status = "failed";
          o.error = firstError(r.data);
          await putOrder(o);
          await kv("LREM", K("pending"), 0, id);
          return o;
        }
        if (op.type === "start") o.backendToken = r.data.token;
        o.ops.shift();
        if (op.type === "submit") {
          o.status = "done";
          o.result = r.data;
          o.error = null;
          await putOrder(o);
          await kv("LREM", K("pending"), 0, id);
          return o;
        }
        o.status = "queued";
        o.error = null;
        await putOrder(o);
      }
      return o;
    } finally {
      await kv("DEL", lock);
    }
  }

  // The shape the storefront expects, plus status fields.
  const publicView = (o) => {
    if (!o) return null;
    const d = o.draft || {};
    return {
      ...d,
      id: o.id,
      token: o.id,
      status: o.status,
      error: o.error || null,
      result: o.result || null,
      is_editable: o.status !== "done",
      current_step: d.step || 0,
      service_slug: d.service,
      files: o.files || [],
    };
  };

  const reference = (id) => `SCP-${id.slice(0, 8).toUpperCase()}`;

  async function handle({ method, url, body, authorization }) {
    const u = new URL(url, "http://relay.local");
    const action = u.searchParams.get("action");

    // Scheduled drain: delivers queued orders and refreshes the catalog cache.
    if (method === "GET" && u.searchParams.has("drain")) {
      const secret = process.env.RELAY_DRAIN_SECRET;
      if (secret && authorization !== `Bearer ${secret}`) return { status: 401, body: { error: "unauthorized" } };
      await refreshCatalog();
      const ids = (await kv("LRANGE", K("pending"), 0, 49)) || [];
      const statuses = [];
      for (const id of ids) statuses.push((await drain(id))?.status || "gone");
      return { status: 200, body: { drained: ids.length, statuses } };
    }

    if (method === "GET" && action === "catalog") {
      const r = await backendCall(`/orders/catalog/?site=${site}`, { timeoutMs: 25000 });
      if (r.ok) {
        await kv("SET", K("cache:catalog"), JSON.stringify(r.data));
        return { status: 200, body: r.data };
      }
      const cached = await kv("GET", K("cache:catalog"));
      if (cached) return { status: 200, body: JSON.parse(cached) };
      return { status: 503, body: { error: "Our order form is starting up. Please try again in a minute." } };
    }

    if (method === "GET" && action === "status") {
      const o = await getOrder(u.searchParams.get("id") || "");
      return o ? { status: 200, body: publicView(o) } : { status: 404, body: { error: "Order not found" } };
    }

    if (method !== "POST") return { status: 405, body: { error: "method not allowed" } };
    const b = body || {};

    if (b.action === "start") {
      const id = randomUUID();
      const draft = { ...(b.body || {}) };
      const o = {
        id, site, status: "queued",
        ops: [{ type: "start", body: draft }],
        draft, backendToken: null, files: [], result: null, error: null,
      };
      await putOrder(o);
      await kv("LPUSH", K("pending"), id);
      const d = await Promise.race([drain(id), sleep(4000).then(() => null)]);
      return { status: 200, body: { ...publicView(d || (await getOrder(id))), reference: reference(id) } };
    }

    if (b.action === "op") {
      const o = await getOrder(b.id);
      if (!o) return { status: 404, body: { error: "Order not found" } };
      if (o.status !== "done" && o.status !== "failed") {
        o.ops.push({ type: b.type, body: b.body || {} });
        if (b.type === "save") o.draft = { ...o.draft, ...(b.body || {}) };
        o.status = "queued";
        await putOrder(o);
        await kv("LREM", K("pending"), 0, o.id);
        await kv("LPUSH", K("pending"), o.id);
      }
      const d = await Promise.race([drain(b.id), sleep(4000).then(() => null)]);
      return { status: 200, body: { ...publicView(d || (await getOrder(b.id))), reference: reference(b.id) } };
    }

    if (b.action === "file") {
      const o = await getOrder(b.id);
      if (!o) return { status: 404, body: { error: "Order not found" } };
      o.files = [...(o.files || []), b.file];
      await putOrder(o);
      return { status: 200, body: { ok: true } };
    }

    // Uploads need the backend's own token; only this call waits for the backend.
    if (b.action === "resolve") {
      let o = await getOrder(b.id);
      if (!o) return { status: 404, body: { error: "Order not found" } };
      if (!o.backendToken) o = (await drain(b.id)) || o;
      if (!o || !o.backendToken) {
        return { status: 503, body: { error: "Still connecting to our order system. Please try again in a moment." } };
      }
      return { status: 200, body: { token: o.backendToken } };
    }

    return { status: 400, body: { error: "unknown action" } };
  }

  return async (args) => {
    try {
      return await handle(args);
    } catch (err) {
      console.error("order-relay failed:", err?.message || err);
      return { status: 503, body: { error: "We couldn't save your order. Please try again or email info@scapedatasolutions.com" } };
    }
  };
}
