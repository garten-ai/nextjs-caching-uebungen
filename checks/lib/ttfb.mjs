// Fetches a URL N times, one connection each, and prints TTFB and total time per run plus the range.
const [url, nArg, header] = process.argv.slice(2);
const n = Number(nArg ?? 3);
const ttfbs = [];
for (let i = 1; i <= n; i += 1) {
  const t0 = performance.now();
  const res = await fetch(url, { headers: { connection: 'close' } });
  const ttfb = performance.now() - t0;
  await res.arrayBuffer();
  const total = performance.now() - t0;
  ttfbs.push(ttfb);
  const h = header ? ` ${header}=${res.headers.get(header)}` : '';
  console.log(`run ${i}: status ${res.status} ttfb=${ttfb.toFixed(0)} ms total=${total.toFixed(0)} ms${h}`);
}
console.log(`ttfb range ${Math.min(...ttfbs).toFixed(0)}-${Math.max(...ttfbs).toFixed(0)} ms over ${n} runs`);
