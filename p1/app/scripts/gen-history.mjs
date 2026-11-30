// Writes the sales history of the catalog chart (200 products, 200 days) to src/lib/generated/history.ts.
import { mkdirSync, writeFileSync } from 'node:fs';

let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const history = [];
for (let product = 1; product <= 200; product += 1) {
  for (let day = 1; day <= 200; day += 1) {
    history.push({ product, day, units: Math.floor(rnd() * 50) });
  }
}
mkdirSync(new URL('../src/lib/generated/', import.meta.url), { recursive: true });
writeFileSync(new URL('../src/lib/generated/history.ts', import.meta.url), `export type Point = { product: number; day: number; units: number };\nexport const history: Point[] = ${JSON.stringify(history)};\n`);
console.log(`history.ts: ${history.length} points`);
