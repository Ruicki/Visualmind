import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { categoryKey, findCategory, categoryLabel } from './categories';

const CATEGORIES = [
    { name: 'Anime', slug: 'anime' },
    { name: 'Panamá', slug: 'panama' },
    { name: 'Cultura Pop', slug: 'cultura-pop' },
];

describe('categories', () => {
    it('trata igual el nombre y el slug de una categoría', () => {
        expect(categoryKey('Panamá')).toBe('panama');
        expect(categoryKey('  Cultura Pop ')).toBe('cultura-pop');
        expect(categoryKey('cultura-pop')).toBe('cultura-pop');
        expect(categoryKey(null)).toBe('');
    });

    it('la clave es idempotente y solo usa minúsculas, dígitos y guiones', () => {
        fc.assert(fc.property(fc.string(), (value) => {
            const key = categoryKey(value);
            expect(categoryKey(key)).toBe(key);
            expect(key).toMatch(/^([a-z0-9]+(-[a-z0-9]+)*)?$/);
        }));
    });

    it('encuentra la categoría por slug o por nombre (datos viejos guardaban el nombre)', () => {
        expect(findCategory(CATEGORIES, 'anime')?.slug).toBe('anime');
        expect(findCategory(CATEGORIES, 'Anime')?.slug).toBe('anime');
        expect(findCategory(CATEGORIES, 'Panamá')?.slug).toBe('panama');
        expect(findCategory(CATEGORIES, 'gaming')).toBeUndefined();
        expect(findCategory(CATEGORIES, '')).toBeUndefined();
    });

    it('muestra el nombre de la tabla; si no existe, el valor legible', () => {
        expect(categoryLabel(CATEGORIES, 'panama')).toBe('Panamá');
        expect(categoryLabel(CATEGORIES, 'cultura-pop')).toBe('Cultura Pop');
        expect(categoryLabel(CATEGORIES, 'retro-games')).toBe('Retro games');
        expect(categoryLabel([], '')).toBe('');
    });

    it('cualquier categoría de la lista se encuentra a sí misma por nombre y por slug', () => {
        fc.assert(fc.property(fc.constantFrom(...CATEGORIES), (cat) => {
            expect(findCategory(CATEGORIES, cat.name)).toBe(cat);
            expect(findCategory(CATEGORIES, cat.slug)).toBe(cat);
            expect(categoryLabel(CATEGORIES, cat.slug)).toBe(cat.name);
        }));
    });
});
