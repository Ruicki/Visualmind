import { Edit, Trash2, Zap, EyeOff } from 'lucide-react';
import { getProductImage } from '../../../utils/imageUtils';
import { findCategory } from '../../../utils/categories';
import { lifecycleOf, stockLevel } from './productForm';

const categoryOf = (categories, value) => findCategory(categories, value) || { name: value || '—', icon: '🏷️' };

function LifecyclePill({ state }) {
    const { label, color } = lifecycleOf(state);
    return <span className="admin-pill" style={{ background: `${color}1a`, color }}>{label}</span>;
}

function Stock({ product }) {
    return (
        <span className="product-stock">
            <span className={`stock-dot stock-dot--${stockLevel(product.stock)}`} aria-hidden="true" />
            <strong>{product.stock}</strong>
            {product.variants?.length > 0 && <span className="admin-muted"> · {product.variants.length} tallas</span>}
        </span>
    );
}

function Flags({ product }) {
    if (!product.campaign_id && !product.exclude_from_feed) return null;
    return (
        <span className="product-flags">
            {product.campaign_id && <span><Zap size={12} aria-hidden="true" /> Evento</span>}
            {product.exclude_from_feed && <span><EyeOff size={12} aria-hidden="true" /> Fuera del feed</span>}
        </span>
    );
}

function Actions({ product, onEdit, onDelete }) {
    return (
        <span className="product-actions">
            <button type="button" onClick={() => onEdit(product)} className="icon-btn-blue" aria-label={`Editar ${product.title}`}><Edit size={16} /></button>
            <button type="button" onClick={() => onDelete(product)} className="icon-btn-red" aria-label={`Eliminar ${product.title}`}><Trash2 size={16} /></button>
        </span>
    );
}

const price = (value) => `$${Number(value).toFixed(2)}`;

/**
 * @component ProductTable
 * @description Lista de productos del admin: tabla en escritorio y tarjetas en el celular.
 */
export default function ProductTable({ products, categories, onEdit, onDelete }) {
    return (
        <>
            <div className="admin-table-wrap admin-desktop-only">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Categoría</th>
                            <th>Franquicia</th>
                            <th>Stock</th>
                            <th>Precio</th>
                            <th>Estado</th>
                            <th className="admin-th-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map(product => {
                            const category = categoryOf(categories, product.category);
                            return (
                                <tr key={product.id} className="table-row-hover">
                                    <td>
                                        <span className="product-cell">
                                            <img className="product-thumb" src={getProductImage(null, product.image_url)} alt="" loading="lazy" />
                                            <span className="product-cell-text">
                                                <strong>{product.title}</strong>
                                                {product.sku && <span className="admin-muted">SKU: {product.sku}</span>}
                                            </span>
                                        </span>
                                    </td>
                                    <td><span className="admin-pill admin-pill-neutral">{category.icon} {category.name}</span></td>
                                    <td>{product.sub_category ? <span className="admin-pill admin-pill-neutral">{product.sub_category}</span> : <span className="admin-muted">—</span>}</td>
                                    <td><Stock product={product} /></td>
                                    <td className="admin-nowrap"><strong>{price(product.price)}</strong></td>
                                    <td><LifecyclePill state={product.lifecycle_state} /><Flags product={product} /></td>
                                    <td className="admin-th-right"><Actions product={product} onEdit={onEdit} onDelete={onDelete} /></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <ul className="admin-mobile-cards">
                {products.map(product => {
                    const category = categoryOf(categories, product.category);
                    return (
                        <li key={product.id} className="admin-mobile-card">
                            <img className="product-thumb product-thumb-lg" src={getProductImage(null, product.image_url)} alt="" loading="lazy" />
                            <div className="admin-mobile-card-body">
                                <strong className="admin-mobile-card-title">{product.title}</strong>
                                <span className="admin-muted">{category.icon} {category.name}{product.sub_category ? ` · ${product.sub_category}` : ''}</span>
                                <span className="admin-mobile-card-row">
                                    <strong>{price(product.price)}</strong>
                                    <Stock product={product} />
                                </span>
                                <span className="admin-mobile-card-row">
                                    <LifecyclePill state={product.lifecycle_state} />
                                    <Flags product={product} />
                                </span>
                            </div>
                            <Actions product={product} onEdit={onEdit} onDelete={onDelete} />
                        </li>
                    );
                })}
            </ul>
        </>
    );
}
