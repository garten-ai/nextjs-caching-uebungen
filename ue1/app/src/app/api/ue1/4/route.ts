import { get, type Product } from '@/lib/api';

export async function GET() {
  const data = await get<{ item: Product }>('/products/7');
  return Response.json({ name: data.item.name, priceCents: data.item.priceCents, upstreamSeq: data._seq, upstreamAt: data._at.slice(11, 23) });
}
