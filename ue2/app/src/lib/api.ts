export const API = process.env.API_URL ?? 'http://api:4000';
export const INSTANCE = process.env.INSTANCE ?? 'single';
export const APP_LABEL = process.env.APP_LABEL ?? '';

type Meta = { _seq: number; _at: string; _latencyMs: number };
type NextOptions = { next?: { revalidate?: number | false; tags?: string[] } };

export type Product = { id: number; name: string; category: string; priceCents: number; stock: number };

export async function get<T>(path: string, init: RequestInit & NextOptions = {}): Promise<T & Meta> {
  const res = await fetch(API + path, { ...init, headers: { accept: 'application/json', ...(init.headers ?? {}) } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return (await res.json()) as T & Meta;
}

export const hhmmss = (d: Date) => d.toISOString().slice(11, 23);
export const now = () => hhmmss(new Date());

export type User = { id: string; name: string; tier: string; preferences: { theme: string; language: string } };
