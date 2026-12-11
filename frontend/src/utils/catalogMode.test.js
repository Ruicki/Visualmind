import { describe, it, expect, vi, afterEach } from 'vitest';
import fc from 'fast-check';
import {
    retryDelay, watchBackend, isCatalogMode, getCatalogStatus,
    enableCatalogMode, markBackendOnline, cartOrigin,
} from './catalogMode';

afterEach(() => vi.useRealTimers());

describe('catalogMode', () => {
    it('la espera entre reintentos crece de 10 s a un máximo de 60 s', () => {
        expect(retryDelay(0)).toBe(10000);
        expect(retryDelay(2)).toBe(20000);
        fc.assert(fc.property(fc.nat(1000), (n) => {
            expect(retryDelay(n + 1)).toBeGreaterThanOrEqual(retryDelay(n));
            expect(retryDelay(n)).toBeLessThanOrEqual(60000);
        }));
    });

    it('pasa de catálogo a "online" y sigue usando el catálogo hasta recargar', () => {
        expect(getCatalogStatus()).toBe('off');
        expect(cartOrigin()).toBe('live');
        markBackendOnline(); // sin modo catálogo no cambia nada
        expect(getCatalogStatus()).toBe('off');
        enableCatalogMode();
        expect(isCatalogMode()).toBe(true);
        expect(cartOrigin()).toBe('catalog');
        markBackendOnline();
        expect(getCatalogStatus()).toBe('online');
        expect(isCatalogMode()).toBe(true);
        expect(cartOrigin()).toBe('catalog');
    });

    it('reintenta hasta que el backend responde y entonces avisa una sola vez', async () => {
        vi.useFakeTimers();
        const answers = [false, false, true];
        const check = vi.fn(async () => answers.shift());
        const onUp = vi.fn();
        watchBackend(check, { delay: () => 1000, onUp });

        await vi.advanceTimersByTimeAsync(999);
        expect(check).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(3000);
        expect(check).toHaveBeenCalledTimes(3);
        expect(onUp).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(10000);
        expect(check).toHaveBeenCalledTimes(3);
    });

    it('un error al consultar cuenta como "no responde" y se puede detener', async () => {
        vi.useFakeTimers();
        const check = vi.fn(async () => { throw new Error('red'); });
        const onUp = vi.fn();
        const stop = watchBackend(check, { delay: () => 1000, onUp });
        await vi.advanceTimersByTimeAsync(2500);
        expect(check).toHaveBeenCalledTimes(2);
        stop();
        await vi.advanceTimersByTimeAsync(5000);
        expect(check).toHaveBeenCalledTimes(2);
        expect(onUp).not.toHaveBeenCalled();
    });
});
