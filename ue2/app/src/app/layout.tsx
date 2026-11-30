import type { ReactNode } from 'react';
import './globals.css';

export const metadata = { title: 'Übung 2 · Kurs-Shop' };

const routes = ['/katalog', '/preise', '/profil'];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <header>
          <strong>Übung 2 · Kurs-Shop</strong> · Routen:{' '}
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
