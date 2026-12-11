import { Plus, Trash2, Layers, Shirt } from 'lucide-react';
import { addStandardSizes, variantsStock } from './productForm';

/**
 * @component VariantsTab
 * @description Pestaña "Tallas": una fila por talla/color con su stock. El stock del
 * producto es siempre la suma (el servidor hace lo mismo con syncProductStock).
 * Las variantes existentes conservan su id al editarlas.
 */
export default function VariantsTab({ variants, onChange }) {
    const update = (index, field, value) => onChange(variants.map((v, i) => (i === index ? { ...v, [field]: value } : v)));
    const remove = (index) => onChange(variants.filter((_, i) => i !== index));
    const add = () => onChange([...variants, { size: '', color: '', stock: 0, sku: '' }]);

    return (
        <div className="product-tab">
            <div className="product-tab-head">
                <div>
                    <h4 className="admin-card-title">Tallas y colores</h4>
                    <p className="admin-hint">Total en stock: <strong>{variantsStock(variants)}</strong></p>
                </div>
                <div className="admin-page-actions">
                    <button type="button" onClick={() => onChange(addStandardSizes(variants))} className="btn-secondary btn-small">
                        <Shirt size={14} aria-hidden="true" /> Tallas S–XL
                    </button>
                    <button type="button" onClick={add} className="btn-secondary btn-small">
                        <Plus size={14} aria-hidden="true" /> Añadir fila
                    </button>
                </div>
            </div>

            {variants.length === 0 ? (
                <div className="admin-empty">
                    <Layers size={30} aria-hidden="true" />
                    <p>Sin tallas: se usa el stock general de la pestaña "Básico".</p>
                </div>
            ) : (
                <div className="variant-list">
                    {variants.map((variant, idx) => (
                        <div key={variant.id ?? `new-${idx}`} className="variant-row">
                            <label className="form-group">
                                <span className="label-text">Talla</span>
                                <input type="text" value={variant.size} onChange={e => update(idx, 'size', e.target.value)} className="input-field-small" placeholder="M" />
                            </label>
                            <label className="form-group">
                                <span className="label-text">Color</span>
                                <input type="text" value={variant.color || ''} onChange={e => update(idx, 'color', e.target.value)} className="input-field-small" placeholder="Negro" />
                            </label>
                            <label className="form-group">
                                <span className="label-text">Stock</span>
                                <input type="number" min="0" inputMode="numeric" value={variant.stock} onChange={e => update(idx, 'stock', parseInt(e.target.value) || 0)} className="input-field-small" />
                            </label>
                            <label className="form-group">
                                <span className="label-text">SKU</span>
                                <input type="text" value={variant.sku || ''} onChange={e => update(idx, 'sku', e.target.value)} className="input-field-small" placeholder="P-001-M" />
                            </label>
                            <button type="button" onClick={() => remove(idx)} className="icon-btn-red variant-remove" aria-label={`Quitar talla ${variant.size || idx + 1}`}>
                                <Trash2 size={16} aria-hidden="true" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
