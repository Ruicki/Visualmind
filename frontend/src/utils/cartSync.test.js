import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { reconcileCart, titleKey, variantIdFor } from './cartSync';

const LIVE = [
    { id: 101, title: 'Camiseta Panamá', price: '22.00', variants: [{ size: 'S' }, { size: 'M' }] },
    { id: 102, title: 'Snoopy Smile', price: '18.50', variants: [] },
];

const catalogItem = (id, title, size, quantity = 1) => ({
    id, title, price: '20.00', selectedSize: size, quantity, origin: 'catalog',
    variantUniqueId: variantIdFor(id, null, size),
});

describe('cartSync', () => {
    it('normaliza títulos sin acentos ni mayúsculas', () => {
        expect(titleKey('  Camiseta  PANAMÁ ')).toBe('camiseta panama');
        expect(titleKey(null)).toBe('');
    });

    it('no toca un carrito que ya es de la fuente actual', () => {
        const items = [{ ...catalogItem(1, 'Snoopy Smile', 'M'), origin: 'live' }];
        const result = reconcileCart(items, LIVE, 'live');
        expect(result.changed).toBe(false);
        expect(result.items).toBe(items);
    });

    it('pasa los productos del catálogo a los de la tienda real por título', () => {
        const { items, removed } = reconcileCart([catalogItem(7, 'camiseta panama', 'M', 2)], LIVE, 'live');
        expect(removed).toEqual([]);
        expect(items).toHaveLength(1);
        expect(items[0]).toMatchObject({ id: 101, price: '22.00', selectedSize: 'M', quantity: 2, origin: 'live' });
        expect(items[0].variantUniqueId).toBe('101-default-M');
    });

    it('quita lo que ya no existe o cuya talla no existe', () => {
        const { items, removed } = reconcileCart(
            [catalogItem(1, 'Diseño retirado', 'M'), catalogItem(2, 'Camiseta Panamá', 'XL'), catalogItem(3, 'Snoopy Smile', 'XL')],
            LIVE, 'live');
        expect(removed).toEqual(['Diseño retirado', 'Camiseta Panamá']);
        expect(items.map(i => i.id)).toEqual([102]); // sin variantes: cualquier talla vale
    });

    it('junta líneas que terminan siendo la misma variante', () => {
        const { items } = reconcileCart(
            [catalogItem(1, 'Camiseta Panamá', 'S', 1), { ...catalogItem(9, 'CAMISETA PANAMÁ', 'S', 3), origin: undefined }],
            LIVE, 'live');
        expect(items).toHaveLength(1);
        expect(items[0].quantity).toBe(4);
    });

    it('no pierde unidades: lo que queda más lo quitado suma lo que había', () => {
        const item = fc.record({
            title: fc.constantFrom('Camiseta Panamá', 'Snoopy Smile', 'Otro diseño'),
            size: fc.constantFrom('S', 'M', 'XL'),
            quantity: fc.integer({ min: 1, max: 5 }),
            origin: fc.constantFrom('catalog', 'live', undefined),
        });
        fc.assert(fc.property(fc.array(item, { maxLength: 8 }), (raw) => {
            const cart = raw.map((r, i) => ({ ...catalogItem(i + 1, r.title, r.size, r.quantity), origin: r.origin }));
            const { items, removed } = reconcileCart(cart, LIVE, 'live');
            const dropped = cart.filter(i => i.origin !== 'live'
                && (i.title === 'Otro diseño' || (i.title === 'Camiseta Panamá' && i.selectedSize === 'XL')));
            const sum = list => list.reduce((n, i) => n + i.quantity, 0);
            expect(removed).toHaveLength(dropped.length);
            expect(sum(items)).toBe(sum(cart) - sum(dropped));
            expect(new Set(items.map(i => i.variantUniqueId)).size).toBe(items.length);
            expect(items.every(i => i.origin === 'live')).toBe(true);
        }));
    });
});
