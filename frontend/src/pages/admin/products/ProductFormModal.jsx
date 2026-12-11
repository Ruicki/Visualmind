import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Save, Loader, Info, Layers, Megaphone, Settings, AlertTriangle } from 'lucide-react';
import api from '../../../api/axiosConfig';
import { compressImage } from '../../../utils/imageUtils';
import { toProductFormData, validateProduct, variantsStock, ACCEPTED_IMAGE_TYPES } from './productForm';
import BasicTab from './BasicTab';
import VariantsTab from './VariantsTab';
import MarketingTab from './MarketingTab';
import AdvancedTab from './AdvancedTab';

const TABS = [
    { id: 'basic', label: 'Básico', icon: Info },
    { id: 'variants', label: 'Tallas', icon: Layers },
    { id: 'marketing', label: 'Visibilidad', icon: Megaphone },
    { id: 'advanced', label: 'Avanzado', icon: Settings },
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const readAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
});

/**
 * @component ProductFormModal
 * @description Crear o editar un producto. Guarda con POST/PUT /products y llama a
 * onSaved() al terminar; si el producto cambió mientras se editaba (409 STALE_PRODUCT)
 * avisa y recarga la lista.
 */
export default function ProductFormModal({ initial, categories, collections, campaigns, subCategories, onClose, onSaved }) {
    const [form, setForm] = useState(initial);
    const [tab, setTab] = useState('basic');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [skuError, setSkuError] = useState(null);
    const [customCategory, setCustomCategory] = useState(false);

    const set = (patch) => setForm(prev => ({ ...prev, ...patch }));
    const setVariants = (variants) => setForm(prev => ({
        ...prev,
        variants,
        stock: variants.length ? variantsStock(variants) : prev.stock,
    }));

    const handleImage = async (file, kind) => {
        if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
            setError('Solo se aceptan fotos JPG, PNG o WebP.');
            return;
        }
        if (file.size > MAX_IMAGE_BYTES) {
            setError('La foto pesa más de 5 MB.');
            return;
        }
        try {
            const compressed = await compressImage(file);
            const preview = await readAsDataUrl(compressed);
            set(kind === 'main'
                ? { image_file: compressed, image_url: preview }
                : { hover_image_file: compressed, hover_image_url: preview });
            setError(null);
        } catch (err) {
            console.error('Error al procesar la imagen:', err);
            setError('No se pudo procesar la foto. Prueba con otra.');
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        const problem = validateProduct(form);
        if (problem) {
            setError(problem);
            setTab(/talla/.test(problem) ? 'variants' : 'basic');
            return;
        }
        setSaving(true);
        setError(null);
        setSkuError(null);
        try {
            const data = toProductFormData(form);
            if (form.id) await api.put(`/products/${form.id}`, data);
            else await api.post('/products', data);
            onSaved();
        } catch (err) {
            const body = err.response?.data || {};
            if (body.code === 'STALE_PRODUCT') {
                window.alert(body.error || 'El producto cambió mientras lo editabas. Vuelve a abrirlo.');
                onSaved();
            } else if (err.response?.status === 409) {
                setSkuError(body.error || 'Ese SKU ya existe.');
                setTab('basic');
            } else {
                setError(body.error || err.message || 'No se pudo guardar.');
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal-overlay">
            <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 16 }}
                className="product-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="product-modal-title"
            >
                <header className="product-modal-header">
                    <div>
                        <h3 id="product-modal-title">{form.id ? 'Editar producto' : 'Nuevo producto'}</h3>
                        <p className="admin-hint">Datos, tallas y dónde se muestra.</p>
                    </div>
                    <button type="button" onClick={onClose} className="close-btn" aria-label="Cerrar"><X size={20} /></button>
                </header>

                <div className="product-modal-tabs" role="tablist">
                    {TABS.map(t => (
                        <button
                            key={t.id}
                            type="button"
                            role="tab"
                            aria-selected={tab === t.id}
                            onClick={() => setTab(t.id)}
                            className={`product-modal-tab${tab === t.id ? ' active' : ''}`}
                        >
                            <t.icon size={16} aria-hidden="true" /> {t.label}
                        </button>
                    ))}
                </div>

                <form id="product-form" className="product-modal-body" onSubmit={handleSave} noValidate>
                    {error && (
                        <p className="admin-form-error admin-form-error-box" role="alert">
                            <AlertTriangle size={16} aria-hidden="true" /> {error}
                        </p>
                    )}
                    {tab === 'basic' && (
                        <BasicTab
                            form={form}
                            set={set}
                            categories={categories}
                            subCategories={subCategories}
                            skuError={skuError}
                            customCategory={customCategory}
                            setCustomCategory={setCustomCategory}
                            onImage={handleImage}
                        />
                    )}
                    {tab === 'variants' && <VariantsTab variants={form.variants || []} onChange={setVariants} />}
                    {tab === 'marketing' && <MarketingTab form={form} set={set} collections={collections} campaigns={campaigns} />}
                    {tab === 'advanced' && <AdvancedTab form={form} set={set} />}
                </form>

                <footer className="product-modal-footer">
                    <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
                    <button form="product-form" type="submit" disabled={saving} className="btn-primary product-modal-save">
                        {saving ? <Loader className="spin" size={18} /> : <Save size={18} />}
                        {saving ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Crear producto'}
                    </button>
                </footer>
            </motion.div>
        </div>
    );
}
