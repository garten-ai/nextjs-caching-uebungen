import { products, users, reviews, type Product, type User } from './seed';

const PORT = Number(process.env.PORT ?? 4000);
const state = {
  latencyMs: Number(process.env.LATENCY_MS ?? 200),
  stock: new Map<number, number>(products.map((p) => [p.id, p.stock])),
  prices: new Map<number, number>(products.map((p) => [p.id, p.priceCents])),
};

type Stat = { count: number; lastAt: string | null; lastLatencyMs: number | null };
const stats = new Map<string, Stat>();
let seq = 0;
let since = new Date().toISOString();

const bump = (key: string, latencyMs: number) => {
  const s = stats.get(key) ?? { count: 0, lastAt: null, lastLatencyMs: null };
  stats.set(key, { count: s.count + 1, lastAt: new Date().toISOString(), lastLatencyMs: latencyMs });
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data, null, 1) + '\n', {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const withMeta = (data: Record<string, unknown>, s: number, latencyMs: number) => ({
  ...data,
  _seq: s,
  _at: new Date().toISOString(),
  _latencyMs: latencyMs,
});

const productList = (): Product[] =>
  products.map((p) => ({ ...p, stock: state.stock.get(p.id) ?? 0, priceCents: state.prices.get(p.id) ?? 0 }));

const endpoints = ['/products', '/products/:id', '/prices', '/stock', '/profile', '/reviews?product=', '/config', '/stats'];

const profile = (req: Request): User | undefined => users.find((u) => u.id === req.headers.get('x-user')?.trim());

type Params = Record<string, string>;
type Handler = (req: Request, params: Params, s: number, latencyMs: number) => Response | Promise<Response>;
type Route = { method: string; key: string; pattern: RegExp; keys: string[]; handle: Handler };

const r = (method: string, key: string, keys: string[], handle: Handler): Route => ({
  method,
  key,
  keys,
  handle,
  pattern: new RegExp('^' + key.replace(method + ' ', '').replace(/:(\w+)/g, (_, n) => `(?<${n}>[^/]+)`) + '$'),
});

const routes: Route[] = [
  r('GET', 'GET /', [], (_r, _p, s, l) =>
    json(withMeta({ name: 'kurs-shop-api', endpoints, writes: ['POST /products/:id {name}', 'POST /prices/:id {priceCents}', 'POST /stock/:id {delta|set}'] }, s, l))),
  r('GET', 'GET /products', [], (_r, _p, s, l) => json(withMeta({ items: productList() }, s, l))),
  r('GET', 'GET /products/:id', ['id'], (_r, p, s, l) => {
    const item = productList().find((x) => x.id === Number(p.id));
    return item ? json(withMeta({ item }, s, l)) : json({ error: 'not found' }, 404);
  }),
  r('GET', 'GET /prices', [], (_r, _p, s, l) => json(withMeta({ items: [...state.prices].map(([id, priceCents]) => ({ id, priceCents })) }, s, l))),
  r('GET', 'GET /stock', [], (_r, _p, s, l) => json(withMeta({ items: [...state.stock].map(([id, stock]) => ({ id, stock })) }, s, l))),
  r('POST', 'POST /stock/:id', ['id'], async (req, p, s, l) => {
    const id = Number(p.id);
    if (!state.stock.has(id)) return json({ error: 'not found' }, 404);
    const body = (await req.json().catch(() => ({}))) as { delta?: number; set?: number };
    const before = state.stock.get(id) ?? 0;
    const after = body.set !== undefined ? Number(body.set) : before + Number(body.delta ?? 0);
    state.stock.set(id, after);
    return json(withMeta({ id, before, after }, s, l));
  }),
  r('POST', 'POST /prices/:id', ['id'], async (req, p, s, l) => {
    const id = Number(p.id);
    if (!state.prices.has(id)) return json({ error: 'not found' }, 404);
    const body = (await req.json().catch(() => ({}))) as { priceCents?: number };
    const before = state.prices.get(id) ?? 0;
    const after = Number(body.priceCents ?? before);
    state.prices.set(id, after);
    return json(withMeta({ id, before, after }, s, l));
  }),
  r('POST', 'POST /products/:id', ['id'], async (req, p, s, l) => {
    const id = Number(p.id);
    const item = products.find((x) => x.id === id);
    if (!item) return json({ error: 'not found' }, 404);
    const body = (await req.json().catch(() => ({}))) as { name?: string };
    const before = item.name;
    if (body.name) item.name = String(body.name);
    return json(withMeta({ id, before, after: item.name }, s, l));
  }),
  r('GET', 'GET /profile', [], (req, _p, s, l) => json(withMeta({ user: profile(req) ?? null }, s, l))),
  r('GET', 'GET /reviews', [], (req, _p, s, l) => {
    const product = Number(new URL(req.url).searchParams.get('product'));
    return json(withMeta({ items: reviews.filter((x) => x.product === product) }, s, l));
  }),
  r('GET', 'GET /config', [], (_r, _p, s, l) => json(withMeta({ latencyMs: state.latencyMs }, s, l))),
  r('POST', 'POST /config', [], async (req, _p, s, l) => {
    const body = (await req.json().catch(() => ({}))) as { latencyMs?: number };
    if (body.latencyMs !== undefined && Number.isFinite(body.latencyMs)) state.latencyMs = Math.max(0, body.latencyMs);
    return json(withMeta({ latencyMs: state.latencyMs }, s, l));
  }),
  r('POST', 'POST /stats/reset', [], () => {
    stats.clear();
    seq = 0;
    since = new Date().toISOString();
    return json({ ok: true, since });
  }),
];

export const server = Bun.serve({
  port: PORT,
  hostname: '0.0.0.0',
  idleTimeout: 60,
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/$/, '') || '/';
    const method = req.method.toUpperCase();

    if (path === '/health') return json({ ok: true, bun: Bun.version });
    if (path === '/stats' && method === 'GET') {
      const endpoints: Record<string, Stat> = {};
      for (const [k, v] of [...stats].sort(([a], [b]) => a.localeCompare(b))) endpoints[k] = v;
      return json({ since, total: [...stats.values()].reduce((n, s) => n + s.count, 0), latencyMs: state.latencyMs, endpoints });
    }

    const override = url.searchParams.get('latency');
    let latencyMs = override !== null ? Math.max(0, Number(override)) : state.latencyMs;
    if (latencyMs > 0) await Bun.sleep(latencyMs);

    for (const route of routes) {
      if (route.method !== method) continue;
      const m = route.pattern.exec(path);
      if (!m) continue;
      const params: Params = { ...(m.groups ?? {}) };
      if (route.key !== 'POST /config') {
        seq += 1;
        bump(route.key, latencyMs);
        const h = req.headers;
        console.log(`${new Date().toISOString().slice(11, 23)} #${seq} ${route.key} latency=${latencyMs} ua=${h.get('user-agent') ?? '-'} rsc=${h.get('rsc') ?? '-'} next-url=${h.get('next-url') ?? '-'}`);
      }
      const res = await route.handle(req, params, seq, latencyMs);
      res.headers.set('x-upstream-seq', String(seq));
      res.headers.set('x-upstream-latency-ms', String(latencyMs));
      return res;
    }
    return json({ error: `no route for ${method} ${path}` }, 404);
  },
});

console.log(`kurs-shop-api listening on :${server.port}, latency ${state.latencyMs} ms`);
