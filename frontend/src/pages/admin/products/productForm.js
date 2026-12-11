/**
 * @file productForm.js
 * @description Lógica pura del formulario de productos del admin: valores iniciales,
 * producto → formulario, formulario → FormData, stock de las variantes y búsqueda.
 */
import { findCategory } from '../../../utils/categories';

/** Estados del ciclo de vida: etiqueta y color. Solo Published/Legacy se ven en la tienda. */
export const LIFECYCLE = {
    Published: { label: 'Publicado', color: '#10b981' },
    Draft: { label: 'Borrador', color: '#9ca3af' },
    Legacy: { label: 'Legado', color: '#f59e0b' },
    Archived: { label: 'Archivado', color: '#ef4444' },
};

export const LIFECYCLE_OPTIONS = [
    ['Draft', 'Borrador (oculto)'],
    ['Published', 'Publicado (en la tienda)'],
    ['Legacy', 'Legado (versión anterior, sigue visible)'],
    ['Archived', 'Archivado (solo histórico)'],
];

export const lifecycleOf = (state) => LIFECYCLE[state] || LIFECYCLE.Published;

const today = () => new Date().toISOString().split('T')[0];

/** Formulario vacío para un producto nuevo (categoría: la primera disponible). */
export const emptyProduct = (categories = []) => ({
    id: null,
    title: '',
    description: '',
    category: categories[0]?.slug || '',
    sub_category: '',
    parent_category: '',
    price: '',
    discount: 0,
    sku: '',
    stock: 0,
    tags: '',
    image_url: '',
    image_file: null,
    hover_image_url: '',
    hover_image_file: null,
    featured: false,
    show_on_home: false,
    exclude_from_feed: false,
    is_new: false,
    new_arrival: false,
    launch_date: today(),
    lifecycle_state: 'Published',
    priority: 0,
    campaign_id: '',
    collection_id: '',
    layout_preference: 'standard',
    admin_notes: '',
    variants: [],
});

/** Producto del servidor → formulario de edición. */
export const productToForm = (product, categories = []) => ({
    ...emptyProduct(categories),
    id: product.id,
    title: product.title || '',
    description: product.description || '',
    // Datos viejos guardaban el nombre de la categoría: se normaliza al slug
    category: findCategory(categories, product.category)?.slug || product.category || '',
    sub_category: product.sub_category || '',
    parent_category: product.parent_category || '',
    price: product.price ?? '',
    discount: product.discount || 0,
    sku: product.sku || '',
    stock: product.stock || 0,
    tags: product.tags || '',
    image_url: product.image_url || '',
    hover_image_url: product.hover_image_url || '',
    featured: !!product.featured,
    show_on_home: !!product.show_on_home,
    exclude_from_feed: !!product.exclude_from_feed,
    is_new: !!(product.is_new || product.new_arrival),
    new_arrival: !!product.new_arrival,
    launch_date: product.launch_date ? new Date(product.launch_date).toISOString().split('T')[0] : '',
    lifecycle_state: product.lifecycle_state || 'Published',
    priority: product.priority || 0,
    campaign_id: product.campaign_id || '',
    collection_id: product.collection_id || '',
    layout_preference: product.layout_preference || 'standard',
    admin_notes: product.admin_notes || '',
    variants: product.variants || [],
    // El servidor rechaza el guardado si el producto cambió (p. ej. una venta) desde aquí
    expected_updated_at: product.updated_at || '',
});

/** Suma del stock de las variantes. */
export const variantsStock = (variants) => (variants || []).reduce((sum, v) => sum + (parseInt(v.stock) || 0), 0);

const IMAGE_KEYS = ['image_file', 'image_url', 'hover_image_file', 'hover_image_url'];

/**
 * Formulario → FormData para POST/PUT /products. Con variantes, el stock es su suma.
 * Las fotos nuevas van como archivo; si no hay archivo se reenvía la URL actual.
 */
export function toProductFormData(form) {
    const data = new FormData();
    const stock = form.variants?.length ? variantsStock(form.variants) : form.stock;
    for (const [key, value] of Object.entries(form)) {
        if (IMAGE_KEYS.includes(key)) continue;
        if (key === 'variants') data.append('variants', JSON.stringify(value || []));
        else if (key === 'stock') data.append('stock', stock);
        else data.append(key, value ?? '');
    }
    if (form.image_file) data.append('image', form.image_file);
    else if (form.image_url) data.append('image_url', form.image_url);
    if (form.hover_image_file) data.append('hover_image', form.hover_image_file);
    else if (form.hover_image_url) data.append('hover_image_url', form.hover_image_url);
    return data;
}

/** Búsqueda del listado: título, categoría, franquicia o SKU. */
export const filterProducts = (products, term) => {
    const q = String(term || '').trim().toLowerCase();
    if (!q) return products;
    return products.filter(p => [p.title, p.category, p.sub_category, p.sku]
        .some(f => String(f || '').toLowerCase().includes(q)));
};

/** Semáforo del stock: verde > 10, ámbar 1–10, rojo 0. */
export const stockLevel = (stock) => (stock > 10 ? 'ok' : stock > 0 ? 'low' : 'out');

/** Los mismos formatos de foto que acepta el servidor (verifica la firma real del archivo). */
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Tallas de las camisetas, en el orden en que se muestran. */
export const STANDARD_SIZES = ['S', 'M', 'L', 'XL'];

/** Añade las tallas estándar que falten (stock 0), sin tocar las variantes existentes. */
export function addStandardSizes(variants = [], sizes = STANDARD_SIZES) {
    const have = new Set(variants.map(v => String(v.size || '').trim().toUpperCase()));
    const missing = sizes.filter(s => !have.has(s.toUpperCase()));
    return [...variants, ...missing.map(size => ({ size, color: '', stock: 0, sku: '' }))];
}

/**
 * Revisa el formulario antes de enviarlo. Devuelve el primer problema (texto para el admin)
 * o null. Se valida aquí porque los campos de otras pestañas no están en el DOM.
 */
export function validateProduct(form) {
    if (!String(form.title || '').trim()) return 'Escribe el nombre del producto.';
    if (!String(form.category || '').trim()) return 'Elige una categoría para el producto.';
    if (!(Number(form.price) > 0)) return 'El precio debe ser mayor que 0.';
    const discount = Number(form.discount || 0);
    if (!(discount >= 0 && discount <= 100)) return 'El descuento va de 0 a 100 %.';
    const seen = new Set();
    for (const v of form.variants || []) {
        const size = String(v.size || '').trim().toUpperCase();
        if (!size) return 'Cada variante necesita una talla.';
        const key = `${size}|${String(v.color || '').trim().toLowerCase()}`;
        if (seen.has(key)) return `La talla ${size} está repetida.`;
        seen.add(key);
    }
    return null;
}
