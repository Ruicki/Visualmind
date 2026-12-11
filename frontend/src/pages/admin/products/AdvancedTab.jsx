const LAYOUTS = [
    { id: 'standard', label: 'Estándar', desc: 'Tarjeta 4:5' },
    { id: 'portrait', label: 'Retrato', desc: 'Más alta' },
    { id: 'hero', label: 'Hero', desc: 'Ancha 16:9' },
];

/**
 * @component AdvancedTab
 * @description Pestaña "Avanzado": forma de la tarjeta en la tienda y notas internas
 * (las notas nunca llegan a la tienda pública).
 */
export default function AdvancedTab({ form, set }) {
    return (
        <div className="product-tab">
            <div className="form-group">
                <span className="label-text" id="product-layout-label">Forma de la tarjeta en la tienda</span>
                <div className="layout-options" role="group" aria-labelledby="product-layout-label">
                    {LAYOUTS.map(opt => (
                        <button
                            key={opt.id}
                            type="button"
                            aria-pressed={form.layout_preference === opt.id}
                            onClick={() => set({ layout_preference: opt.id })}
                            className={`layout-option${form.layout_preference === opt.id ? ' active' : ''}`}
                        >
                            <strong>{opt.label}</strong>
                            <span>{opt.desc}</span>
                        </button>
                    ))}
                </div>
            </div>
            <label className="form-group">
                <span className="label-text">Notas internas</span>
                <textarea
                    value={form.admin_notes}
                    onChange={e => set({ admin_notes: e.target.value })}
                    className="input-field"
                    rows={5}
                    placeholder="Proveedor, ideas, recordatorios… Solo las ve el admin."
                />
            </label>
        </div>
    );
}
