import type { ReactNode } from 'react';
import './globals.css';

export const metadata = { title: 'Übung 1 · Kurs-Shop' };

const routes = ['/ue1/1', '/ue1/2', '/ue1/3', '/api/ue1/4', '/ue1/5', '/ue1/6'];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <header>
          <strong>Übung 1 · Kurs-Shop</strong> · Routen:{' '}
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
