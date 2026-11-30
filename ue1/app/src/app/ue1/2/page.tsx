import { cookies } from 'next/headers';
import { get, now } from '@/lib/api';
import { Facts } from '@/lib/facts';

export const metadata = { title: 'Warenkorb-Stand' };

export default async function Page() {
  const theme = (await cookies()).get('theme')?.value ?? 'light';
  const data = await get<{ items: { id: number; stock: number }[] }>('/stock', { cache: 'force-cache' });
  return (
    <>
      <h1>Warenkorb-Stand</h1>
      <Facts title="Warenkorb-Stand" items={[['route', '/ue1/2'], ['renderedAt', now()], ['theme', theme], ['bestand Produkt 1', data.items.find((s) => s.id === 1)?.stock ?? '-'], ['upstreamSeq', data._seq], ['upstreamAt', data._at.slice(11, 23)]]} />
    </>
  );
}
