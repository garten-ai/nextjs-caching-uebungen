import { get, now } from '@/lib/api';
import { Facts } from '@/lib/facts';

export const revalidate = 60;

export default async function Page() {
  const data = await get<{ items: { id: number; priceCents: number }[] }>('/prices', { cache: 'no-store' });
  return (
    <>
      <h1>Angebote</h1>
      <Facts title="Angebote" items={[['route', '/ue1/3'], ['renderedAt', now()], ['Preis Produkt 2', `${(data.items.find((p) => p.id === 2)?.priceCents ?? 0) / 100} EUR`], ['Preis Produkt 5', `${(data.items.find((p) => p.id === 5)?.priceCents ?? 0) / 100} EUR`], ['upstreamSeq', data._seq], ['upstreamAt', data._at.slice(11, 23)]]} />
    </>
  );
}
