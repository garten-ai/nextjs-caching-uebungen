import { get, now } from '@/lib/api';
import { Facts } from '@/lib/facts';

export const metadata = { title: 'Preise' };

export default async function Page() {
  const data = await get<{ items: { id: number; priceCents: number }[] }>('/prices', { cache: 'no-store' });
  return (
    <>
      <h1>Preise</h1>
      <Facts title="Preise" items={[['renderedAt', now()], ['upstreamSeq', data._seq], ['upstreamAt', data._at.slice(11, 23)], ...data.items.slice(0, 5).map((p) => [`preis ${p.id}`, p.priceCents] as [string, string | number])]} />
    </>
  );
}
