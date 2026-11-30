// Fetches a URL N times and prints the median TTFB and total time, for scripts that compare numbers.
const [url, nArg] = process.argv.slice(2);
const n = Number(nArg ?? 3);
const ttfbs = [];
const totals = [];
for (let i = 0; i < n; i += 1) {
  const t0 = performance.now();
  const res = await fetch(url, { headers: { connection: 'close' } });
  ttfbs.push(performance.now() - t0);
  await res.arrayBuffer();
  totals.push(performance.now() - t0);
}
const median = (v) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)].toFixed(0);
console.log(`ttfb ${median(ttfbs)} total ${median(totals)} (median of ${n}, ttfb runs ${ttfbs.map((t) => t.toFixed(0)).join('/')})`);
