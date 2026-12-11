import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { pickHomeCatalog } from './productUtils';

const productArb = fc.record({ id: fc.uuid(), show_on_home: fc.boolean() });

describe('pickHomeCatalog', () => {
  it('con 1 marcado completa hasta el límite con el resto', () => {
    const list = [{ id: 'a' }, { id: 'b', show_on_home: true }, { id: 'c' }];
    expect(pickHomeCatalog(list, 8).map(p => p.id)).toEqual(['b', 'a', 'c']);
  });

  it('propiedad: nunca pasa el límite y no repite productos', () => {
    fc.assert(fc.property(fc.uniqueArray(productArb, { selector: p => p.id }), fc.integer({ min: 0, max: 12 }), (list, limit) => {
      const out = pickHomeCatalog(list, limit);
      expect(out.length).toBe(Math.min(limit, list.length));
      expect(new Set(out.map(p => p.id)).size).toBe(out.length);
    }));
  });

  it('propiedad: los marcados van primero', () => {
    fc.assert(fc.property(fc.uniqueArray(productArb, { selector: p => p.id }), (list) => {
      const out = pickHomeCatalog(list, list.length);
      const firstUnmarked = out.findIndex(p => !p.show_on_home);
      if (firstUnmarked !== -1) expect(out.slice(firstUnmarked).every(p => !p.show_on_home)).toBe(true);
    }));
  });
});
