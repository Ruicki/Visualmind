import React, { useState, useEffect } from 'react';
import api from '../../api/axiosConfig';
import { downloadFromApi } from '../../api/download';
import { useAuth } from '../../context/AuthContext';
import { Shield, Check, Loader, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

/**
 * @component AdminSettings
 * @description Panel de configuración global de la plataforma.
 * Permite ajustar parámetros del sistema, claves de API, 
 * preferencias de notificación y datos de la tienda.
 */
export default function AdminSettings() {
    const { user } = useAuth();
    const { t } = useLanguage();
    
    // Configuración global del sitio (expandible)
    const [_settings, _setSettings] = useState({
        storeName: '',
        contactEmail: '',
        currency: 'USD'
    });
    
    // Gestión de promoción de administradores
    const [emailToPromote, setEmailToPromote] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [subscribers, setSubscribers] = useState(null);
    const [exportError, setExportError] = useState(null);
    const [resetEmail, setResetEmail] = useState('');
    const [resetLink, setResetLink] = useState(null);
    const [resetError, setResetError] = useState(null);
    const [copied, setCopied] = useState(false);

    const createResetLink = async (e) => {
        e.preventDefault();
        setResetError(null);
        setResetLink(null);
        setCopied(false);
        try {
            const { data } = await api.post('/auth/reset-link', { email: resetEmail });
            setResetLink(data);
        } catch (err) {
            setResetError(err.response?.data?.message || 'No se pudo generar el enlace.');
        }
    };

    const copyResetLink = async () => {
        try {
            await navigator.clipboard.writeText(resetLink.url);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    };

    useEffect(() => {
        api.get('/admin/stats')
            .then(({ data }) => setSubscribers(data?.stats?.newsletterSubscribers ?? 0))
            .catch(() => setSubscribers(null));
    }, []);

    const exportSubscribers = async () => {
        setExportError(null);
        try {
            await downloadFromApi('/admin/reports/newsletter.csv', 'suscriptores.csv');
        } catch {
            setExportError('No se pudo descargar la lista. Inténtalo de nuevo.');
        }
    };

    /**
     * Promueve un usuario existente al rol de administrador mediante su email.
     */
    const handlePromote = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            const response = await api.post('/auth/promote', { email: emailToPromote });
            setMessage({ type: 'success', text: response.data.message || t('admin.success_promote') || 'Usuario promovido con éxito.' });
            setEmailToPromote('');
        } catch (error) {
            setMessage({ type: 'error', text: error.response?.data?.message || error.message });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '800px' }}>
            <h2 className="admin-page-title" style={{ marginBottom: '2rem' }}>{t('admin.settings_title', 'Ajustes')}</h2>

            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border-light)', marginBottom: '3rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div style={{ width: '50px', height: '50px', background: 'rgba(var(--primary-rgb), 0.12)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Shield size={24} color="var(--primary)" />
                    </div>
                    <div>
                        <h3 style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>{t('admin.admin_mgmt') || 'Gestión de Administradores'}</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{t('admin.admin_desc') || 'Promueve usuarios normales a administradores.'}</p>
                    </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-light)' }}>
                    <h4 style={{ fontSize: '1rem', marginBottom: '1rem' }}>{t('admin.promote_title') || 'Promover Usuario'}</h4>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                        {t('admin.promote_desc') || 'Ingresa el correo del usuario que deseas convertir en administrador.'}
                        <strong> {t('admin.promote_warn') || 'Esta acción no se puede deshacer fácilmente.'}</strong>
                    </p>

                    <form onSubmit={handlePromote} style={{ display: 'flex', gap: '1rem' }}>
                        <input
                            type="email"
                            placeholder="user@example.com"
                            value={emailToPromote}
                            onChange={e => setEmailToPromote(e.target.value)}
                            style={{
                                flex: 1, padding: '0.8rem 1rem', borderRadius: '12px',
                                background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                                color: 'white', outline: 'none'
                            }}
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary"
                            style={{ padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderRadius: '12px' }}
                        >
                            {loading ? <Loader className="spin" size={18} /> : <Check size={18} />}
                            {t('admin.promote_btn') || 'Promover'}
                        </button>
                    </form>

                    {message && (
                        <div style={{
                            marginTop: '1.5rem', padding: '1rem', borderRadius: '12px',
                            background: message.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                            color: message.type === 'success' ? '#10b981' : '#ef4444',
                            border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
                            display: 'flex', alignItems: 'center', gap: '0.5rem'
                        }}>
                            {message.type === 'success' ? <Check size={18} /> : <AlertTriangle size={18} />}
                            {message.text}
                        </div>
                    )}
                </div>
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border-light)', marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.4rem' }}>Restablecer contraseña de un cliente</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                    Cuando un cliente te escriba porque olvidó su contraseña, genera un enlace y envíaselo por WhatsApp.
                    Sirve una sola vez y vence en 24 horas.
                </p>
                <form onSubmit={createResetLink} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <input type="email" required value={resetEmail} onChange={e => setResetEmail(e.target.value)} placeholder="email@cliente.com" aria-label="Email del cliente"
                        style={{ flex: '1 1 240px', padding: '0.8rem 1rem', borderRadius: '12px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', color: 'var(--text-primary)' }} />
                    <button type="submit" className="btn-primary" style={{ padding: '0.8rem 1.4rem', borderRadius: '12px' }}>Generar enlace</button>
                </form>
                {resetError && <p role="alert" style={{ color: '#ef4444', marginTop: '0.75rem', fontSize: '0.85rem' }}>{resetError}</p>}
                {resetLink && (
                    <div style={{ marginTop: '1rem', padding: '1rem', borderRadius: '12px', background: 'var(--bg-primary)', border: '1px solid var(--border-light)', display: 'grid', gap: '0.75rem' }}>
                        <code style={{ fontSize: '0.8rem', overflowWrap: 'anywhere' }}>{resetLink.url}</code>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <button type="button" onClick={copyResetLink} style={{ padding: '0.5rem 1rem', borderRadius: '10px', border: '1px solid var(--border-light)', background: 'transparent', color: 'var(--text-primary)', cursor: 'pointer' }}>
                                {copied ? 'Copiado' : 'Copiar enlace'}
                            </button>
                            <a href={`https://wa.me/?text=${encodeURIComponent(`Hola, este es tu enlace para crear una nueva contraseña en Visualmind (vence en 24 horas): ${resetLink.url}`)}`}
                                target="_blank" rel="noopener noreferrer"
                                style={{ padding: '0.5rem 1rem', borderRadius: '10px', background: '#25d366', color: '#04230f', fontWeight: 700, textDecoration: 'none' }}>
                                Enviar por WhatsApp
                            </a>
                        </div>
                        <small style={{ color: 'var(--text-secondary)' }}>Vence: {new Date(resetLink.expires_at).toLocaleString()}</small>
                    </div>
                )}
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border-light)', marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.4rem' }}>Newsletter</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                    {subscribers === null ? 'Personas suscritas desde la página de inicio.' : `${subscribers} persona(s) suscrita(s) desde la página de inicio.`}
                    {' '}Descarga la lista para importarla en tu herramienta de correo o en Meta Ads.
                </p>
                <button onClick={exportSubscribers} className="btn-primary" style={{ padding: '0.7rem 1.4rem', borderRadius: '12px', fontSize: '0.9rem' }}>
                    Descargar suscriptores (CSV)
                </button>
                {exportError && <p role="alert" style={{ color: '#ef4444', marginTop: '0.75rem', fontSize: '0.85rem' }}>{exportError}</p>}
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border-light)' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>{t('admin.your_profile') || 'Tu Perfil'}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '16px' }}>
                    <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 'bold' }}>
                        {user?.email?.[0].toUpperCase()}
                    </div>
                    <div>
                        <div style={{ fontWeight: 'bold' }}>{user?.email}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {t('admin.role_label') || 'Rol'}: <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{user?.role === 'admin' ? t('admin.role_admin', 'Administrador') : user?.role}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
