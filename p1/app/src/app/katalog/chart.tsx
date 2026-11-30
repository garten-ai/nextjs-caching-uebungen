'use client';

import { history } from '@/lib/generated/history';

export function Chart({ product }: { product: number }) {
  const points = history.filter((p) => p.product === product).slice(-30);
  const max = Math.max(1, ...points.map((p) => p.units));
  return (
    <section>
      <h2>Verkaufshistorie Produkt {product} (letzte 30 Tage)</h2>
      <svg width={600} height={120} role="img" aria-label="Verkaufshistorie">
        {points.map((p, i) => (
          <rect key={p.day} x={i * 20} y={120 - (p.units / max) * 110} width={16} height={(p.units / max) * 110}>
            <title>Tag {p.day}: {p.units}</title>
          </rect>
        ))}
      </svg>
    </section>
  );
}
