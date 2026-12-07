// One small interface over two engines:
//  - Supabase Postgres (DATABASE_URL set)
//  - PGlite, an embedded Postgres, for local development and tests
import fs from 'node:fs';
import path from 'node:path';
import { config, root } from './config.js';

const DATE = 1082;
const NUMERIC = 1700;
const INT8 = 20;

let engine;

export async function initDb() {
  if (engine) return;
  if (config.databaseUrl) {
    const { default: pg } = await import('pg');
    pg.types.setTypeParser(DATE, (v) => v);
    pg.types.setTypeParser(NUMERIC, Number);
    pg.types.setTypeParser(INT8, Number);
    const local = /@(localhost|127\.0\.0\.1)/.test(config.databaseUrl);
    const pool = new pg.Pool({
      connectionString: config.databaseUrl,
      ssl: local ? false : { rejectUnauthorized: false },
      max: 8,
    });
    pool.on('error', (err) => console.error('Database pool error:', err.message));
    engine = {
      query: async (sql, params) => (await pool.query(sql, params)).rows,
      exec: (sql) => pool.query(sql),
      tx: async (fn) => {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const out = await fn(async (sql, params) => (await client.query(sql, params)).rows);
          await client.query('COMMIT');
          return out;
        } catch (err) {
          await client.query('ROLLBACK').catch(() => {});
          throw err;
        } finally {
          client.release();
        }
      },
      close: () => pool.end(),
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    let dir;
    if (config.dataDir !== 'memory') {
      dir = path.join(config.dataDir, 'pg');
      fs.mkdirSync(dir, { recursive: true });
    }
    const lite = new PGlite(dir);
    await lite.waitReady;
    const options = { parsers: { [DATE]: (v) => v, [NUMERIC]: Number, [INT8]: Number } };
    engine = {
      query: async (sql, params) => (await lite.query(sql, params, options)).rows,
      exec: (sql) => lite.exec(sql),
      tx: (fn) => lite.transaction((t) => fn(async (sql, params) => (await t.query(sql, params, options)).rows)),
      close: () => lite.close(),
    };
  }
  await engine.exec(fs.readFileSync(path.join(root, 'src', 'schema.sql'), 'utf8'));
}

export const query = (sql, params = []) => engine.query(sql, params);
export const one = async (sql, params = []) => (await engine.query(sql, params))[0] || null;
export const tx = (fn) => engine.tx(fn);
export const closeDb = async () => { await engine?.close(); engine = undefined; };

// Builds INSERT/UPDATE from a plain object. Column names must come from our own code.
const encode = (v) => (v !== null && typeof v === 'object' && !(v instanceof Date) ? JSON.stringify(v) : v);

export async function insert(table, data, q = query) {
  const keys = Object.keys(data);
  const sql = `insert into ${table} (${keys.join(',')}) values (${keys.map((_, i) => `$${i + 1}`).join(',')}) returning *`;
  return (await q(sql, keys.map((k) => encode(data[k]))))[0];
}

export async function update(table, id, data, q = query) {
  const keys = Object.keys(data);
  if (!keys.length) return (await q(`select * from ${table} where id = $1`, [id]))[0];
  const sql = `update ${table} set ${keys.map((k, i) => `${k} = $${i + 1}`).join(',')} where id = $${keys.length + 1} returning *`;
  return (await q(sql, [...keys.map((k) => encode(data[k])), id]))[0];
}
