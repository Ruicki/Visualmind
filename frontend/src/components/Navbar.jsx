/**
 * @file Navbar.jsx
 * @description Componente de navegación principal.
 * Gestiona la visibilidad del menú mobile, el estado del scroll para efectos visuales,
 * y centraliza el acceso a funcionalidades clave (Carrito, Deseos, Perfil, Idioma).
 */

import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Search, User, Globe, Menu, X, Heart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import SearchModal from './SearchModal';
import ThemeToggle from './ThemeToggle';
import { assetUrl } from '../utils/imageUtils';

/**
 * Navbar
 * @component
 * @description Navbar adaptativo con 3 estados visuales:
 * 1. Transparente (al inicio de la página).
 * 2. Con fondo/blur (al hacer scroll > 50px).
 * 3. Mobile (menú hamburguesa y overlay lateral).
 */
export default function Navbar() {
  // Integración con Contextos de Estado
  const { setIsCartOpen, getCartCount } = useCart();
  const { wishlistItems } = useWishlist();
  const { language, toggleLanguage, t } = useLanguage();
  const { user } = useAuth();

  // Estados Locales de UI
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  
  /** Refs del nav y del menú móvil (el menú se renderiza fuera del nav) para detectar clics fuera */
  const navRef = useRef(null);
  const menuRef = useRef(null);

  /**
   * Efecto: Monitoreo del scroll para cambiar el estilo del navbar (glassmorphism).
   */
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  /**
   * Efecto: Cierra el menú mobile si se hace clic fuera del área del navbar.
   */
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleClickOutside = (e) => {
      const inside = navRef.current?.contains(e.target) || menuRef.current?.contains(e.target);
      if (!inside) setMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [mobileMenuOpen]);

  /**
   * Configuración de enlaces principales traducidos.
   */
  const navLinks = [
    { path: '/', label: t('nav.home') },
    { path: '/shop', label: t('nav.shop') },
    { path: '/collections', label: t('nav.collections') },
    { path: '/new-arrivals', label: t('nav.new_arrivals') },
    { path: '/about', label: t('nav.about') },
  ];

  return (
    <>  
      <nav
        ref={navRef}
        className="navbar"
        style={{
          background: scrolled
            ? 'color-mix(in srgb, var(--bg-primary) 90%, transparent)'
            : 'transparent',
          backdropFilter: scrolled ? 'blur(20px)' : 'none',
          borderBottom: scrolled ? '1px solid var(--border-light)' : 'none',
          transition: 'all 0.4s ease',
        }}
      >
        <div className="container navbar-inner">
          {/* Sección Logo: Incluye fallback para nombres de archivo con/sin mayúsculas */}
          <div className="navbar-logo">
            <Link to="/">
              <img 
                src={assetUrl('Logo.png')} 
                alt="Visualmind" 
                className="navbar-logo-img"
                onError={(e) => {
                  if (e.target.src.includes('/Logo.png')) {
                    e.target.src = '/logo.png';
                  }
                }}
              />
              <span className="navbar-logo-text">
                Visualmind</span>
              </Link>
          </div>

          {/* Enlaces de Navegación (Desktop) */}
          <div className="navbar-links">
            {navLinks.map(link => (
              <Link
                key={link.path}
                to={link.path}
                className="navbar-link"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Barra de Acciones (Iconos y Toggles) */}
          <div className="navbar-actions">
            {/* Buscador */}
            <button
              className="navbar-icon-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="Buscar"
            >
              <Search size={20} />
            </button>

            {/* Tema (claro/oscuro) e idioma (ES/EN); en el celular están en el menú ☰ */}
            <div className="navbar-prefs">
              <ThemeToggle />
              <button
                className="navbar-lang-btn"
                onClick={toggleLanguage}
                aria-label="Cambiar idioma"
              >
                <Globe size={14} />
                <span className="lang-label">{language.toUpperCase()}</span>
              </button>
            </div>

            {/* Usuario / Autenticación / Admin */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {user && user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="navbar-icon-btn"
                  title="Panel Admin"
                  style={{ 
                    // Fondo de marca sólido: el amarillo translúcido no daba contraste
                    background: 'var(--primary)', 
                    color: 'var(--on-primary)',
                    padding: '0.4rem 0.8rem',
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    fontWeight: '800',
                    textTransform: 'uppercase',
                    marginRight: '0.5rem'
                  }}
                >
                  Admin
                </Link>
              )}
              <Link
                to={user ? '/profile' : '/login'}
                className="navbar-icon-btn"
                aria-label={user ? 'Perfil' : 'Iniciar sesión'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <User size={20} />
              </Link>
            </div>

            {/* Favoritos con indicador numérico */}
            <Link
              to="/wishlist"
              className="navbar-icon-btn"
              aria-label={t('nav.wishlist') || 'Lista de deseos'}
              style={{ position: 'relative' }}
            >
              <Heart size={20} />
              {wishlistItems.length > 0 && (
                <span className="cart-badge">{wishlistItems.length}</span>
              )}
            </Link>

            {/* Carrito con indicador dinámico (Badge) */}
            <button
              className="navbar-icon-btn"
              onClick={() => setIsCartOpen(true)}
              aria-label="Abrir carrito"
              style={{ position: 'relative' }}
            >
              <ShoppingBag size={20} />
              {getCartCount() > 0 && (
                <span
                  className="navbar-badge"
                  style={{ background: 'var(--primary)', color: 'var(--on-primary)' }}
                >
                  {getCartCount()}
                </span>
              )}
            </button>

            {/* Trigger de Menú Hamburguesa (Solo Mobile/Tablet) */}
            <button
              className="navbar-hamburger"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menú de navegación"
            >
              {mobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Menú Mobile Desplegable */}
      <div ref={menuRef} className={`navbar-mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
        {navLinks.map(link => (
          <Link
            key={link.path}
            to={link.path}
            className="navbar-mobile-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            {link.label}
          </Link>
        ))}
        <div className="navbar-mobile-prefs">
          <ThemeToggle />
          <button className="navbar-lang-btn" onClick={toggleLanguage} aria-label="Cambiar idioma">
            <Globe size={14} />
            <span>{language === 'es' ? 'English' : 'Español'}</span>
          </button>
        </div>
      </div>

      {/* Modal de Búsqueda Global */}
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

