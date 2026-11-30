import { revalidateTag } from 'next/cache';

export async function POST() {
  revalidateTag('angebote');
  return Response.json({ revalidatedTag: 'angebote', instance: process.env.INSTANCE ?? 'single', at: new Date().toISOString().slice(11, 23) });
}
