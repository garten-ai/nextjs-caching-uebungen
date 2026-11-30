import type { ReactNode } from 'react';
import './globals.css';

export const metadata = { title: 'Kurs-Shop · High-Traffic' };

const routes = ['/katalog', '/produkt/1', '/angebote'];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <header>
          <strong>Kurs-Shop</strong> · Instanz {process.env.INSTANCE ?? 'single'} · Routen:{' '}
          {routes.map((r) => (
            <span key={r}>
              <a href={r}>{r}</a>{' '}
            </span>
          ))}
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
