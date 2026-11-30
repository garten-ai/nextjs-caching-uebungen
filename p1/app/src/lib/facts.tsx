import { Fragment } from 'react';

export type Fact = [key: string, value: string | number];

export function Facts({ title, items }: { title: string; items: Fact[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <dl className="facts">
        {items.map(([k, v]) => (
          <Fragment key={k}>
            <dt>{k}</dt>
            <dd data-fact={k}>{String(v)}</dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}

export function ProductTable({ items }: { items: { id: number; name: string; priceCents: number; stock: number }[] }) {
  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Produkt</th>
          <th>Preis</th>
          <th>Bestand</th>
        </tr>
      </thead>
      <tbody>
        {items.map((p) => (
          <tr key={p.id}>
            <td>{p.id}</td>
            <td>{p.name}</td>
            <td>{(p.priceCents / 100).toFixed(2)} EUR</td>
            <td data-stock={p.id}>{p.stock}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
