/**
 * @file categories.js
 * @description Categorías de producto. Los productos guardan el **slug** de la categoría
 * (`anime`, `panama`) y la tabla `categories` da el nombre visible (`Anime`, `Panamá`).
 * Datos viejos pueden traer el nombre en vez del slug, así que todo se compara con
 * `categoryKey` (sin tildes, minúsculas, con guiones).
 */
import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

/** Clave normalizada: "Panamá" y "panama" dan lo mismo. */
export const categoryKey = (value) => String(value ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/** Busca la categoría de la lista por slug o por nombre. */
export const findCategory = (list, value) => {
    const key = categoryKey(value);
    if (!key) return undefined;
    return (list || []).find(c => categoryKey(c.slug) === key || categoryKey(c.name) === key);
};

/** Nombre visible de una categoría; si no está en la lista, el valor con mayúscula inicial. */
export const categoryLabel = (list, value) => {
    const found = findCategory(list, value);
    if (found) return found.name;
    const text = String(value ?? '').replace(/[-_]+/g, ' ').trim();
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
};

// Una sola petición por carga de página, compartida por todos los componentes
let cache = null;
let pending = null;

const loadCategories = () => {
    if (cache) return Promise.resolve(cache);
    if (!pending) {
        pending = api.get('/categories')
            .then(({ data }) => { cache = Array.isArray(data) ? data : []; return cache; })
            .catch(() => { pending = null; return []; });
    }
    return pending;
};

/** Olvida la lista guardada (después de crear, editar o borrar categorías en el panel). */
export const invalidateCategories = () => { cache = null; pending = null; };

/**
 * Hook con la lista de categorías y una función para su nombre visible.
 * @returns {{ categories: Array, labelFor: (value: string) => string }}
 */
export function useCategories() {
    const [categories, setCategories] = useState(cache || []);
    useEffect(() => {
        let active = true;
        loadCategories().then(list => { if (active) setCategories(list); });
        return () => { active = false; };
    }, []);
    return { categories, labelFor: (value) => categoryLabel(categories, value) };
}
