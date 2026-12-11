import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { defaultTitleFor } from './routeTitles';

describe('defaultTitleFor', () => {
  it('da el título de cada página conocida', () => {
    expect(defaultTitleFor('/')).toBe('Inicio');
    expect(defaultTitleFor('/about')).toBe('Nosotros');
    expect(defaultTitleFor('/lookbook/')).toBe('Lookbook');
    expect(defaultTitleFor('/checkout?x=1')).toBe('Pago');
    expect(defaultTitleFor('/info/faq')).toBe('Preguntas frecuentes');
    expect(defaultTitleFor('/product/abc-123')).toBe('Producto');
  });

  it('una ruta desconocida no hereda otro título', () => {
    expect(defaultTitleFor('/ruta-que-no-existe')).toBe('Página no encontrada');
  });

  it('propiedad: siempre devuelve un texto no vacío', () => {
    fc.assert(fc.property(fc.string(), (path) => {
      const title = defaultTitleFor(path);
      expect(typeof title).toBe('string');
      expect(title.length).toBeGreaterThan(0);
    }));
  });
});
