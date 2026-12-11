import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
    emptyProduct, productToForm, toProductFormData, variantsStock, filterProducts, stockLevel, lifecycleOf,
    addStandardSizes, validateProduct, STANDARD_SIZES,
} from './productForm';

const CATEGORIES = [{ name: 'Anime', slug: 'anime' }, { name: 'Panamá', slug: 'panama' }];

describe('productForm', () => {
    it('un producto nuevo usa la primera categoría y no va excluido del feed', () => {
        const form = emptyProduct(CATEGORIES);
        expect(form.category).toBe('anime');
        expect(form.exclude_from_feed).toBe(false);
        expect(emptyProduct([]).category).toBe('');
    });

    it('al editar normaliza la categoría al slug y conserva la marca del feed', () => {
        const form = productToForm({ id: 'p1', title: 'Gojo', category: 'Panamá', price: '24.99', exclude_from_feed: true, updated_at: 'X' }, CATEGORIES);
        expect(form).toMatchObject({ id: 'p1', category: 'panama', exclude_from_feed: true, expected_updated_at: 'X', image_file: null });
    });

    it('el stock con variantes es su suma y el FormData lo usa', () => {
        const variants = [{ size: 'S', stock: '2' }, { size: 'M', stock: 3 }, { size: 'L', stock: 'x' }];
        expect(variantsStock(variants)).toBe(5);
        const data = toProductFormData({ ...emptyProduct(CATEGORIES), stock: 99, variants });
        expect(data.get('stock')).toBe('5');
        expect(JSON.parse(data.get('variants'))).toHaveLength(3);
        expect(data.get('exclude_from_feed')).toBe('false');
        expect(data.get('id')).toBe(''); // nunca la cadena "null"
    });

    it('manda la foto nueva como archivo y si no hay, la URL actual', () => {
        const file = new File(['x'], 'foto.webp', { type: 'image/webp' });
        const withFile = toProductFormData({ ...emptyProduct(), image_file: file, image_url: 'data:image/webp;base64,AA' });
        expect(withFile.get('image')).toBeInstanceOf(File);
        expect(withFile.get('image_url')).toBeNull();
        const withUrl = toProductFormData({ ...emptyProduct(), hover_image_url: '/uploads/products/a.webp' });
        expect(withUrl.get('hover_image_url')).toBe('/uploads/products/a.webp');
        expect(withUrl.get('hover_image')).toBeNull();
    });

    it('la búsqueda encuentra por título, categoría, franquicia o SKU y nunca inventa resultados', () => {
        const products = [
            { title: 'Camiseta Gojo', category: 'anime', sub_category: 'Jujutsu Kaisen', sku: 'JJK-01' },
            { title: 'Pollera', category: 'panama', sub_category: 'Fiestas Patrias', sku: null },
        ];
        expect(filterProducts(products, 'jujutsu')).toHaveLength(1);
        expect(filterProducts(products, 'jjk')).toHaveLength(1);
        expect(filterProducts(products, '  ')).toBe(products);
        fc.assert(fc.property(fc.string(), (term) => {
            const result = filterProducts(products, term);
            expect(result.every(p => products.includes(p))).toBe(true);
        }));
    });

    it('semáforo de stock y estados desconocidos', () => {
        expect([stockLevel(0), stockLevel(3), stockLevel(11)]).toEqual(['out', 'low', 'ok']);
        expect(lifecycleOf('Raro').label).toBe('Publicado');
    });

    it('las tallas estándar solo se añaden si faltan y no tocan las existentes', () => {
        const existing = [{ id: 7, size: 'm', color: '', stock: 4, sku: 'X' }];
        const result = addStandardSizes(existing);
        expect(result[0]).toBe(existing[0]);
        expect(result.map(v => v.size.toUpperCase())).toEqual(['M', 'S', 'L', 'XL']);
        expect(addStandardSizes(result)).toHaveLength(4);
        fc.assert(fc.property(fc.array(fc.constantFrom(...STANDARD_SIZES, 'XXL')), (sizes) => {
            const variants = sizes.map(size => ({ size, stock: 1 }));
            const out = addStandardSizes(variants);
            expect(out.slice(0, variants.length)).toEqual(variants);
            for (const s of STANDARD_SIZES) expect(out.some(v => v.size === s)).toBe(true);
        }));
    });

    it('valida nombre, categoría, precio, descuento y tallas antes de guardar', () => {
        const ok = { ...emptyProduct(CATEGORIES), title: 'Gojo', price: '24.99' };
        expect(validateProduct(ok)).toBeNull();
        expect(validateProduct({ ...ok, title: '  ' })).toMatch(/nombre/);
        expect(validateProduct({ ...ok, category: '' })).toMatch(/categoría/);
        expect(validateProduct({ ...ok, price: '0' })).toMatch(/precio/);
        expect(validateProduct({ ...ok, discount: 120 })).toMatch(/descuento/);
        expect(validateProduct({ ...ok, variants: [{ size: '', stock: 1 }] })).toMatch(/talla/);
        expect(validateProduct({ ...ok, variants: [{ size: 'M' }, { size: 'm ' }] })).toMatch(/repetida/);
        expect(validateProduct({ ...ok, variants: [{ size: 'M', color: 'Negro' }, { size: 'M', color: 'Blanco' }] })).toBeNull();
    });
});
