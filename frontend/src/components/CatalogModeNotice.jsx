/**
 * @file CatalogModeNotice.jsx
 * @description Avisos del modo catálogo (RF-51, RF-52).
 * - Mientras la tienda usa el catálogo integrado: una etiqueta discreta abajo a la izquierda.
 * - Cuando el backend despierta: un aviso con botón para pasar a la tienda real. Además, la
 *   siguiente navegación recarga la página sola, salvo en el checkout y en la confirmación del
 *   pedido, para no interrumpir una compra. El carrito se conserva (CartContext lo ajusta).
 */
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { RefreshCw, Store } from 'lucide-react';
import { useCatalogStatus } from '../utils/catalogMode';
import { useLanguage } from '../context/LanguageContext';

/** Rutas donde no se recarga sola la página aunque el backend ya esté disponible. */
const NO_AUTO_RELOAD = ['/checkout', '/order-success'];

export default function CatalogModeNotice() {
    const status = useCatalogStatus();
    const { t } = useLanguage();
    const { pathname, search } = useLocation();
    const here = pathname + search;
    const pathWhenOnline = useRef(null);

    useEffect(() => {
        if (status !== 'online') return;
        if (pathWhenOnline.current === null) {
            pathWhenOnline.current = here;
            return;
        }
        if (here === pathWhenOnline.current) return;
        if (NO_AUTO_RELOAD.some(route => pathname.startsWith(route))) return;
        window.location.reload();
    }, [status, here, pathname]);

    if (status === 'off' || pathname.startsWith('/admin')) return null;

    if (status === 'online') {
        return (
            <div className="catalog-notice catalog-notice--online" role="status">
                <span>{t('catalog_mode.online', 'La tienda en línea ya está disponible.')}</span>
                <button type="button" onClick={() => window.location.reload()}>
                    <RefreshCw size={14} />
                    {t('catalog_mode.reload', 'Actualizar')}
                </button>
            </div>
        );
    }

    return (
        <div className="catalog-notice" title={t('catalog_mode.badge_title', '')}>
            <Store size={14} />
            <span>{t('catalog_mode.badge', 'Catálogo · pedidos por WhatsApp')}</span>
        </div>
    );
}
