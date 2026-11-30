import { get, type Review, now } from '@/lib/api';
import { Facts } from '@/lib/facts';

export const metadata = { title: 'Vergleich' };

export default async function Page() {
  const a = await get<{ items: Review[] }>('/reviews?product=1', { cache: 'no-store' });
  const b = await get<{ items: Review[] }>('/reviews?product=1', { cache: 'no-store' });
  return (
    <>
      <h1>Vergleich</h1>
      <Facts title="Vergleich" items={[['route', '/ue1/5'], ['renderedAt', now()], ['abrufA.seq', a._seq], ['abrufB.seq', b._seq], ['bewertungen', a.items.length]]} />
    </>
  );
}
