import { get, now, type Product } from '@/lib/api';
import { Facts, ProductTable } from '@/lib/facts';

export const metadata = { title: 'Katalog' };

export default async function Page() {
  const data = await get<{ items: Product[] }>('/products', { cache: 'no-store' });
  return (
    <>
      <h1>Katalog</h1>
      <Facts title="Katalog" items={[['renderedAt', now()], ['upstreamSeq', data._seq], ['upstreamAt', data._at.slice(11, 23)], ['name 2', data.items.find((p) => p.id === 2)?.name ?? '-']]} />
      <ProductTable items={data.items} />
    </>
  );
}
