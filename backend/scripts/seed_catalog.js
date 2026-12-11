/**
 * @file seed_catalog.js
 * @description Carga el catálogo inicial (el mismo del modo catálogo) en la base de datos:
 * categorías, colecciones, la campaña de ejemplo, productos con tallas y destacados de la home.
 * Pensado para una BD nueva (Neon o local). Es idempotente: lo que ya existe (mismo slug o
 * mismo título de producto) no se toca ni se duplica.
 *
 * Uso (desde backend/, con DATABASE_URL o DB_* en .env):
 *   npm run db:seed                 # productos con stock 0 (pon el real en el admin)
 *   npm run db:seed -- --stock 5    # 5 unidades por talla, útil para probar compras
 *   npm run db:seed -- --sin-campana  # sin la campaña de ejemplo
 */

import dotenv from 'dotenv';
import pool from '../src/config/db.js';
import { initializeDatabase } from '../src/config/initDb.js';
import {
  CATALOG_CAMPAIGN, CATALOG_CATEGORIES, CATALOG_COLLECTIONS, CATALOG_DESCRIPTION, CATALOG_PRODUCTS, CATALOG_SIZES
} from '../../frontend/src/demo/catalogData.js';

dotenv.config({ override: false });

/** Lee `--stock N` y `--sin-campana` de la línea de comandos. */
function parseArgs(argv) {
  const i = argv.indexOf('--stock');
  const stock = i >= 0 ? Number(argv[i + 1]) : 0;
  if (!Number.isInteger(stock) || stock < 0 || stock > 1000) {
    throw new Error('--stock debe ser un número entero entre 0 y 1000');
  }
  return { stock, withCampaign: !argv.includes('--sin-campana') };
}

async function seed({ stock, withCampaign }) {
  const client = await pool.connect();
  const summary = { categories: 0, collections: 0, campaign: 0, products: 0, skipped: 0, featured: 0 };
  try {
    await client.query('BEGIN');

    for (const [name, slug] of CATALOG_CATEGORIES) {
      const r = await client.query(
        'INSERT INTO categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO NOTHING', [name, slug]);
      summary.categories += r.rowCount;
    }

    for (const c of CATALOG_COLLECTIONS) {
      const r = await client.query(
        `INSERT INTO collections (name, slug, description, image_url, is_active)
         VALUES ($1, $2, $3, $4, true) ON CONFLICT (slug) DO NOTHING`,
        [c.name, c.slug, c.description, c.image_url]);
      summary.collections += r.rowCount;
    }
    const { rows: cols } = await client.query('SELECT id, slug FROM collections');
    const collectionId = (slug) => cols.find(c => c.slug === slug)?.id ?? null;

    let campaignId = null;
    if (withCampaign) {
      const c = CATALOG_CAMPAIGN;
      const day = 24 * 60 * 60 * 1000;
      const r = await client.query(
        `INSERT INTO campaigns (name, slug, description, banner_url, accent_color, template_type, type,
           button_text, button_link, countdown_enabled, start_date, end_date, is_active, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, true, NOW())
         ON CONFLICT (slug) DO NOTHING`,
        [c.name, c.slug, c.description, c.banner_url, c.accent_color, c.template_type, c.type,
          c.button_text, c.button_link, c.countdown_enabled,
          new Date(Date.now() + c.start_offset_days * day), new Date(Date.now() + c.end_offset_days * day)]);
      summary.campaign = r.rowCount;
      const found = await client.query('SELECT id FROM campaigns WHERE slug = $1', [c.slug]);
      campaignId = found.rows[0]?.id ?? null;
    }

    const featuredIds = [];
    for (const p of CATALOG_PRODUCTS) {
      const exists = await client.query('SELECT id FROM products WHERE title = $1 LIMIT 1', [p.title]);
      if (exists.rows.length) {
        summary.skipped++;
        // Rellena la subcategoría (franquicia) si falta, sin tocar lo que el admin ya cambió
        if (p.sub_category) {
          await client.query('UPDATE products SET sub_category = $2 WHERE id = $1 AND sub_category IS NULL',
            [exists.rows[0].id, p.sub_category]);
        }
        if (p.featured) featuredIds.push(exists.rows[0].id);
        continue;
      }
      const { rows: [row] } = await client.query(
        `INSERT INTO products (title, description, price, category, sub_category, image_url, hover_image_url, stock,
           is_new, featured, new_arrival, show_on_home, lifecycle_state, admin_notes, collection_id, campaign_id)
         VALUES ($1, $2, $3, $4, $16, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         RETURNING id`,
        [p.title, CATALOG_DESCRIPTION, p.price, p.category, p.image_url, p.hover_image_url,
          stock * CATALOG_SIZES.length, !!p.is_new, !!p.featured, !!p.new_arrival, !!p.show_on_home,
          p.lifecycle_state || 'Published', p.admin_notes || null,
          p.collection ? collectionId(p.collection) : null, p.campaign ? campaignId : null, p.sub_category || null]);
      for (const [size] of CATALOG_SIZES) {
        await client.query(
          'INSERT INTO product_variants (product_id, size, stock) VALUES ($1, $2, $3)', [row.id, size, stock]);
      }
      summary.products++;
      if (p.featured) featuredIds.push(row.id);
    }

    // Destacados de la home: solo si todavía no hay ninguno configurado
    const slots = await client.query('SELECT COUNT(*)::int AS n FROM featured_product_slots WHERE campaign_id IS NULL');
    if (slots.rows[0].n === 0) {
      for (const [i, productId] of featuredIds.slice(0, 5).entries()) {
        await client.query(
          'INSERT INTO featured_product_slots (slot_order, product_id, rotation) VALUES ($1, $2, $3)',
          [i + 1, productId, 'weekly']);
        summary.featured++;
      }
    }

    await client.query('COMMIT');
    return summary;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  // Asegura las tablas (y el admin, si ADMIN_PASSWORD está definido) antes de cargar datos
  await initializeDatabase(pool);
  const s = await seed(options);
  console.log(`[Seed] ✅ Categorías nuevas: ${s.categories} · Colecciones: ${s.collections} · Campaña: ${s.campaign}`);
  console.log(`[Seed] ✅ Productos nuevos: ${s.products} (ya existían: ${s.skipped}) · Destacados: ${s.featured}`);
  if (options.stock === 0 && s.products > 0) {
    console.log('[Seed] ℹ️  Stock en 0: ponlo en Admin → Productos, o vuelve a cargar con --stock 5 en una BD vacía para probar.');
  }
}

main()
  .catch((error) => {
    console.error('[Seed] ❌', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
