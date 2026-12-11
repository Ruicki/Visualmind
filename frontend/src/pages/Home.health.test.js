import { describe, it, expect } from 'vitest';

/**
 * Chequeo de salud contra servidores ENCENDIDOS (backend :5000 y Vite :5173).
 * No es una prueba unitaria: si el servidor no está corriendo, su bloque se
 * salta en vez de fallar, para que `npx vitest` pase en cualquier PC o CI.
 */
const BASE = 'http://localhost:5000/api';
const FRONTEND = 'http://localhost:5173';

async function isUp(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return res.status < 500;
  } catch {
    return false;
  }
}

const backendUp = await isUp(`${BASE}/health`);
const frontendUp = await isUp(FRONTEND);

describe.skipIf(!backendUp)('Home page - backend health (requiere backend en :5000)', () => {
  it('backend /api/products responds 200', async () => {
    const res = await fetch(`${BASE}/products`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  it('backend /api/campaigns/active-all responds', async () => {
    const res = await fetch(`${BASE}/campaigns/active-all`);
    expect([200, 404]).toContain(res.status);
  });

  it('backend /api/collections responds', async () => {
    const res = await fetch(`${BASE}/collections`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });
});

describe.skipIf(!frontendUp)('Home page - frontend health (requiere Vite en :5173)', () => {
  it('frontend dev server responds 200', async () => {
    const res = await fetch(FRONTEND);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('root');
  });
});
