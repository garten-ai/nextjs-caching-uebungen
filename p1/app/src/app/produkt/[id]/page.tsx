import { get, now, type Product } from '@/lib/api';
import { Facts } from '@/lib/facts';

export const metadata = { title: 'Produkt' };

type Stock = { id: number; stock: number };
type Review = { product: number; author: string; stars: number; text: string };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const started = performance.now();
  const { item } = await get<{ item: Product }>(`/products/${id}`);
  const stock = await get<{ items: Stock[] }>('/stock', { cache: 'no-store' });
  const reviews = await get<{ items: Review[] }>(`/reviews?product=${item.id}`, { cache: 'no-store' });
  const inStock = stock.items.find((s) => s.id === item.id)?.stock ?? 0;
  return (
    <>
      <h1>{item.name}</h1>
      <Facts
        title="Produkt"
        items={[
          ['produkt', item.id],
          ['preis', item.priceCents],
          ['bestand', inStock],
          ['bewertungen', reviews.items.length],
          ['serverMs', Math.round(performance.now() - started)],
          ['renderedAt', now()],
        ]}
      />
      <ul>
        {reviews.items.slice(0, 3).map((r, i) => (
          <li key={i}>
            {r.stars} Sterne, {r.author}: {r.text}
          </li>
        ))}
      </ul>
    </>
  );
}
