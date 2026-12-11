/**
 * @file Home.jsx
 * @description Página de inicio de la aplicación.
 * Orquesta la visualización de campañas activas, productos destacados, colecciones estacionales
 * y secciones editoriales mediante la integración de múltiples endpoints.
 */

import React, { useState, useEffect } from 'react';
import Hero from '../components/Hero';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import SEO from '../components/SEO';
import axiosInstance from '../api/axiosConfig';
import { ChevronRight, ChevronLeft, ArrowRight, Clock, Zap } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { isProductVisible, pickHomeCatalog } from '../utils/productUtils';
import { getProductImage, assetUrl } from '../utils/imageUtils';
import './Home.css';

/**
 * Componente Home
 * @component
 * @description Punto de entrada visual principal. Maneja la lógica de:
 * 1. Banners dinámicos (Campañas vs Temporadas).
 * 2. Carousel de productos destacados (Priority > 5).
 * 3. Countdown timer para ofertas limitadas.
 * 4. Integración de SEO dinámico.
 */
/**
 * @component Home
 * @description Página de inicio de Visualmind.
 * Orquestador principal que renderiza el Hero estacional, secciones de 
 * productos destacados, categorías principales y contenido de campaña.
 */
const FALLBACK_IMG = assetUrl('og-image.jpg');

export default function Home() {
  const { t } = useLanguage();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeEvents, setActiveEvents] = useState([]);
  const [featuredCollection, setFeaturedCollection] = useState(null);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('idle');

  /**
   * Efecto de Carga de Datos Inicial
   * @description Realiza peticiones concurrentes para minimizar el tiempo de carga.
   * Prioriza temporadas sobre campañas para el banner dinámico.
   */
  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        setLoading(true);
        const [productsRes, campaignRes, collectionsRes, featuredRes] = await Promise.all([
          axiosInstance.get('/products'),
          axiosInstance.get('/campaigns/active-all').catch(() => ({ data: [] })),
          axiosInstance.get('/collections').catch(() => ({ data: [] })),
          axiosInstance.get('/featured-products').catch(() => ({ data: [] }))
        ]);
        
        if (productsRes.data && productsRes.data.length > 0) {
          setProducts(productsRes.data);
        }

        if (collectionsRes.data && collectionsRes.data.length > 0) {
          const activeCollections = collectionsRes.data.filter(c => c.is_active);
          if (activeCollections.length > 0) {
            setFeaturedCollection(activeCollections[0]);
          }
        }

        if (campaignRes.data && Array.isArray(campaignRes.data) && campaignRes.data.length > 0) {
          setActiveEvents(campaignRes.data);
          // Si hay campañas activas, intentar obtener sus slots destacados
          const campaignEvent = campaignRes.data.find(e => e.type === 'campaign');
          if (campaignEvent) {
            try {
              const campaignSlots = await axiosInstance.get(`/featured-products?campaign_id=${campaignEvent.id}`);
              if (campaignSlots.data && campaignSlots.data.length > 0) {
                setFeaturedProducts(campaignSlots.data);
              } else {
                setFeaturedProducts(featuredRes.data || []);
              }
            } catch {
              setFeaturedProducts(featuredRes.data || []);
            }
          } else {
            setFeaturedProducts(featuredRes.data || []);
          }
        } else if (campaignRes.data && !Array.isArray(campaignRes.data)) {
          setActiveEvents([campaignRes.data]);
          setFeaturedProducts(featuredRes.data || []);
        } else {
          setFeaturedProducts(featuredRes.data || []);
        }
      } catch (err) {
        console.warn("Error fetching home data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeData();
  }, []);

  // Segmentación de productos para las distintas secciones de la home
  const availableProducts = React.useMemo(() => products.filter(isProductVisible), [products]);

  // "Explora el Catálogo": primero los marcados para la home (show_on_home) y, si
  // son menos de 8, se completa con el resto (antes, con 1 marcado se veía 1 solo).
  const homeCatalogProducts = React.useMemo(
    () => pickHomeCatalog(availableProducts, 8),
    [availableProducts]
  );

  // Carousel: Productos destacados desde el endpoint, con fallback a priority > 5
  const carouselProducts = featuredProducts.length > 0
    ? featuredProducts
    : (availableProducts.filter(p => p.priority > 5).slice(0, 5).length > 0
        ? availableProducts.filter(p => p.priority > 5).slice(0, 5)
        : availableProducts.slice(0, 5));

  // IDs de todas las campañas activas para Drops Estacionales
  const activeCampaignIds = React.useMemo(() => {
    return activeEvents.filter(e => e.phase === 'active').map(e => e.id);
  }, [activeEvents]);

  const seasonalProducts = React.useMemo(() => {
    if (activeCampaignIds.length === 0) return [];
    return availableProducts
      .filter(p => activeCampaignIds.includes(p.campaign_id))
      .slice(0, 4);
  }, [availableProducts, activeCampaignIds]);

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setNewsletterStatus('sending');
    try {
      const website = e.target.elements?.website?.value || '';
      const res = await axiosInstance.post('/newsletter/subscribe', { email: newsletterEmail, website });
      setNewsletterStatus(res.data.alreadySubscribed ? 'already' : 'success');
      setNewsletterEmail('');
    } catch {
      setNewsletterStatus('error');
    }
  };

  /**
   * Auto-slide del carousel de destacados
   */
  useEffect(() => {
    if (carouselProducts.length === 0) return;
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % carouselProducts.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [carouselProducts.length]);

  const nextSlide = () => {
    if (carouselProducts.length === 0) return;
    setCurrentSlide(prev => (prev + 1) % carouselProducts.length);
  };
  const prevSlide = () => {
    if (carouselProducts.length === 0) return;
    setCurrentSlide(prev => (prev - 1 + carouselProducts.length) % carouselProducts.length);
  };

  const hasSlides = carouselProducts.length > 0;
  const seasonTitle = activeCampaignIds.length > 0
    ? activeEvents.find(e => e.id === activeCampaignIds[0])?.name || t('home_extended.seasonal_specials')
    : (t('home_extended.seasonal_specials') || 'Colecciones Especiales');

  return (
    <div className="home">
      <SEO
        title={t('nav.home') || "Inicio"}
        description="Visualmind - Tu tienda de moda premium con las últimas tendencias y colecciones exclusivas."
      />

      <Hero events={activeEvents} />

      {/* Sección: Carrusel de productos destacados */}
      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">{t('home_extended.featured_drops')}</span>
            <h2 className="section-title" style={{ marginTop: 'var(--space-3)' }}>
              {t('home_extended.signature_pieces')}
            </h2>
          </div>
          <div className="home-carousel__controls">
            <button type="button" className="icon-btn-round" onClick={prevSlide} aria-label="Slide anterior" disabled={!hasSlides}>
              <ChevronLeft size={22} />
            </button>
            <button type="button" className="icon-btn-round" onClick={nextSlide} aria-label="Siguiente slide" disabled={!hasSlides}>
              <ChevronRight size={22} />
            </button>
          </div>
        </div>

        <div className="home-carousel">
          {!hasSlides && !loading ? (
            <div className="home-carousel__empty">{t('home_extended.catalog_empty')}</div>
          ) : loading ? (
            <div className="skeleton home-carousel__skeleton" />
          ) : carouselProducts.map((product, index) => (
            <div
              key={product.id}
              className={`home-slide${index === currentSlide ? ' is-active' : ''}`}
              aria-hidden={index !== currentSlide}
            >
              <img
                className="home-slide__img"
                src={product.image || product.image_url}
                alt={product.title}
                loading="lazy"
                onError={(e) => { e.target.src = FALLBACK_IMG; }}
              />
              <div className="home-slide__shade" aria-hidden="true" />
              <div className="home-slide__body">
                <div className="home-slide__tag">
                  <Zap size={18} fill="var(--primary)" /> {t('home_extended.exclusive_release')}
                </div>
                <h3 className="home-slide__title">{product.title}</h3>
                <div className="home-slide__actions">
                  <Link
                    to={`/product/${product.id}`}
                    className="btn-primary home-slide__cta"
                    tabIndex={index === currentSlide ? 0 : -1}
                  >
                    {t('home_extended.btn_explore')}
                  </Link>
                  <div>
                    <span className="home-slide__price">${product.price}</span>
                    <span className="home-slide__stock">{t('home_extended.limited_stock')}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {hasSlides && !loading && (
            <div className="home-carousel__dots">
              {carouselProducts.map((product, i) => (
                <button
                  key={product.id}
                  type="button"
                  className={`home-carousel__dot${i === currentSlide ? ' is-active' : ''}`}
                  onClick={() => setCurrentSlide(i)}
                  aria-label={`Ir al slide ${i + 1}`}
                  aria-current={i === currentSlide}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Sección: Temporada / campaña activa */}
      <section className="section section--alt">
        <div className="container">
          <div className="section-head section-head--center home-season__head">
            <span className="pill">
              <Clock size={16} /> {t('home_extended.limited_time_drop')}
            </span>
            <h2 className="section-title">{seasonTitle}</h2>
            <p className="section-lead">{t('home_extended.seasonal_desc')}</p>
          </div>
          <div className="products-grid products-grid--centered">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton" style={{ height: '340px', borderRadius: 'var(--radius-lg)' }} />
              ))
            ) : seasonalProducts.length > 0 ? (
              seasonalProducts.map(product => (
                <ProductCard key={product.id} {...product} />
              ))
            ) : (
              <div className="empty-state">{t('home_extended.no_seasonal_drops')}</div>
            )}
          </div>
        </div>
      </section>

      {/* Sección: Colección destacada (editorial) */}
      {featuredCollection && (
        <section className="section">
          <div className="container home-editorial">
            <div className="home-editorial__media">
              <img
                className="home-editorial__img"
                src={featuredCollection.image_url ? getProductImage(null, featuredCollection.image_url) : FALLBACK_IMG}
                alt={featuredCollection.name}
                loading="lazy"
              />
              <div className="home-editorial__overlay">
                <span className="home-editorial__tag">
                  {t('home_extended.exclusive_collection', 'Colección Exclusiva')}
                </span>
                <h3 className="home-editorial__name">{featuredCollection.name}</h3>
                <Link to={`/shop?collection=${featuredCollection.slug}`} className="btn-primary home-editorial__cta">
                  {t('home_extended.view_collection')}
                </Link>
              </div>
            </div>
            <div className="home-editorial__text">
              <h2 className="home-editorial__title">
                {featuredCollection.description_long || t('home_extended.editorial_title')}
              </h2>
              <p className="home-editorial__desc">
                {featuredCollection.description || 'Colección destacada del momento.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Sección: Vista previa del catálogo */}
      <section className="container section">
        <div className="section-head section-head--row">
          <h2 className="section-title section-title--md">{t('home_extended.catalog_title')}</h2>
          <Link to="/shop" className="link-arrow">
            {t('home_extended.view_all')} <ArrowRight size={20} />
          </Link>
        </div>

        {loading ? (
          <div className="products-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: '340px', borderRadius: 'var(--radius-lg)' }} />
            ))}
          </div>
        ) : homeCatalogProducts.length > 0 ? (
          <div className="products-grid">
            {homeCatalogProducts.map(product => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        ) : (
          <div className="empty-state">{t('home_extended.catalog_empty')}</div>
        )}
      </section>

      {/* Sección: Newsletter */}
      <section className="section home-newsletter">
        <div className="container home-newsletter__inner">
          <h2 className="home-newsletter__title">{t('home_extended.newsletter_title')}</h2>
          <p className="home-newsletter__desc">{t('home_extended.newsletter_desc')}</p>
          {newsletterStatus === 'success' || newsletterStatus === 'already' ? (
            <p className="home-newsletter__done">
              {newsletterStatus === 'already' ? t('home_extended.newsletter_already') : t('home_extended.newsletter_success')}
            </p>
          ) : (
            <form className="home-newsletter__form" onSubmit={handleNewsletterSubmit}>
              {/* Campo trampa para bots: invisible para personas */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="home-newsletter__trap" />
              <input
                type="email"
                className="home-newsletter__input"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="tu@email.com"
                aria-label="Correo electrónico"
                required
              />
              <button type="submit" className="btn-primary home-newsletter__btn" disabled={newsletterStatus === 'sending'}>
                {newsletterStatus === 'sending' ? t('home_extended.newsletter_sending') : t('home_extended.newsletter_btn')}
              </button>
              {newsletterStatus === 'error' && (
                <p className="home-newsletter__error">{t('home_extended.newsletter_error')}</p>
              )}
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
