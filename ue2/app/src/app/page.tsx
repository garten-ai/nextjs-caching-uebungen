import { Facts } from '@/lib/facts';

export default function Home() {
  return (
    <>
      <h1>Übung 2 · Revalidierungsstrategie</h1>
      <p>Drei Datenarten, eine Datenquelle mit einstellbarer Latenz und Zählern: <code>http://127.0.0.1:4000/stats</code>.</p>
      <Facts title="Datenquelle" items={[['api', process.env.API_URL ?? 'http://api:4000'], ['latenz', '200 ms je Aufruf'], ['aendern', 'POST /prices/:id, POST /products/:id, POST /stock/:id']]} />
    </>
  );
}
