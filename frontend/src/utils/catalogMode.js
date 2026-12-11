/**
 * @file catalogMode.js
 * @description Modo catálogo del sitio publicado (RF-50, RF-51, RF-52).
 * Si el backend no responde al cargar, la tienda abre con el catálogo integrado y los
 * pedidos se confirman por WhatsApp (ver main.jsx). Mientras tanto se sigue consultando
 * /health en segundo plano: cuando el backend despierta, el estado pasa a `online` y la
 * página se recarga en la siguiente navegación (o al pulsar el aviso) para usar la tienda real.
 *
 * Estados: `off` (tienda real), `catalog` (sin backend) y `online` (el backend ya responde,
 * pero esta página sigue con el catálogo hasta recargar).
 */
import { useSyncExternalStore } from 'react';

let status = 'off';
const listeners = new Set();

const setStatus = (next) => {
    if (status === next) return;
    status = next;
    listeners.forEach(fn => fn());
};

/** La página está usando el catálogo integrado (aunque el backend ya haya despertado). */
export const isCatalogMode = () => status !== 'off';
export const getCatalogStatus = () => status;
export const enableCatalogMode = () => setStatus('catalog');
export const markBackendOnline = () => { if (status === 'catalog') setStatus('online'); };
export const subscribeCatalogStatus = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const useCatalogStatus = () => useSyncExternalStore(subscribeCatalogStatus, getCatalogStatus, getCatalogStatus);

/** Origen de los productos del carrito: el catálogo integrado o la tienda real. */
export const cartOrigin = () => (isCatalogMode() ? 'catalog' : 'live');

/** Espera entre reintentos: 10 s, 15 s, 20 s… hasta 60 s. */
export const retryDelay = (attempt) => Math.min(10000 + attempt * 5000, 60000);

/**
 * Consulta el backend en segundo plano hasta que responda; con la pestaña oculta se pausa
 * y al volver a ella reintenta enseguida.
 * @param {() => Promise<boolean>} check Devuelve true si el backend respondió bien.
 * @param {{ delay?: (attempt: number) => number, onUp?: () => void }} [options]
 * @returns {() => void} Función para detener la vigilancia.
 */
export function watchBackend(check, { delay = retryDelay, onUp = markBackendOnline } = {}) {
    const doc = typeof document !== 'undefined' ? document : null;
    let attempt = 0;
    let timer = null;
    let stopped = false;
    let running = false;

    const stop = () => {
        stopped = true;
        clearTimeout(timer);
        doc?.removeEventListener('visibilitychange', onVisible);
    };
    const schedule = () => {
        clearTimeout(timer);
        if (!stopped) timer = setTimeout(tick, delay(attempt));
    };
    async function tick() {
        if (stopped || running || doc?.hidden) return;
        running = true;
        const up = await Promise.resolve().then(check).catch(() => false);
        running = false;
        if (stopped) return;
        if (up) {
            stop();
            onUp();
            return;
        }
        attempt += 1;
        schedule();
    }
    function onVisible() {
        if (!doc.hidden) {
            clearTimeout(timer);
            tick();
        }
    }

    doc?.addEventListener('visibilitychange', onVisible);
    schedule();
    return stop;
}
