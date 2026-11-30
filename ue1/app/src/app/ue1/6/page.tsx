import { get, type Product, now } from '@/lib/api';
import { Facts, ProductTable } from '@/lib/facts';

export const metadata = { title: 'Zeitstempel' };

export default async function Page({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const tag = (await searchParams).tag ?? 'neu';
  const data = await get<{ items: Product[] }>('/products', { next: { revalidate: 5 } });
  return (
    <>
      <h1>Zeitstempel</h1>
      <Facts title="Zeitstempel" items={[['route', '/ue1/6'], ['tag', tag], ['renderedAt', now()], ['upstreamSeq', data._seq], ['upstreamAt', data._at.slice(11, 23)]]} />
      <ProductTable items={data.items.slice(0, 3)} />
    </>
  );
}
