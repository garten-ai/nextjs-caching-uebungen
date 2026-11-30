// Measures the JavaScript a browser loads for each URL: the HTML plus every script it references,
// uncompressed and with gzip (bytes as transferred, counted on the raw response).
import { get } from 'node:http';
const transferred = (url, headers) =>
  new Promise((ok, no) => {
    get(url, { headers }, (res) => {
      let n = 0;
      res.on('data', (c) => (n += c.length));
      res.on('end', () => ok({ bytes: n, encoding: res.headers['content-encoding'] ?? 'identity' }));
    }).on('error', no);
  });
const kb = (b) => `${(b / 1024).toFixed(0)} kB`;
for (const url of process.argv.slice(2)) {
  const html = await (await fetch(url)).text();
  const srcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => new URL(m[1], url).href);
  const htmlGzip = await transferred(url, { 'accept-encoding': 'gzip' });
  let raw = Buffer.byteLength(html);
  let gzip = htmlGzip.bytes;
  let largest = { raw: 0 };
  const parts = [];
  for (const s of srcs) {
    const a = await transferred(s, {});
    const b = await transferred(s, { 'accept-encoding': 'gzip' });
    raw += a.bytes;
    gzip += b.bytes;
    if (a.bytes > largest.raw) largest = { raw: a.bytes, gzip: b.bytes, name: s.split('/').pop(), encoding: b.encoding };
    parts.push(`${s.split('/').pop()} ${kb(a.bytes)}/${b.encoding === 'identity' ? 'identity' : kb(b.bytes)}`);
  }
  console.log(`${url}`);
  console.log(`  ${srcs.length} scripts; html ${kb(Buffer.byteLength(html))} (${htmlGzip.encoding === 'identity' ? 'identity' : `gzip ${kb(htmlGzip.bytes)}`}); total raw ${kb(raw)}, with gzip ${kb(gzip)}`);
  console.log(`  largest chunk ${largest.name} raw ${kb(largest.raw)}, gzip ${kb(largest.gzip)} (${largest.encoding})`);
  console.log(`  chunks: ${parts.join(', ')}`);
}
