import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { sortSizes, compareSizes } from './sizeUtils';

const LETTERS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

describe('sortSizes', () => {
  it('ordena como tienda, no alfabético', () => {
    expect(sortSizes(['L', 'M', 'S', 'XL'])).toEqual(['S', 'M', 'L', 'XL']);
  });

  it('quita duplicados y vacíos', () => {
    expect(sortSizes(['M', 'S', 'M', '', null, ' ', 'S'])).toEqual(['S', 'M']);
  });

  it('pone letras antes que números y números de menor a mayor', () => {
    expect(sortSizes(['32', 'M', '28', 'S', '30'])).toEqual(['S', 'M', '28', '30', '32']);
  });

  it('entiende 2XL como XXL', () => {
    expect(sortSizes(['2XL', 'XL', 'L'])).toEqual(['L', 'XL', '2XL']);
  });

  it('propiedad: cualquier mezcla de tallas de letra sale en orden de tienda', () => {
    fc.assert(fc.property(fc.array(fc.constantFrom(...LETTERS)), (sizes) => {
      const out = sortSizes(sizes);
      const expected = LETTERS.filter(s => sizes.includes(s));
      expect(out).toEqual(expected);
    }));
  });

  it('propiedad: el resultado no depende del orden de entrada', () => {
    fc.assert(fc.property(fc.array(fc.oneof(fc.constantFrom(...LETTERS), fc.integer({ min: 20, max: 50 }).map(String))), (sizes) => {
      const shuffled = [...sizes].reverse();
      expect(sortSizes(shuffled)).toEqual(sortSizes(sizes));
    }));
  });

  it('propiedad: compareSizes es antisimétrica', () => {
    const size = fc.oneof(fc.constantFrom(...LETTERS), fc.integer({ min: 0, max: 60 }).map(String), fc.string({ maxLength: 4 }));
    fc.assert(fc.property(size, size, (a, b) => {
      expect(Math.sign(compareSizes(a, b))).toBe(-Math.sign(compareSizes(b, a)) || 0);
    }));
  });
});
