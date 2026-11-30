import { cookies } from 'next/headers';
import { get, now, type User } from '@/lib/api';
import { Facts } from '@/lib/facts';

export const metadata = { title: 'Profil' };

export default async function Page() {
  const user = (await cookies()).get('user')?.value ?? 'u1';
  const data = await get<{ user: User | null }>('/profile', { cache: 'no-store', headers: { 'x-user': user } });
  return (
    <>
      <h1>Profil</h1>
      <p>Cookie <code>user</code> wählt das Profil (u1, u2, u3).</p>
      <Facts title="Profil" items={[['renderedAt', now()], ['user', user], ['name', data.user?.name ?? '-'], ['tier', data.user?.tier ?? '-'], ['upstreamSeq', data._seq]]} />
    </>
  );
}
