// Streams a URL and prints when each chunk of the body arrives (ms since request start).
const url = process.argv[2];
const t0 = performance.now();
const res = await fetch(url);
const reader = res.body.getReader();
const dec = new TextDecoder();
let first = null;
let last = null;
let n = 0;
let bytes = 0;
console.log(`status ${res.status} x-nextjs-cache=${res.headers.get('x-nextjs-cache')} x-lb-upstream=${res.headers.get('x-lb-upstream')} headers-after=${(performance.now() - t0).toFixed(0)} ms`);
for (;;) {
  const { done, value } = await reader.read();
  if (done) break;
  const t = performance.now() - t0;
  if (first === null) first = t;
  n += 1;
  bytes += value.length;
  last = t;
  const text = dec.decode(value, { stream: true });
  const marks = [...text.matchAll(/data-fact="([^"]+)">([^<]*)/g)].map((m) => `${m[1]}=${m[2]}`);
  if (marks.length) console.log(`chunk ${n} at ${t.toFixed(0)} ms, ${value.length} bytes ${marks.join(" ")}`);
}
console.log(`done: ${n} chunks, ${bytes} bytes, first byte ${first?.toFixed(0)} ms, last chunk ${last?.toFixed(0)} ms`);
