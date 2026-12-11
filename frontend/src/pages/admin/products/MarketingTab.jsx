import { Home, Sparkles, EyeOff, Calendar, Star } from 'lucide-react';
import ToggleCard from './ToggleCard';
import { LIFECYCLE_OPTIONS } from './productForm';

/**
 * @component MarketingTab
 * @description Pestaña "Visibilidad": dónde aparece el producto (portada, etiqueta NEW,
 * catálogo de Meta/Google), su estado, orden, colección y evento.
 */
export default function MarketingTab({ form, set, collections, campaigns }) {
    return (
        <div className="product-tab">
            <div className="toggle-grid">
                <ToggleCard
                    icon={<Home size={22} aria-hidden="true" />}
                    title="Mostrar en la portada"
                    description='Aparece en "Explora el catálogo" de la página principal.'
                    checked={!!form.show_on_home}
                    onChange={(v) => set({ show_on_home: v })}
                />
                <ToggleCard
                    icon={<Sparkles size={22} aria-hidden="true" />}
                    title="Nueva llegada"
                    description='Lleva la etiqueta "NEW" en la tienda.'
                    checked={!!form.new_arrival}
                    onChange={(v) => set({ new_arrival: v, is_new: v })}
                />
                <ToggleCard
                    icon={<EyeOff size={22} aria-hidden="true" />}
                    title="No anunciar en Meta/Google"
                    description="Se ve en la tienda, pero no sale en el catálogo de Instagram, Facebook ni Google."
                    checked={!!form.exclude_from_feed}
                    onChange={(v) => set({ exclude_from_feed: v })}
                />
            </div>
            <p className="admin-hint admin-hint-icon">
                <Star size={14} aria-hidden="true" />
                El carrusel de destacados de la portada se arma en Catálogo → Destacados.
            </p>

            <div className="admin-form-grid-2">
                <label className="form-group">
                    <span className="label-text">Estado</span>
                    <select value={form.lifecycle_state} onChange={e => set({ lifecycle_state: e.target.value })} className="custom-select">
                        {LIFECYCLE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </label>
                <label className="form-group">
                    <span className="label-text">Prioridad (mayor = más arriba)</span>
                    <input type="number" inputMode="numeric" value={form.priority} onChange={e => set({ priority: parseInt(e.target.value) || 0 })} className="input-field" />
                </label>
            </div>

            <div className="admin-form-grid-2">
                <label className="form-group">
                    <span className="label-text">Colección</span>
                    <select value={form.collection_id} onChange={e => set({ collection_id: e.target.value })} className="custom-select">
                        <option value="">Sin colección</option>
                        {collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </label>
                <label className="form-group">
                    <span className="label-text">Evento (campaña o temporada)</span>
                    <select value={form.campaign_id} onChange={e => set({ campaign_id: e.target.value })} className="custom-select">
                        <option value="">Sin evento</option>
                        {campaigns.map(c => (
                            <option key={c.id} value={c.id}>
                                {c.type === 'season' ? '🍂' : '🔥'} {c.name}{c.is_active ? ' (activo)' : ''}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <label className="form-group admin-field-narrow">
                <span className="label-text admin-hint-icon"><Calendar size={14} aria-hidden="true" /> Fecha de lanzamiento</span>
                <input type="date" value={form.launch_date} onChange={e => set({ launch_date: e.target.value })} className="input-field" />
            </label>
        </div>
    );
}
