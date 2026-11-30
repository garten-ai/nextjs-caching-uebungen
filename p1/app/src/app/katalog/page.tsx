import { cookies } from 'next/headers';
import { get, now, type Product } from '@/lib/api';
import { Facts, ProductTable } from '@/lib/facts';
import { Chart } from './chart';

export const metadata = { title: 'Katalog' };

export default async function Page() {
  const lastSeen = Number((await cookies()).get('lastSeen')?.value ?? 0);
  const data = await get<{ items: Product[] }>('/products');
  return (
    <>
      <h1>Katalog</h1>
      <Facts title="Katalog" items={[['renderedAt', now()], ['upstreamSeq', data._seq], ['zuletzt angesehen', lastSeen || '-']]} />
      <ProductTable items={data.items} />
      <Chart product={lastSeen || 1} />
    </>
  );
}
