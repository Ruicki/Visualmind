/**
 * @file backup_db.js
 * @description Copia de seguridad completa de la BD (RNF-12) en un archivo .json.gz:
 * productos, pedidos, clientes, imágenes subidas, campañas… Funciona igual con Neon o con una
 * BD local y no necesita `pg_dump`.
 *
 * Uso (desde backend/, con DATABASE_URL o DB_* en .env):
 *   npm run db:backup                     # guarda en backend/backups/
 *   npm run db:backup -- --out D:\Drive   # en otra carpeta (p. ej. la de Google Drive)
 *
 * El archivo tiene datos de clientes y los hashes de las contraseñas: guárdalo en un lugar
 * privado y nunca lo subas al repositorio (backend/backups/ está en .gitignore).
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import pkg from 'pg';
import pool from '../src/config/db.js';
import { buildBackup, backupFileName, orderTables } from '../services/dbBackup.js';

// Fechas y horas tal cual vienen de Postgres (sin pasar por Date, que cambia la zona horaria)
for (const oid of [1082, 1083, 1114, 1184, 1266]) pkg.types.setTypeParser(oid, (v) => v);

const here = path.dirname(fileURLToPath(import.meta.url));

function outDir(argv) {
    const i = argv.indexOf('--out');
    return i >= 0 && argv[i + 1] ? path.resolve(argv[i + 1]) : path.resolve(here, '..', 'backups');
}

async function main() {
    const dir = outDir(process.argv.slice(2));
    const { rows: tableRows } = await pool.query(
        `SELECT table_name FROM information_schema.tables
          WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`);
    const { rows: deps } = await pool.query(
        `SELECT conrelid::regclass::text AS child, confrelid::regclass::text AS parent
           FROM pg_constraint WHERE contype = 'f' AND connamespace = 'public'::regnamespace`);
    const order = orderTables(tableRows.map(r => r.table_name), deps);

    const data = {};
    const counts = [];
    for (const table of order) {
        const { rows: cols } = await pool.query(
            `SELECT column_name FROM information_schema.columns
              WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`, [table]);
        const { rows } = await pool.query(`SELECT * FROM "${table.replace(/"/g, '""')}"`);
        data[table] = { columns: cols.map(c => c.column_name), rows };
        counts.push(`${table}: ${rows.length}`);
    }

    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, backupFileName());
    fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(buildBackup(data))));
    const kb = Math.round(fs.statSync(file).size / 1024);
    console.log(`[Backup] ✅ ${file} (${kb} KB)`);
    console.log(`[Backup]    ${counts.join(' · ')}`);
    console.log('[Backup] ℹ️  Tiene datos de clientes: guárdalo en un lugar privado (p. ej. tu Google Drive).');
}

main()
    .catch((error) => {
        console.error('[Backup] ❌', error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
