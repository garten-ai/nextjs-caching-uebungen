import { get, now } from '@/lib/api';
import { Facts } from '@/lib/facts';

export const revalidate = 600;

export const metadata = { title: 'Angebote' };

const offers = [3, 5, 8];

export default async function Page() {
  const data = await get<{ items: { id: number; priceCents: number }[] }>('/prices', { next: { tags: ['angebote'] } });
  const price = (id: number) => data.items.find((p) => p.id === id)?.priceCents ?? 0;
  return (
    <>
      <h1>Tagesangebote</h1>
      <Facts
        title="Angebote"
        items={[
          ['preis 3', price(3)],
          ['preis 5', price(5)],
          ['preis 8', price(8)],
          ['upstreamSeq', data._seq],
          ['renderedAt', now()],
        ]}
      />
      <p>Nach einer Preisänderung: POST /api/angebote/aktualisieren.</p>
    </>
  );
}
