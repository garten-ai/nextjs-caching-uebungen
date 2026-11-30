import { Facts } from '@/lib/facts';

export default function Home() {
  return (
    <>
      <h1>Kurs-Shop · High-Traffic</h1>
      <p>Datenquelle mit Zählern unter <code>http://127.0.0.1:4000/stats</code>, zwei Instanzen hinter dem Load Balancer unter <code>http://127.0.0.1:3106</code>.</p>
      <Facts title="Datenquelle" items={[['api', process.env.API_URL ?? 'http://api:4000'], ['aendern', 'POST /prices/:id, POST /products/:id, POST /stock/:id']]} />
    </>
  );
}
