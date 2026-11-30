import { get, type Product, now } from '@/lib/api';
import { Facts, ProductTable } from '@/lib/facts';

export const metadata = { title: 'Neuigkeiten' };

export default async function Page() {
  const data = await get<{ items: Product[] }>('/products');
  return (
    <>
      <h1>Neuigkeiten</h1>
      <Facts title="Neuigkeiten" items={[['route', '/ue1/1'], ['renderedAt', now()], ['upstreamSeq', data._seq], ['upstreamAt', data._at.slice(11, 23)]]} />
      <ProductTable items={data.items.slice(0, 3)} />
    </>
  );
}
