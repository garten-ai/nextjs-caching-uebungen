export type Product = {
  id: number;
  name: string;
  category: string;
  priceCents: number;
  stock: number;
};

export type User = {
  id: string;
  name: string;
  tier: 'standard' | 'premium';
  preferences: { theme: 'light' | 'dark'; language: 'de' | 'en' };
};

export type Review = { product: number; author: string; stars: 1 | 2 | 3 | 4 | 5; text: string };

export const products: Product[] = [
  { id: 1, name: 'Rucksack Nord', category: 'Zubehoer', priceCents: 7900, stock: 12 },
  { id: 2, name: 'Trinkflasche 0,75 l', category: 'Zubehoer', priceCents: 1900, stock: 40 },
  { id: 3, name: 'Stift-Set 6-teilig', category: 'Bueromaterial', priceCents: 890, stock: 120 },
  { id: 4, name: 'Notizbuch A5 liniert', category: 'Bueromaterial', priceCents: 1290, stock: 75 },
  { id: 5, name: 'Kaffeebecher 0,3 l', category: 'Zubehoer', priceCents: 1490, stock: 33 },
  { id: 6, name: 'Laptop-Staender aluminium', category: 'Technik', priceCents: 4900, stock: 18 },
  { id: 7, name: 'Webcam 1080p', category: 'Technik', priceCents: 5900, stock: 9 },
  { id: 8, name: 'Headset Lite USB-C', category: 'Technik', priceCents: 6400, stock: 22 },
  { id: 9, name: 'USB-C-Kabel 2 m', category: 'Kabel', priceCents: 1190, stock: 150 },
  { id: 10, name: 'Monitor 27 Zoll', category: 'Technik', priceCents: 24900, stock: 4 },
  { id: 11, name: 'Tastatur Kompakt', category: 'Technik', priceCents: 4900, stock: 27 },
  { id: 12, name: 'Maus Ergonomisch', category: 'Technik', priceCents: 3900, stock: 31 },
];

export const users: User[] = [
  { id: 'u1', name: 'Aylin Beispiel', tier: 'standard', preferences: { theme: 'light', language: 'de' } },
  { id: 'u2', name: 'Benedikt Muster', tier: 'premium', preferences: { theme: 'dark', language: 'de' } },
  { id: 'u3', name: 'Carla Test', tier: 'standard', preferences: { theme: 'light', language: 'en' } },
];

export const reviews: Review[] = [
  { product: 1, author: 'Aylin Beispiel', stars: 5, text: 'Traegt auch schwere Laptop-Huellen.' },
  { product: 1, author: 'Benedikt Muster', stars: 4, text: 'Naht am Reissverschluss ist sichtbar.' },
  { product: 7, author: 'Carla Test', stars: 4, text: 'Gutes Bild bei Tageslicht.' },
  { product: 7, author: 'Aylin Beispiel', stars: 3, text: 'Im Dunkeln rauschig.' },
  { product: 9, author: 'Benedikt Muster', stars: 5, text: 'Passgenau, kein Wackeln.' },
];
