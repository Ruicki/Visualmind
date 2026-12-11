/**
 * @file AdminProducts.jsx
 * @description Catálogo del panel: pestañas Productos / Categorías / Colecciones / Destacados
 * (la pestaña vive en la URL, ?seccion=...). Esta página carga los datos y coordina la lista
 * y el formulario; las piezas están en ./products/.
 */
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Loader, Package, Tag, Layers, Star } from 'lucide-react';
import api from '../../api/axiosConfig';
import { useLanguage } from '../../context/LanguageContext';
import AdminPageHeader from './AdminPageHeader';
import AdminCategories from './AdminCategories';
import AdminCollections from './AdminCollections';
import AdminFeaturedProducts from './AdminFeaturedProducts';
import ProductTable from './products/ProductTable';
import ProductFormModal from './products/ProductFormModal';
import { emptyProduct, productToForm, filterProducts } from './products/productForm';

const SECTION_TABS = [
    { id: 'products', label: 'Productos', icon: Package },
    { id: 'categories', label: 'Categorías', icon: Tag },
    { id: 'collections', label: 'Colecciones', icon: Layers },
    { id: 'featured', label: 'Destacados', icon: Star },
];
const SECTION_IDS = SECTION_TABS.map(s => s.id);

/** Lista de productos con buscador y el modal de crear/editar. */
function ProductsSection() {
    const { t } = useLanguage();
    const [products, setProducts] = useState([]);
    const [meta, setMeta] = useState({ categories: [], collections: [], campaigns: [], subCategories: [] });
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState(null); // { key, initial }

    useEffect(() => {
        let alive = true;
        Promise.all([
            api.get('/products/admin'),
            api.get('/categories'),
            api.get('/collections'),
            api.get('/campaigns/admin'),
            api.get('/products/sub-categories').catch(() => ({ data: [] })),
        ]).then(([productsRes, categoriesRes, collectionsRes, campaignsRes, subRes]) => {
            if (!alive) return;
            setProducts(productsRes.data || []);
            setMeta({
                categories: categoriesRes.data || [],
                collections: collectionsRes.data || [],
                campaigns: campaignsRes.data || [],
                subCategories: subRes.data || [],
            });
            setLoadError(null);
        }).catch((error) => {
            console.error('Error al cargar el catálogo:', error);
            if (alive) setLoadError(error.response?.data?.error || error.message);
        }).finally(() => {
            if (alive) setLoading(false);
        });
        return () => { alive = false; };
    }, [reloadKey]);

    const reload = () => setReloadKey(k => k + 1);

    const handleDelete = async (product) => {
        if (!window.confirm(`¿Eliminar "${product.title}"? No se puede deshacer.`)) return;
        try {
            await api.delete(`/products/${product.id}`);
            setProducts(list => list.filter(p => p.id !== product.id));
        } catch (error) {
            window.alert(`${t('common.error', 'Error')}: ${error.response?.data?.error || error.message}`);
        }
    };

    const visible = filterProducts(products, search);
    const count = products.length;

    return (
        <>
            <AdminPageHeader
                title={t('admin.products', 'Productos')}
                subtitle={`${t('admin.products_subtitle', 'Precios, tallas, stock y visibilidad de cada camiseta.')}${loading ? '' : ` · ${count} ${count === 1 ? t('admin.product_one', 'producto') : t('admin.product_many', 'productos')}`}`}
            >
                <button type="button" onClick={() => setEditing({ key: 'new', initial: emptyProduct(meta.categories) })} className="btn-primary admin-btn-icon">
                    <Plus size={18} /> {t('admin.add_product', 'Nuevo producto')}
                </button>
            </AdminPageHeader>

            <label className="admin-search">
                <Search size={18} aria-hidden="true" />
                <input
                    type="search"
                    placeholder={t('admin.search_products', 'Buscar por nombre, categoría, franquicia o SKU')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label={t('admin.search_products', 'Buscar productos')}
                />
            </label>

            <div className="admin-card admin-card-flush">
                {loading ? (
                    <div className="admin-empty"><Loader className="spin" size={32} /></div>
                ) : loadError ? (
                    <div className="admin-empty">
                        <p>No se pudo cargar el catálogo: {loadError}</p>
                        <button type="button" onClick={reload} className="btn-secondary">Reintentar</button>
                    </div>
                ) : visible.length === 0 ? (
                    <div className="admin-empty">
                        <Package size={30} aria-hidden="true" />
                        <p>{count === 0 ? 'Todavía no hay productos. Crea el primero.' : `Nada coincide con "${search}".`}</p>
                    </div>
                ) : (
                    <ProductTable
                        products={visible}
                        categories={meta.categories}
                        onEdit={(product) => setEditing({ key: product.id, initial: productToForm(product, meta.categories) })}
                        onDelete={handleDelete}
                    />
                )}
            </div>

            <AnimatePresence>
                {editing && (
                    <ProductFormModal
                        key={editing.key}
                        initial={editing.initial}
                        categories={meta.categories}
                        collections={meta.collections}
                        campaigns={meta.campaigns}
                        subCategories={meta.subCategories}
                        onClose={() => setEditing(null)}
                        onSaved={() => { setEditing(null); reload(); }}
                    />
                )}
            </AnimatePresence>
        </>
    );
}

export default function AdminProducts() {
    const [searchParams, setSearchParams] = useSearchParams();
    const requested = searchParams.get('seccion');
    const section = SECTION_IDS.includes(requested) ? requested : 'products';
    const setSection = (id) => setSearchParams(id === 'products' ? {} : { seccion: id }, { replace: true });

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="admin-container">
            <div className="admin-tabs" role="tablist">
                {SECTION_TABS.map(tab => (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={section === tab.id}
                        onClick={() => setSection(tab.id)}
                        className={`admin-tab${section === tab.id ? ' active' : ''}`}
                    >
                        <tab.icon size={18} aria-hidden="true" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {section === 'products' && <ProductsSection />}
            {section === 'categories' && <AdminCategories />}
            {section === 'collections' && <AdminCollections />}
            {section === 'featured' && <AdminFeaturedProducts />}
        </motion.div>
    );
}
