import React, { useEffect, useState } from 'react';
import api from '../../api/axiosConfig';
import { Outlet, Link, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LayoutDashboard, Package, ShoppingCart, LogOut, Settings, Sparkles, Store, Menu, X } from 'lucide-react';
import './admin.css';

/**
 * Secciones del panel. El título de la cabecera sale de aquí; las rutas antiguas
 * (/admin/campaigns, /admin/categories…) redirigen a la sección que las contiene (App.jsx).
 */
const NAV_ITEMS = [
    { path: '/admin', icon: LayoutDashboard, key: 'admin.dashboard', fallback: 'Dashboard' },
    { path: '/admin/products', icon: Package, key: 'admin.catalog', fallback: 'Catálogo' },
    { path: '/admin/events', icon: Sparkles, key: 'admin.events', fallback: 'Eventos' },
    { path: '/admin/orders', icon: ShoppingCart, key: 'admin.orders', fallback: 'Pedidos' },
    { path: '/admin/settings', icon: Settings, key: 'admin.settings', fallback: 'Ajustes' },
];

/** Una sección está activa si la ruta coincide; el Dashboard solo con /admin exacto. */
const isNavActive = (itemPath, pathname) => itemPath === '/admin'
    ? pathname === '/admin' || pathname === '/admin/'
    : pathname === itemPath || pathname.startsWith(itemPath + '/');

/**
 * @component AdminLayout
 * @description Marco del panel: barra lateral (cajón en móvil), cabecera con el título de la
 * sección y el usuario, y el contenido de cada vista. Solo entra un usuario con rol admin.
 */
export default function AdminLayout() {
    const { user, loading, signOut } = useAuth();
    const { t } = useLanguage();
    const location = useLocation();
    const [pendingCount, setPendingCount] = useState(0);
    const [menuOpen, setMenuOpen] = useState(false);
    const isAdmin = user?.role === 'admin';

    // Pedidos esperando pago: se consulta cada minuto para ver los nuevos sin recargar
    useEffect(() => {
        if (!isAdmin) return;
        let active = true;
        const load = () => api.get('/admin/stats')
            .then(({ data }) => { if (active) setPendingCount(data?.stats?.pendingPayment?.count || 0); })
            .catch(() => {});
        load();
        const timer = setInterval(load, 60 * 1000);
        return () => { active = false; clearInterval(timer); };
    }, [isAdmin, location.pathname]);

    useEffect(() => {
        const base = 'Admin · Visualmind';
        document.title = pendingCount > 0 ? `(${pendingCount}) ${base}` : base;
    }, [pendingCount]);

    // En móvil el menú se cierra al cambiar de sección
    useEffect(() => { setMenuOpen(false); }, [location.pathname]);

    if (!loading && (!user || user.role !== 'admin')) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (!user) return (
        <div data-theme="dark" className="admin-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <div className="flex-center" style={{ flexDirection: 'column', gap: '1rem' }}>
                <div className="loader spin"></div>
                <div>{t('admin.starting', 'Cargando panel...')}</div>
            </div>
        </div>
    );

    const navItems = NAV_ITEMS.map(item => ({ ...item, label: t(item.key, item.fallback) }));
    const currentSection = navItems.find(item => isNavActive(item.path, location.pathname));
    const displayName = user.full_name || t('admin.user_label', 'Administrador');
    const initial = (user.full_name || user.email || 'A').trim().charAt(0).toUpperCase();

    return (
        // El panel de admin usa siempre el tema oscuro, sin importar el de la tienda
        <div data-theme="dark" className={`admin-shell${menuOpen ? ' menu-open' : ''}`}>
            <div className="admin-backdrop" onClick={() => setMenuOpen(false)} aria-hidden="true" />

            <aside className="admin-sidebar" aria-label={t('admin.menu', 'Menú del panel')}>
                <div className="admin-brand">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                        <span className="admin-brand-mark" />
                        {t('admin.title', 'Visualmind Admin')}
                    </span>
                    <button type="button" className="admin-sidebar-close" onClick={() => setMenuOpen(false)} aria-label={t('admin.close_menu', 'Cerrar menú')}>
                        <X size={18} />
                    </button>
                </div>

                <nav className="admin-nav">
                    {navItems.map(item => {
                        const Icon = item.icon;
                        const active = isNavActive(item.path, location.pathname);
                        return (
                            <Link key={item.path} to={item.path} className={`admin-nav-link${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
                                <Icon size={20} />
                                {item.label}
                                {item.path === '/admin/orders' && pendingCount > 0 && (
                                    <span className="admin-nav-badge" title={t('admin.orders_awaiting_payment', 'pedidos esperando pago')}>{pendingCount}</span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div className="admin-sidebar-footer">
                    <Link to="/" className="admin-nav-link">
                        <Store size={20} />
                        {t('admin.go_home', 'Ir a la tienda')}
                    </Link>
                    <button type="button" onClick={signOut} className="admin-nav-link admin-logout">
                        <LogOut size={20} />
                        {t('admin.log_out', 'Cerrar sesión')}
                    </button>
                </div>
            </aside>

            <div className="admin-main">
                <header className="admin-header">
                    <button type="button" className="admin-menu-btn" onClick={() => setMenuOpen(true)} aria-label={t('admin.open_menu', 'Abrir menú')} aria-expanded={menuOpen}>
                        <Menu size={20} />
                    </button>
                    <h2 className="admin-header-title">{currentSection?.label || t('admin.overview', 'Resumen')}</h2>
                    <div className="admin-user">
                        <div className="admin-user-text">
                            <div className="admin-user-name">{displayName}</div>
                            <div className="admin-user-email">{user.email}</div>
                        </div>
                        <div className="admin-avatar" title={user.email} aria-hidden="true">{initial}</div>
                    </div>
                </header>

                <main className="admin-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
