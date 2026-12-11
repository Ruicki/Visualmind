import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { Mail, Lock, User, ArrowRight, Loader } from 'lucide-react';
import { whatsappLink } from '../config/storeConfig';
import { useCatalogStatus } from '../utils/catalogMode';

/**
 * @component Login
 * @description Componente de autenticación unificado (Login / Registro).
 * Gestiona la entrada de usuarios, validaciones de backend y redireccionamiento
 * contextual (ej: volver al checkout tras loguearse).
 */
export default function Login() {
    const { signIn, signUp } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();
    const catalogStatus = useCatalogStatus();

    // Lógica de redirección: si el usuario venía de una ruta protegida, vuelve ahí post-login.
    const redirectTo = location.state?.from || '/';
    const contextMsg = location.state?.message;

    // Estados Locales
    const [isLogin, setIsLogin] = useState(true); // Toggle entre modo Login y Registro
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });

    /**
     * Maneja el envío del formulario de autenticación.
     * Soporta dinámicamente tanto 'signIn' como 'signUp' según el estado 'isLogin'.
     * @param {Event} e - Evento de submit.
     */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isLogin) {
                // Proceso de Inicio de Sesión
                const { error } = await signIn(formData.email, formData.password);
                if (error) throw error;
                navigate(redirectTo, { replace: true });
            } else {
                // Proceso de Registro de nuevo usuario
                const { error } = await signUp(formData.email, formData.password);
                if (error) throw error;
                navigate(redirectTo, { replace: true });
            }
        } catch (err) {
            /**
             * Normalización de errores:
             * Extrae el mensaje de error de la respuesta del servidor o usa uno genérico.
             */
            const errorMessage = typeof err === 'string' ? err : (err?.message || 'Error desconocido al iniciar sesión');
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: 'var(--bg-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem'
        }}>
            <div className="reveal" style={{
                width: '100%',
                maxWidth: '450px',
                background: 'var(--bg-secondary)',
                borderRadius: '32px',
                padding: '3rem',
                border: '1px solid var(--border-light)',
                position: 'relative',
                overflow: 'hidden'
            }}>
                {/* Background Decor */}
                <div style={{
                    position: 'absolute', top: '-50%', left: '-50%', width: '200%', height: '200%',
                    background: 'radial-gradient(circle, rgba(var(--primary-rgb), 0.05) 0%, transparent 50%)',
                    pointerEvents: 'none'
                }} />

                <div style={{ textAlign: 'center', marginBottom: '2.5rem', position: 'relative' }}>
                    <h1 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '1rem' }}>
                        {isLogin ? t('auth.welcome') : t('auth.join')}
                    </h1>
                    <p style={{ color: 'var(--text-secondary)' }}>
                        {isLogin ? t('auth.login_subtitle') : t('auth.signup_subtitle')}
                    </p>
                </div>

                {/* Mensaje de contexto (ej: "Inicia sesión para completar tu compra") */}
                {contextMsg && (
                    <div style={{
                        background: 'rgba(var(--primary-rgb), 0.1)',
                        color: 'var(--primary-text)',
                        padding: '1rem',
                        borderRadius: '12px',
                        marginBottom: '1rem',
                        fontSize: '0.9rem',
                        textAlign: 'center',
                        border: '1px solid rgba(var(--primary-rgb), 0.2)'
                    }}>
                        {contextMsg}
                    </div>
                )}

                {/* Sin backend (modo catálogo) las cuentas no funcionan: se explica en vez de fallar */}
                {catalogStatus !== 'off' && (
                    <div className="notice-box" role="status" style={{ marginBottom: '1.5rem', position: 'relative' }}>
                        <span>
                            {catalogStatus === 'online'
                                ? t('auth.catalog_online', 'El servidor ya respondió. Actualiza la página para iniciar sesión.')
                                : t('auth.catalog_unavailable', 'Las cuentas no están disponibles ahora mismo.')}
                        </span>
                        {catalogStatus === 'online' && (
                            <button type="button" className="notice-box-action" onClick={() => window.location.reload()}>
                                {t('catalog_mode.reload', 'Actualizar')}
                            </button>
                        )}
                    </div>
                )}

                {error && (
                    <div style={{
                        background: 'rgba(255, 77, 77, 0.1)',
                        color: '#ff4d4d',
                        padding: '1rem',
                        borderRadius: '12px',
                        marginBottom: '1.5rem',
                        fontSize: '0.9rem',
                        textAlign: 'center',
                        border: '1px solid rgba(255, 77, 77, 0.2)'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'relative' }}>
                    <div className="form-group">
                        <div style={{ position: 'relative' }}>
                            <Mail size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                            <input
                                type="email"
                                placeholder={t('auth.email')}
                                required
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                style={{
                                    width: '100%',
                                    padding: '1rem 1rem 1rem 3rem',
                                    borderRadius: '16px',
                                    background: 'var(--bg-primary)',
                                    border: '1px solid var(--border-light)',
                                    color: 'var(--text-primary)',
                                    fontSize: '1rem',
                                    outline: 'none'
                                }}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <div style={{ position: 'relative' }}>
                            <Lock size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                            <input
                                type="password"
                                placeholder={t('auth.password')}
                                required
                                minLength={isLogin ? undefined : 8}
                                pattern={isLogin ? undefined : '(?=.*[A-Za-z])(?=.*\\d).{8,}'}
                                title={isLogin ? undefined : t('auth.password_rules', 'Mínimo 8 caracteres, con letras y números')}
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                style={{
                                    width: '100%',
                                    padding: '1rem 1rem 1rem 3rem',
                                    borderRadius: '16px',
                                    background: 'var(--bg-primary)',
                                    border: '1px solid var(--border-light)',
                                    color: 'var(--text-primary)',
                                    fontSize: '1rem',
                                    outline: 'none'
                                }}
                            />
                        </div>
                        {isLogin && (
                            <a
                                href={whatsappLink(`Hola, olvidé la contraseña de mi cuenta en Visualmind${formData.email ? ` (${formData.email})` : ''}. ¿Me ayudan a cambiarla?`)}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ display: 'block', textAlign: 'right', marginTop: '0.6rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}
                            >
                                {t('auth.forgot', '¿Olvidaste tu contraseña?')}
                            </a>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary"
                        style={{
                            height: '55px',
                            borderRadius: '16px',
                            fontSize: '1.1rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.8rem',
                            marginTop: '1rem',
                            opacity: loading ? 0.7 : 1,
                            cursor: loading ? 'not-allowed' : 'pointer'
                        }}
                    >
                        {loading ? <Loader className="spin" size={24} /> : (
                            <>
                                {isLogin ? t('auth.sign_in') : t('auth.create_account')}
                                <ArrowRight size={20} />
                            </>
                        )}
                    </button>
                </form>

                <div style={{ textAlign: 'center', marginTop: '2rem', color: 'var(--text-secondary)', position: 'relative' }}>
                    {isLogin ? t('auth.no_account') + " " : t('auth.has_account') + " "}
                    <button
                        onClick={() => setIsLogin(!isLogin)}
                        style={{ color: 'var(--primary-text)', background: 'none', border: 'none', fontWeight: '700', cursor: 'pointer' }}
                    >
                        {isLogin ? t('auth.sign_up') : t('auth.sign_in')}
                    </button>
                </div>
            </div>
        </div>
    );
}
