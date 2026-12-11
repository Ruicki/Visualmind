/**
 * @file dbBackup.js
 * @description Lógica pura de la copia de seguridad de la BD (RNF-12): formato del archivo,
 * orden de las tablas según sus claves foráneas y conversión de valores. La usan
 * `scripts/backup_db.js` y `scripts/restore_db.js`; no necesita `pg_dump` instalado.
 */

export const BACKUP_FORMAT = 'visualmind-backup';
export const BACKUP_VERSION = 1;

/**
 * Ordena las tablas para insertar primero las referenciadas (padres) y después las que
 * apuntan a ellas. Las referencias a sí misma se ignoran; si hubiera un ciclo, esas tablas
 * van al final en orden alfabético.
 * @param {string[]} tables
 * @param {{ child: string, parent: string }[]} deps
 * @returns {string[]}
 */
export function orderTables(tables, deps) {
    const names = [...new Set(tables)].sort();
    const known = new Set(names);
    const parents = new Map(names.map(t => [t, new Set()]));
    for (const { child, parent } of deps) {
        if (child !== parent && known.has(child) && known.has(parent)) parents.get(child).add(parent);
    }
    const ordered = [];
    const done = new Set();
    let pending = names;
    while (pending.length) {
        const ready = pending.filter(t => [...parents.get(t)].every(p => done.has(p)));
        if (!ready.length) break;
        for (const t of ready) { ordered.push(t); done.add(t); }
        pending = pending.filter(t => !done.has(t));
    }
    return [...ordered, ...pending];
}

/** Valor de la BD → valor del archivo (los binarios van en base64). */
export const encodeValue = (value) => (Buffer.isBuffer(value) ? { $b64: value.toString('base64') } : value);

/**
 * Valor del archivo → parámetro para INSERT, según el tipo de la columna destino.
 * Los JSON se mandan como texto: node-pg convertiría un arreglo JS en un arreglo de Postgres.
 * @param {*} value
 * @param {string} dataType `information_schema.columns.data_type` (p. ej. 'jsonb', 'bytea').
 */
export function decodeValue(value, dataType) {
    if (value === null || value === undefined) return null;
    if (value && typeof value === 'object' && typeof value.$b64 === 'string') return Buffer.from(value.$b64, 'base64');
    if (dataType === 'json' || dataType === 'jsonb') return JSON.stringify(value);
    return value;
}

/** Arma el contenido del archivo a partir de las filas de cada tabla. */
export function buildBackup(tablesData, { createdAt = new Date().toISOString() } = {}) {
    const tables = {};
    for (const [name, { columns, rows }] of Object.entries(tablesData)) {
        tables[name] = { columns, rows: rows.map(row => columns.map(c => encodeValue(row[c]))) };
    }
    return { format: BACKUP_FORMAT, version: BACKUP_VERSION, created_at: createdAt, tables };
}

/** Valida el archivo leído y lo devuelve; lanza un error claro si no es una copia válida. */
export function parseBackup(data) {
    if (!data || data.format !== BACKUP_FORMAT) throw new Error('El archivo no es una copia de Visualmind.');
    if (data.version !== BACKUP_VERSION) throw new Error(`Versión de copia no soportada: ${data.version}.`);
    if (!data.tables || typeof data.tables !== 'object') throw new Error('La copia no tiene tablas.');
    for (const [name, t] of Object.entries(data.tables)) {
        if (!Array.isArray(t.columns) || !Array.isArray(t.rows)) throw new Error(`Tabla mal formada: ${name}.`);
        if (t.rows.some(r => !Array.isArray(r) || r.length !== t.columns.length)) {
            throw new Error(`Filas con columnas de más o de menos en ${name}.`);
        }
    }
    return data;
}

/**
 * Prepara los INSERT de una tabla: solo las columnas que existen en la BD destino, en lotes
 * que no pasan el límite de parámetros de Postgres.
 * @param {string} table
 * @param {{ columns: string[], rows: any[][] }} saved
 * @param {Map<string, string>} targetColumns nombre → data_type de la tabla destino.
 * @returns {{ text: string, values: any[] }[]}
 */
export function insertBatches(table, saved, targetColumns, { maxParams = 30000, maxRows = 500, maxBinaryRows = 10 } = {}) {
    const cols = saved.columns.map((c, i) => [c, i]).filter(([c]) => targetColumns.has(c));
    if (!cols.length || !saved.rows.length) return [];
    const quote = (id) => `"${String(id).replace(/"/g, '""')}"`;
    // Las tablas con binarios (imágenes) van en lotes pequeños para no armar consultas enormes
    const hasBinary = cols.some(([c]) => targetColumns.get(c) === 'bytea');
    const perBatch = Math.max(1, Math.min(Math.floor(maxParams / cols.length), hasBinary ? maxBinaryRows : maxRows));
    const batches = [];
    for (let start = 0; start < saved.rows.length; start += perBatch) {
        const chunk = saved.rows.slice(start, start + perBatch);
        const values = [];
        const tuples = chunk.map(row => {
            const ph = cols.map(([c, i]) => {
                values.push(decodeValue(row[i], targetColumns.get(c)));
                return `$${values.length}`;
            });
            return `(${ph.join(', ')})`;
        });
        batches.push({
            text: `INSERT INTO ${quote(table)} (${cols.map(([c]) => quote(c)).join(', ')}) VALUES ${tuples.join(', ')}`,
            values,
        });
    }
    return batches;
}

/** Nombre del archivo: visualmind-AAAAMMDD-HHMM.json.gz (hora UTC). */
export function backupFileName(date = new Date()) {
    const p = (n) => String(n).padStart(2, '0');
    return `visualmind-${date.getUTCFullYear()}${p(date.getUTCMonth() + 1)}${p(date.getUTCDate())}`
        + `-${p(date.getUTCHours())}${p(date.getUTCMinutes())}.json.gz`;
}
