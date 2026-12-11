/**
 * @file restore_db.js
 * @description Restaura una copia hecha con `npm run db:backup` (RNF-12). Pensado para una BD
 * nueva: aplica el esquema, borra lo que haya y carga la copia en una sola transacción (si algo
 * falla, la BD queda como estaba).
 *
 * Uso (desde backend/, con DATABASE_URL o DB_* de la BD DESTINO en .env):
 *   npm run db:restore -- backups/visualmind-20261211-0300.json.gz
 *   npm run db:restore -- <archivo> --force   # si la BD ya tiene datos (se reemplazan)
 *
 * Una BD recién arrancada ya tiene el admin creado al iniciar el servidor: en ese caso hace
 * falta --force, y el admin de la copia reemplaza al recién creado.
 */

import fs from 'node:fs';
import zlib from 'node:zlib';
import pool from '../src/config/db.js';
import { initializeDatabase } from '../src/config/initDb.js';
import { insertBatches, orderTables, parseBackup } from '../services/dbBackup.js';

const quote = (id) => `"${String(id).replace(/"/g, '""')}"`;

function readBackup(file) {
    if (!file || !fs.existsSync(file)) throw new Error('Indica el archivo de la copia: npm run db:restore -- <archivo>');
    let raw = fs.readFileSync(file);
    if (file.endsWith('.gz')) raw = zlib.gunzipSync(raw);
    return parseBackup(JSON.parse(raw.toString('utf8')));
}

async function main() {
    const args = process.argv.slice(2);
    const force = args.includes('--force');
    const backup = readBackup(args.find(a => !a.startsWith('--')));

    await initializeDatabase(pool); // la BD destino necesita las tablas
    const client = await pool.connect();
    try {
        const { rows: tableRows } = await client.query(
            `SELECT table_name FROM information_schema.tables
              WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`);
        const tables = tableRows.map(r => r.table_name);
        const { rows: deps } = await client.query(
            `SELECT conrelid::regclass::text AS child, confrelid::regclass::text AS parent
               FROM pg_constraint WHERE contype = 'f' AND connamespace = 'public'::regnamespace`);

        const withData = [];
        for (const t of tables) {
            const { rows } = await client.query(`SELECT EXISTS (SELECT 1 FROM ${quote(t)}) AS has`);
            if (rows[0].has) withData.push(t);
        }
        if (withData.length && !force) {
            throw new Error(`La BD ya tiene datos (${withData.join(', ')}). Vuelve a correrlo con --force para reemplazarlos por la copia.`);
        }

        await client.query('BEGIN');
        if (tables.length) await client.query(`TRUNCATE ${tables.map(quote).join(', ')} RESTART IDENTITY CASCADE`);

        const summary = [];
        for (const table of orderTables(tables, deps)) {
            const saved = backup.tables[table];
            if (!saved) continue;
            const { rows: cols } = await client.query(
                `SELECT column_name, data_type FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = $1 AND is_generated = 'NEVER'`, [table]);
            const target = new Map(cols.map(c => [c.column_name, c.data_type]));
            for (const batch of insertBatches(table, saved, target)) await client.query(batch.text, batch.values);

            // Los contadores (SERIAL) siguen después del último ID restaurado
            const { rows: serials } = await client.query(
                `SELECT column_name FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = $1 AND column_default LIKE 'nextval(%'`, [table]);
            for (const { column_name: col } of serials) {
                await client.query(
                    `SELECT setval(pg_get_serial_sequence($1, $2), COALESCE(MAX(${quote(col)}), 1), MAX(${quote(col)}) IS NOT NULL)
                       FROM ${quote(table)}`, [table, col]);
            }
            summary.push(`${table}: ${saved.rows.length}`);
        }
        const skipped = Object.keys(backup.tables).filter(t => !tables.includes(t));
        await client.query('COMMIT');

        console.log(`[Restore] ✅ Copia del ${backup.created_at} restaurada.`);
        console.log(`[Restore]    ${summary.join(' · ')}`);
        if (skipped.length) console.log(`[Restore] ⚠️  Tablas de la copia que ya no existen (no se cargaron): ${skipped.join(', ')}`);
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
    }
}

main()
    .catch((error) => {
        console.error('[Restore] ❌', error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
