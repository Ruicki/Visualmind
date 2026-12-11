/**
 * @file cartSync.js
 * @description Ajusta el carrito cuando la tienda cambia de fuente de productos (RF-51):
 * del catálogo integrado a la tienda real o al revés. Los IDs no coinciden entre ambas,
 * así que los productos se emparejan por título (el seed crea los productos reales con
 * los mismos títulos que `catalogData.js`).
 */

/** Título normalizado: sin acentos, minúsculas y espacios simples. */
export const titleKey = (value) => String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const colorName = (color) => (color && typeof color === 'object' ? color.name : color) || 'default';

/** Mismo formato de ID de línea que `addToCart` en CartContext. */
export const variantIdFor = (productId, color, size) => `${productId}-${colorName(color)}-${size || 'default'}`;

/** ¿La talla elegida existe en el producto? Sin variantes, cualquier talla vale. */
const hasSize = (product, size) => {
    const variants = Array.isArray(product.variants) ? product.variants : [];
    if (!size || variants.length === 0) return true;
    return variants.some(v => String(v.size) === String(size));
};

/**
 * @param {Array} items Carrito actual.
 * @param {Array} products Productos visibles de la fuente actual (`GET /products`).
 * @param {'catalog'|'live'} origin Fuente actual.
 * @returns {{ items: Array, removed: string[], changed: boolean }}
 *   `removed` son los títulos que ya no se pueden comprar (producto o talla inexistente).
 */
export function reconcileCart(items, products, origin) {
    const list = Array.isArray(items) ? items : [];
    if (!list.some(item => item.origin !== origin)) return { items: list, removed: [], changed: false };

    const byTitle = new Map();
    for (const p of Array.isArray(products) ? products : []) {
        const key = titleKey(p.title);
        if (key && !byTitle.has(key)) byTitle.set(key, p);
    }

    const result = [];
    const removed = [];
    for (const item of list) {
        let next = item;
        if (item.origin !== origin) {
            const match = byTitle.get(titleKey(item.title));
            if (!match || !hasSize(match, item.selectedSize)) {
                removed.push(item.title);
                continue;
            }
            next = {
                ...item,
                ...match,
                selectedSize: item.selectedSize,
                selectedColor: item.selectedColor,
                quantity: item.quantity,
                origin,
                variantUniqueId: variantIdFor(match.id, item.selectedColor, item.selectedSize),
            };
        }
        const same = result.find(r => r.variantUniqueId === next.variantUniqueId);
        if (same) same.quantity += next.quantity;
        else result.push({ ...next });
    }
    return { items: result, removed, changed: true };
}
