import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  orderTables, encodeValue, decodeValue, buildBackup, parseBackup, insertBatches, backupFileName,
} from '../services/dbBackup.js';

const DEPS = [
  { child: 'products', parent: 'campaigns' },
  { child: 'product_variants', parent: 'products' },
  { child: 'order_items', parent: 'orders' },
  { child: 'order_items', parent: 'products' },
  { child: 'order_items', parent: 'product_variants' },
  { child: 'orders', parent: 'users' },
  { child: 'categories', parent: 'categories' }, // referencia a sí misma: se ignora
];

describe('orderTables', () => {
  it('pone cada tabla después de las que referencia', () => {
    const order = orderTables(['order_items', 'orders', 'products', 'users', 'campaigns', 'product_variants', 'categories'], DEPS);
    const pos = (t) => order.indexOf(t);
    for (const { child, parent } of DEPS) if (child !== parent) expect(pos(parent)).toBeLessThan(pos(child));
    expect(order).toHaveLength(7);
  });

  it('con cualquier lista de tablas devuelve todas, sin repetir, y respeta las dependencias', () => {
    const names = ['a', 'b', 'c', 'd', 'e', 'f'];
    const edge = fc.record({ child: fc.constantFrom(...names), parent: fc.constantFrom(...names) });
    fc.assert(fc.property(fc.uniqueArray(fc.constantFrom(...names)), fc.array(edge, { maxLength: 6 }), (tables, edges) => {
      // Solo aristas "hacia atrás" en el alfabeto: así no hay ciclos
      const acyclic = edges.filter(e => e.parent < e.child);
      const order = orderTables(tables, acyclic);
      expect([...order].sort()).toEqual([...tables].sort());
      for (const { child, parent } of acyclic) {
        if (order.includes(child) && order.includes(parent)) expect(order.indexOf(parent)).toBeLessThan(order.indexOf(child));
      }
    }));
  });

  it('si hay un ciclo no se cuelga y no pierde tablas', () => {
    const order = orderTables(['x', 'y', 'z'], [{ child: 'x', parent: 'y' }, { child: 'y', parent: 'x' }]);
    expect(order).toEqual(['z', 'x', 'y']);
  });
});

describe('valores', () => {
  it('los binarios van y vuelven en base64', () => {
    const buf = Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x10]);
    const restored = decodeValue(JSON.parse(JSON.stringify(encodeValue(buf))), 'bytea');
    expect(Buffer.compare(restored, buf)).toBe(0);
  });

  it('los JSON se mandan como texto (un arreglo no se vuelve arreglo de Postgres)', () => {
    expect(decodeValue([{ size: 'M' }], 'jsonb')).toBe('[{"size":"M"}]');
    expect(decodeValue({ name: 'Ana' }, 'json')).toBe('{"name":"Ana"}');
    expect(decodeValue(['a', 'b'], 'ARRAY')).toEqual(['a', 'b']);
    expect(decodeValue(undefined, 'text')).toBeNull();
  });
});

describe('archivo de copia', () => {
  const data = {
    products: { columns: ['id', 'title', 'image'], rows: [{ id: 'p1', title: 'Gojo', image: Buffer.from('img') }] },
    users: { columns: ['id', 'email'], rows: [] },
  };

  it('se arma y se valida', () => {
    const backup = parseBackup(JSON.parse(JSON.stringify(buildBackup(data, { createdAt: '2026-12-11T00:00:00Z' }))));
    expect(backup.tables.products.rows[0]).toEqual(['p1', 'Gojo', { $b64: Buffer.from('img').toString('base64') }]);
    expect(backup.created_at).toBe('2026-12-11T00:00:00Z');
  });

  it('rechaza archivos que no son una copia válida', () => {
    expect(() => parseBackup({ format: 'otro' })).toThrow(/no es una copia/);
    expect(() => parseBackup({ format: 'visualmind-backup', version: 99, tables: {} })).toThrow(/Versión/);
    expect(() => parseBackup({ format: 'visualmind-backup', version: 1, tables: { t: { columns: ['a'], rows: [[1, 2]] } } }))
      .toThrow(/columnas/);
  });

  it('el nombre del archivo lleva la fecha y hora UTC', () => {
    expect(backupFileName(new Date('2026-12-11T03:07:00Z'))).toBe('visualmind-20261211-0307.json.gz');
  });
});

describe('insertBatches', () => {
  const target = new Map([['id', 'uuid'], ['title', 'text'], ['variants', 'jsonb']]);

  it('solo usa columnas que existen en la BD destino y numera bien los parámetros', () => {
    const saved = { columns: ['id', 'title', 'old_column', 'variants'], rows: [['p1', 'A', 'x', [1]], ['p2', 'B', 'y', null]] };
    const [batch] = insertBatches('products', saved, target);
    expect(batch.text).toBe('INSERT INTO "products" ("id", "title", "variants") VALUES ($1, $2, $3), ($4, $5, $6)');
    expect(batch.values).toEqual(['p1', 'A', '[1]', 'p2', 'B', null]);
  });

  it('parte en lotes sin perder filas', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 60 }), fc.integer({ min: 1, max: 9 }), (n, maxRows) => {
      const saved = { columns: ['id', 'title'], rows: Array.from({ length: n }, (_, i) => [`p${i}`, `T${i}`]) };
      const batches = insertBatches('products', saved, target, { maxRows });
      const total = batches.reduce((s, b) => s + b.values.length, 0);
      expect(total).toBe(n * 2);
      expect(batches.every(b => b.values.length <= maxRows * 2)).toBe(true);
    }));
  });

  it('las tablas con imágenes van en lotes pequeños', () => {
    const saved = { columns: ['id', 'data'], rows: Array.from({ length: 25 }, (_, i) => [i, { $b64: 'AA==' }]) };
    const batches = insertBatches('uploaded_files', saved, new Map([['id', 'integer'], ['data', 'bytea']]));
    expect(batches).toHaveLength(3);
  });
});
