import { Facts } from '@/lib/facts';

export default function Home() {
  return (
    <>
      <h1>Übung 1 · Cache-Verhalten vorhersagen</h1>
      <p>Sechs Routen, eine Datenquelle. Der Quelltext jeder Route liegt unter <code>app/src/app</code>.</p>
      <Facts title="Datenquelle" items={[['api', process.env.API_URL ?? 'http://api:4000'], ['latenz', '200 ms je Aufruf']]} />
    </>
  );
}
