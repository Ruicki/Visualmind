/**
 * Orden de tallas como en una tienda de ropa (XS → S → M → L → XL → XXL…),
 * no alfabético (que daba L, M, S, XL).
 */
const LETTER_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

/** Normaliza variantes comunes: '2XL' → 'XXL', '3XL' → 'XXXL'. */
const normalize = (size) => {
  const s = String(size ?? '').trim().toUpperCase();
  const m = s.match(/^([2-3])XL$/);
  return m ? 'X'.repeat(Number(m[1])) + 'L' : s;
};

/**
 * Compara dos tallas: primero las de letra (en orden de tienda), luego las
 * numéricas de menor a mayor, y al final cualquier otra en orden alfabético.
 */
export function compareSizes(a, b) {
  const na = normalize(a);
  const nb = normalize(b);
  const ia = LETTER_ORDER.indexOf(na);
  const ib = LETTER_ORDER.indexOf(nb);
  if (ia !== -1 || ib !== -1) {
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  }
  const fa = Number(na);
  const fb = Number(nb);
  const aNum = na !== '' && Number.isFinite(fa);
  const bNum = nb !== '' && Number.isFinite(fb);
  if (aNum && bNum) return fa - fb;
  if (aNum) return -1;
  if (bNum) return 1;
  return na.localeCompare(nb);
}

/** Tallas únicas (sin vacías), ordenadas como en tienda. No modifica la entrada. */
export function sortSizes(sizes = []) {
  const seen = new Set();
  const unique = [];
  for (const size of sizes) {
    if (size === null || size === undefined || String(size).trim() === '') continue;
    const key = String(size).trim();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(key);
    }
  }
  return unique.sort(compareSizes);
}
