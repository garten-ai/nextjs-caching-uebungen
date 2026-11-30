// Simple load generator: concurrency for a duration; tallies a response header, latency percentiles
// and the number of distinct values of a fact in the body (distinct render times = served versions).
const [url, secondsArg, concurrencyArg, header = 'x-nextjs-cache', fact = 'renderedAt|cachedAt'] = process.argv.slice(2);
const seconds = Number(secondsArg ?? 5);
const concurrency = Number(concurrencyArg ?? 10);
const re = new RegExp(`data-fact="(?:${fact})">([^<]*)`);
const tally = {};
const versions = new Set();
const latencies = [];
let errors = 0;
const t0 = performance.now();
async function worker() {
  while ((performance.now() - t0) / 1000 < seconds) {
    const s = performance.now();
    try {
      const res = await fetch(url, { headers: { connection: 'close' } });
      const body = await res.text();
      const key = res.headers.get(header) ?? `status ${res.status}`;
      tally[key] = (tally[key] ?? 0) + 1;
      const m = re.exec(body);
      if (m) versions.add(m[1]);
      latencies.push(performance.now() - s);
    } catch {
      errors += 1;
    }
  }
}
await Promise.all(Array.from({ length: concurrency }, worker));
latencies.sort((a, b) => a - b);
const p = (q) => latencies[Math.min(latencies.length - 1, Math.floor(q * latencies.length))]?.toFixed(0);
console.log(`url ${url} duration ${seconds}s concurrency ${concurrency}`);
console.log(`requests ${latencies.length} errors ${errors} ${header} ${JSON.stringify(tally)}`);
console.log(`distinct render versions served ${versions.size} ${[...versions].slice(0, 6).join(', ')}`);
console.log(`latency ms p50 ${p(0.5)} p95 ${p(0.95)} max ${latencies.at(-1)?.toFixed(0)}`);
