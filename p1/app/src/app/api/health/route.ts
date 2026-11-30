import { APP_LABEL, INSTANCE } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ ok: true, app: APP_LABEL, instance: INSTANCE, next: require('next/package.json').version, node: process.version });
}
