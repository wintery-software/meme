import { DurableObject } from "cloudflare:workers";

export class Counter extends DurableObject {
  async get() {
    return (await this.ctx.storage.get("n")) ?? 0;
  }

  async increment() {
    const n = ((await this.ctx.storage.get("n")) ?? 0) + 1;
    await this.ctx.storage.put("n", n);
    return n;
  }
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/count") return env.ASSETS.fetch(request);

    const counter = env.COUNTER.get(env.COUNTER.idFromName("claude-code"));
    if (request.method === "GET") return json({ count: await counter.get() });
    if (request.method === "POST") {
      if (request.headers.get("origin") !== url.origin) return json({ error: "forbidden" }, 403);
      return json({ count: await counter.increment() });
    }
    return json({ error: "method not allowed" }, 405);
  },
};
