import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axiosConfig';
import AdminPageHeader from './AdminPageHeader';
import { categoryKey, invalidateCategories } from '../../utils/categories';
import { 
    Tag, Plus, Trash2, Edit, CheckCircle2, 
    AlertCircle, Loader, RefreshCw, X, 
    ChevronRight, Save, Info
} from 'lucide-react';

const AVAILABLE_ICONS = [
    '👕', '👖', '👗', '🧥', '👟', '🧢', '🎒', '🕶️', '💍', '⌚', 
    '🎌', '🎨', '🎵', '🍿', '💻', '🎮', '✨', '🛹', '📻', '⚽', 
    '⚪', '📷', '🌿', '🐾', '🌸', '👻', '🤖', '✍️', '🌌', '🐉', 
    '🕹️', '💪', '🍕', '✈️', '🏎️', '😂', '💞', '🔥', '💎', '👑',
    '⚡', '🌈', '💀', '👽', '🖤', '💯', '🚀', '🔮', '🧸', '🩸'
];

/**
 * @component AdminCategories
 * @description Administración dinámica de categorías de productos.
 * Permite al administrador crear, editar y eliminar categorías reales de la base de datos.
 */
export default function AdminCategories() {
    const [categories, setCategories] = useState([]);
    const [productCounts, setProductCounts] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);
    
    // Estados para el Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        icon: '🏷️',
        description: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    /**
     * Carga las categorías de la tabla 'categories' y los conteos de productos.
     */
    const loadData = async () => {
        setLoading(true);
        try {
            const [catsRes, productsRes] = await Promise.all([
                api.get('/categories'),
                api.get('/products/admin')
            ]);

            setCategories(catsRes.data || []);

            // Contar productos por categoría
            const counts = {};
            // Clave normalizada: cuenta igual "anime" y "Anime" (datos viejos guardaban el nombre)
            (productsRes.data || []).forEach(p => {
                const key = categoryKey(p.category);
                if (key) counts[key] = (counts[key] || 0) + 1;
            });
            setProductCounts(counts);
        } catch (e) {
            console.error('Error loading categories:', e);
            showFeedback('error', 'Error al cargar datos del servidor.');
        } finally {
            setLoading(false);
        }
    };

    /** Productos de una categoría: por slug o por nombre (ambos normalizados). */
    const countFor = (cat) => {
        const bySlug = productCounts[categoryKey(cat.slug)] || 0;
        const nameKey = categoryKey(cat.name);
        return nameKey && nameKey !== categoryKey(cat.slug) ? bySlug + (productCounts[nameKey] || 0) : bySlug;
    };

    const showFeedback = (type, msg) => {
        setFeedback({ type, msg });
        setTimeout(() => setFeedback(null), 4000);
    };

    /**
     * Abre el modal para crear o editar.
     */
    const openModal = (category = null) => {
        if (category) {
            setEditingCategory(category);
            setFormData({
                name: category.name,
                slug: category.slug,
                icon: category.icon,
                description: category.description || ''
            });
        } else {
            setEditingCategory(null);
            setFormData({
                name: '',
                slug: '',
                icon: '🏷️',
                description: ''
            });
        }
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingCategory(null);
    };

    /**
     * Maneja el cambio en el nombre para autogenerar el slug.
     */
    const handleNameChange = (e) => {
        const name = e.target.value;
        const slug = name.toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '');
        
        setFormData(prev => ({ ...prev, name, slug }));
    };

    /**
     * Guarda la categoría (Create o Update).
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editingCategory) {
                await api.put(`/categories/${editingCategory.id}`, formData);
                showFeedback('success', 'Categoría actualizada correctamente.');
            } else {
                await api.post('/categories', formData);
                showFeedback('success', 'Nueva categoría creada.');
            }
            invalidateCategories();
            loadData();
            closeModal();
        } catch (error) {
            const errorMsg = error.response?.data?.error || 'Error al guardar.';
            showFeedback('error', errorMsg);
        } finally {
            setSaving(false);
        }
    };

    /**
     * Elimina una categoría.
     */
    const handleDelete = async (id, slug) => {
        if (countFor(categories.find(c => c.id === id) || { slug }) > 0) {
            showFeedback('error', 'No puedes eliminar una categoría que tiene productos asociados.');
            return;
        }

        if (!window.confirm('¿Estás seguro de eliminar esta categoría?')) return;

        try {
            await api.delete(`/categories/${id}`);
            showFeedback('success', 'Categoría eliminada.');
            invalidateCategories();
            loadData();
        } catch (error) {
            showFeedback('error', error.response?.data?.error || 'Error al eliminar.');
        }
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="admin-container">
            <AdminPageHeader title="Categorías" subtitle="Agrupan las camisetas en la tienda (Anime, Deportes…). Los productos guardan el slug.">
                <button onClick={loadData} className="refresh-btn" aria-label="Recargar" title="Recargar">
                    <RefreshCw size={18} />
                </button>
                <button onClick={() => openModal()} className="add-btn-premium">
                    <Plus size={20} /> Nueva categoría
                </button>
            </AdminPageHeader>

            {/* Feedback floating */}
            <AnimatePresence>
                {feedback && (
                    <motion.div 
                        initial={{ opacity: 0, y: -20, x: '-50%' }}
                        animate={{ opacity: 1, y: 0, x: '-50%' }}
                        exit={{ opacity: 0, y: -20, x: '-50%' }}
                        style={{
                            position: 'fixed', top: '2rem', left: '50%', zIndex: 1000,
                            padding: '1rem 2rem', borderRadius: '14px',
                            background: feedback.type === 'success' ? '#059669' : '#dc2626',
                            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                            color: 'white', display: 'flex', alignItems: 'center', gap: '0.8rem', fontWeight: '700'
                        }}
                    >
                        {feedback.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                        {feedback.msg}
                    </motion.div>
                )}
            </AnimatePresence>

            {loading ? (
                <div style={{ padding: '8rem 0', textAlign: 'center' }}>
                    <Loader className="spin" size={50} style={{ color: 'var(--primary)', opacity: 0.5 }} />
                </div>
            ) : (
                <div className="categories-grid-premium">
                    {categories.length === 0 ? (
                        <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '5rem', opacity: 0.5 }}>
                            <Tag size={48} style={{ marginBottom: '1rem' }} />
                            <p>No hay categorías registradas. Crea la primera.</p>
                        </div>
                    ) : (
                        categories.map((cat, i) => (
                            <motion.div
                                key={cat.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: i * 0.05 }}
                                className="category-card-premium"
                            >
                                <div className="card-badge">
                                    {countFor(cat)} {countFor(cat) === 1 ? 'producto' : 'productos'}
                                </div>
                                <div className="cat-icon-large">{cat.icon}</div>
                                <h3 className="cat-name">{cat.name}</h3>
                                <p className="cat-desc">{cat.description || 'Sin descripción'}</p>
                                <code className="cat-slug">/{cat.slug}</code>
                                
                                <div className="cat-actions-overlay">
                                    <button onClick={() => openModal(cat)} className="cat-action-btn edit">
                                        <Edit size={16} />
                                    </button>
                                    <button onClick={() => handleDelete(cat.id, cat.slug)} className="cat-action-btn delete">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            )}

            {/* Modal de Creación/Edición */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="modal-overlay-premium">
                        <motion.div 
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="modal-content-premium"
                        >
                            <div className="modal-header">
                                <h3>{editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}</h3>
                                <button onClick={closeModal} className="close-btn"><X size={20} /></button>
                            </div>
                            
                            <form onSubmit={handleSubmit} className="modal-form">
                                <div className="form-group-grid">
                                    <div className="input-group">
                                        <label>Nombre</label>
                                        <input 
                                            type="text" 
                                            value={formData.name}
                                            onChange={handleNameChange}
                                            placeholder="Ej: Anime, T-Shirts..."
                                            required
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label>Slug (URL)</label>
                                        <input 
                                            type="text" 
                                            value={formData.slug}
                                            onChange={(e) => setFormData({...formData, slug: e.target.value})}
                                            placeholder="ej-url-amigable"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="input-group">
                                    <label>Icono (Emoji)</label>
                                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                                        <input 
                                            type="text" 
                                            value={formData.icon}
                                            onChange={(e) => setFormData({...formData, icon: e.target.value})}
                                            style={{ fontSize: '2rem', textAlign: 'center', width: '80px', height: '80px' }}
                                        />
                                        <div style={{ 
                                            display: 'flex', flexWrap: 'wrap', gap: '0.5rem', 
                                            background: 'rgba(255,255,255,0.03)', padding: '0.8rem', 
                                            borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)',
                                            maxHeight: '120px', overflowY: 'auto', flex: 1
                                        }}>
                                            {AVAILABLE_ICONS.map(icon => (
                                                <button 
                                                    key={icon} 
                                                    type="button"
                                                    onClick={() => setFormData({...formData, icon})}
                                                    style={{
                                                        background: formData.icon === icon ? 'var(--primary)' : 'transparent',
                                                        border: 'none',
                                                        fontSize: '1.5rem', cursor: 'pointer', padding: '0.3rem', borderRadius: '8px',
                                                        transition: 'all 0.2s', filter: formData.icon === icon ? 'none' : 'grayscale(0.5)'
                                                    }}
                                                    onMouseEnter={e => e.currentTarget.style.filter = 'none'}
                                                    onMouseLeave={e => e.currentTarget.style.filter = formData.icon === icon ? 'none' : 'grayscale(0.5)'}
                                                >
                                                    {icon}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="input-group">
                                    <label>Descripción</label>
                                    <textarea 
                                        value={formData.description}
                                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                                        placeholder="Breve descripción de la categoría..."
                                        rows="3"
                                    />
                                </div>

                                <div className="modal-footer">
                                    <button type="button" onClick={closeModal} className="cancel-btn">Cancelar</button>
                                    <button type="submit" disabled={saving} className="save-btn-premium">
                                        {saving ? <Loader className="spin" size={18} /> : <Save size={18} />}
                                        {editingCategory ? 'Guardar Cambios' : 'Crear Categoría'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

        </motion.div>
    );
}
