import { findCategory } from '../../../utils/categories';
import ImageField from './ImageField';

const CUSTOM = '__custom__';

/**
 * @component BasicTab
 * @description Pestaña "Básico": nombre, SKU, categoría, franquicia, precio, stock,
 * descripción y fotos.
 */
export default function BasicTab({
    form, set, categories, subCategories, skuError,
    customCategory, setCustomCategory, onImage,
}) {
    const known = findCategory(categories, form.category);
    const showCustom = customCategory || (!!form.category && !known);
    const selectValue = showCustom ? CUSTOM : (known?.slug || '');
    const hasVariants = form.variants?.length > 0;

    return (
        <div className="product-tab">
            <div className="admin-form-grid-2">
                <label className="form-group">
                    <span className="label-text">Nombre *</span>
                    <input type="text" value={form.title} onChange={e => set({ title: e.target.value })} className="input-field" placeholder="Camiseta Gojo Satoru" />
                </label>
                <label className="form-group">
                    <span className="label-text">SKU general</span>
                    <input
                        type="text"
                        value={form.sku}
                        onChange={e => set({ sku: e.target.value })}
                        className={`input-field${skuError ? ' input-invalid' : ''}`}
                        placeholder="P-001"
                        aria-invalid={!!skuError}
                    />
                    {skuError && <span className="admin-form-error">{skuError}</span>}
                </label>
            </div>

            <div className="admin-form-grid-2">
                <div className="form-group">
                    <label className="label-text" htmlFor="product-category">Categoría *</label>
                    <select
                        id="product-category"
                        value={selectValue}
                        onChange={e => {
                            if (e.target.value === CUSTOM) {
                                setCustomCategory(true);
                            } else {
                                setCustomCategory(false);
                                set({ category: e.target.value });
                            }
                        }}
                        className="custom-select"
                    >
                        <option value="">Elegir categoría…</option>
                        {categories.map(cat => <option key={cat.id} value={cat.slug}>{cat.icon} {cat.name}</option>)}
                        <option value={CUSTOM}>✏️ Otra…</option>
                    </select>
                    {showCustom && (
                        <input
                            type="text"
                            value={form.category}
                            onChange={e => set({ category: e.target.value })}
                            className="input-field admin-mt"
                            placeholder="Nombre de la categoría"
                            aria-label="Categoría personalizada"
                        />
                    )}
                </div>
                <label className="form-group">
                    <span className="label-text">Franquicia</span>
                    <input list="product-sub-categories" value={form.sub_category} onChange={e => set({ sub_category: e.target.value })} className="input-field" placeholder="Jujutsu Kaisen, One Piece…" />
                    <datalist id="product-sub-categories">{subCategories.map(s => <option key={s} value={s} />)}</datalist>
                </label>
            </div>

            <div className="admin-form-grid-3">
                <label className="form-group">
                    <span className="label-text">Precio ($) *</span>
                    <input type="number" min="0" step="0.01" inputMode="decimal" value={form.price} onChange={e => set({ price: e.target.value })} className="input-field" />
                </label>
                <label className="form-group">
                    <span className="label-text">Descuento (%)</span>
                    <input type="number" min="0" max="100" inputMode="numeric" value={form.discount} onChange={e => set({ discount: parseInt(e.target.value) || 0 })} className="input-field" />
                </label>
                <label className="form-group">
                    <span className="label-text">Stock {hasVariants ? '(suma de tallas)' : ''}</span>
                    <input
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={form.stock}
                        onChange={e => set({ stock: parseInt(e.target.value) || 0 })}
                        className="input-field"
                        disabled={hasVariants}
                    />
                </label>
            </div>
            {hasVariants && <p className="admin-hint">El stock lo manejan las tallas (pestaña "Tallas").</p>}

            <label className="form-group">
                <span className="label-text">Descripción</span>
                <textarea
                    value={form.description}
                    onChange={e => set({ description: e.target.value })}
                    className="input-field"
                    rows={4}
                    placeholder="Tela, corte, detalles del diseño… Se muestra en la ficha del producto."
                />
            </label>

            <div className="admin-form-grid-2">
                <ImageField
                    label="Foto principal"
                    hint="JPG, PNG o WebP, máx. 5 MB. Mejor vertical (4:5)."
                    url={form.image_url}
                    file={form.image_file}
                    onFile={(file) => onImage(file, 'main')}
                />
                <ImageField
                    label="Foto al pasar el mouse"
                    hint="Opcional: por ejemplo la espalda de la camiseta."
                    url={form.hover_image_url}
                    file={form.hover_image_file}
                    onFile={(file) => onImage(file, 'hover')}
                />
            </div>
        </div>
    );
}
