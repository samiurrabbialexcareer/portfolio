// Postgres: Supabase when DATABASE_URL is set, otherwise a private copy of
// Postgres that runs inside this app and keeps its files in data/pg.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { collections } from './schema.js';
import { seed } from './seed.js';

export const dataDir = path.resolve(process.env.DATA_DIR || 'data');
export const isRemote = Boolean(process.env.DATABASE_URL);

async function connect() {
  if (isRemote) {
    const { default: pg } = await import('pg');
    const url = new URL(process.env.DATABASE_URL);
    // The "ssl" option below decides this; pg would let the URL override it.
    url.searchParams.delete('sslmode');
    const local = ['localhost', '127.0.0.1'].includes(url.hostname);
    // Always encrypted. Set DATABASE_CA to Supabase's certificate to also verify the server.
    const ca = process.env.DATABASE_CA?.replaceAll('\\n', '\n');
    const pool = new pg.Pool({ connectionString: url.href, max: 5, connectionTimeoutMillis: 15000, ssl: local ? false : ca ? { ca } : { rejectUnauthorized: false } });
    pool.on('error', (error) => console.error('Database connection lost:', error.message));
    return {
      query: async (sql, params) => (await pool.query(sql, params)).rows,
      close: () => pool.end(),
      async transaction(work) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await work(async (sql, params) => (await client.query(sql, params)).rows);
          await client.query('COMMIT');
          return result;
        } catch (error) {
          await client.query('ROLLBACK').catch(() => {});
          throw error;
        } finally {
          client.release();
        }
      },
    };
  }
  if (process.env.RENDER) throw new Error('DATABASE_URL is not set. Add your Supabase connection string in Render, under Environment.');
  const { PGlite } = await import('@electric-sql/pglite');
  mkdirSync(dataDir, { recursive: true });
  const lite = await PGlite.create(path.join(dataDir, 'pg'));
  return {
    query: async (sql, params) => (await lite.query(sql, params)).rows,
    transaction: (work) => lite.transaction((tx) => work(async (sql, params) => (await tx.query(sql, params)).rows)),
    close: () => lite.close(),
  };
}

const connection = await connect();
export const { query, transaction, close } = connection;
export const one = async (sql, params) => (await query(sql, params))[0];

// Tables live in their own schema. Supabase publishes the "public" schema
// through its web API; this one is not reachable that way.
export const S = 'portfolio';
const NOW = "to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')";
const columnType = (field) => (field.type === 'checkbox' ? 'INTEGER' : field.type === 'number' ? 'DOUBLE PRECISION' : 'TEXT');
const id = (value) => { const n = Number(value); return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : 0; };

/* Reading and writing ------------------------------------------------------ */
// Table and column names always come from schema.js, never from a request.

export const list = (table, run = query) => run(`SELECT * FROM ${S}.${table} ORDER BY ${collections[table].order || 'position, id'}`);
export const find = (table, rowId) => one(`SELECT * FROM ${S}.${table} WHERE id = $1`, [id(rowId)]);
export const remove = (table, rowId) => query(`DELETE FROM ${S}.${table} WHERE id = $1`, [id(rowId)]);

export async function insert(table, values, run = query) {
  const row = {};
  for (const f of collections[table].fields) row[f.name] = values[f.name] ?? f.default ?? (columnType(f) === 'TEXT' ? '' : 0);
  const names = Object.keys(row);
  const [saved] = await run(`INSERT INTO ${S}.${table} (position, updated_at, ${names.map((n) => `"${n}"`).join(', ')})
    VALUES ((SELECT COALESCE(MAX(position), 0) + 1 FROM ${S}.${table}), ${NOW}, ${names.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`, Object.values(row));
  return saved.id;
}

export async function update(table, rowId, values) {
  const names = collections[table].fields.map((f) => f.name).filter((n) => n in values);
  await query(`UPDATE ${S}.${table} SET updated_at = ${NOW}, ${names.map((n, i) => `"${n}" = $${i + 2}`).join(', ')} WHERE id = $1`,
    [id(rowId), ...names.map((n) => values[n])]);
}

export const move = (table, rowId, step) => transaction(async (run) => {
  const ids = (await list(table, run)).map((r) => r.id);
  const from = ids.indexOf(id(rowId));
  const to = from + step;
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await run(`UPDATE ${S}.${table} AS t SET position = o.place FROM unnest($1::int[]) WITH ORDINALITY AS o(row_id, place) WHERE t.id = o.row_id`, [ids]);
});

export const getSettings = async () => Object.fromEntries((await query(`SELECT key, value FROM ${S}.settings`)).map((r) => [r.key, r.value]));
export async function saveSettings(values, run = query) {
  const keys = Object.keys(values);
  await run(`INSERT INTO ${S}.settings (key, value) SELECT * FROM unnest($1::text[], $2::text[])
    ON CONFLICT (key) DO UPDATE SET value = excluded.value`, [keys, keys.map((k) => String(values[k] ?? ''))]);
}

export const messages = {
  list: (limit = 1000) => query(`SELECT * FROM ${S}.messages ORDER BY id DESC LIMIT $1`, [limit]),
  unread: async () => (await one(`SELECT COUNT(*)::int AS n FROM ${S}.messages WHERE is_read = 0`)).n,
  add: (name, email, note) => query(`INSERT INTO ${S}.messages (name, email, note) VALUES ($1, $2, $3)`, [name, email, note]),
  mark: (rowId, read) => query(`UPDATE ${S}.messages SET is_read = $2 WHERE id = $1`, [id(rowId), read ? 1 : 0]),
  remove: (rowId) => query(`DELETE FROM ${S}.messages WHERE id = $1`, [id(rowId)]),
};

// Uploads are kept in the database, so one connection string is all a host needs.
export const files = {
  list: () => query(`SELECT name, length(data) AS size FROM ${S}.files ORDER BY created_at DESC, name`),
  get: (name) => one(`SELECT type, data FROM ${S}.files WHERE name = $1`, [name]),
  add: (name, type, data, run = query) => run(`INSERT INTO ${S}.files (name, type, data) VALUES ($1, $2, $3)`, [name, type, data]),
  remove: (name) => query(`DELETE FROM ${S}.files WHERE name = $1`, [name]),
};

/* Setting up --------------------------------------------------------------- */

await transaction(async (run) => {
  // Two copies starting together (as during a deploy) take turns here.
  await run('SELECT pg_advisory_xact_lock(727274)');
  await run(`CREATE SCHEMA IF NOT EXISTS ${S}`);
  await run(`CREATE TABLE IF NOT EXISTS ${S}.settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '')`);
  await run(`CREATE TABLE IF NOT EXISTS ${S}.admin (id INTEGER PRIMARY KEY CHECK (id = 1), username TEXT NOT NULL, password TEXT NOT NULL)`);
  await run(`CREATE TABLE IF NOT EXISTS ${S}.sessions (token TEXT PRIMARY KEY, expires BIGINT NOT NULL)`);
  await run(`CREATE TABLE IF NOT EXISTS ${S}.messages (id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, note TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT ${NOW})`);
  await run(`CREATE TABLE IF NOT EXISTS ${S}.files (name TEXT PRIMARY KEY, type TEXT NOT NULL, data BYTEA NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  for (const [table, { fields }] of Object.entries(collections)) {
    await run(`CREATE TABLE IF NOT EXISTS ${S}.${table} (id SERIAL PRIMARY KEY, position INTEGER NOT NULL DEFAULT 0, updated_at TEXT)`);
    // Fields new in schema.js get their column here.
    await run(`ALTER TABLE ${S}.${table} ${fields.map((f) => `ADD COLUMN IF NOT EXISTS "${f.name}" ${columnType(f)}`).join(', ')}`);
  }
  await run(`CREATE UNIQUE INDEX IF NOT EXISTS posts_slug ON ${S}.posts (slug)`);
  // No policies: even if this schema were published by mistake, nobody else could read it.
  for (const table of ['settings', 'admin', 'sessions', 'messages', 'files', ...Object.keys(collections)]) await run(`ALTER TABLE ${S}.${table} ENABLE ROW LEVEL SECURITY`);

  // First run only: fill the database with the content of the original page.
  if ((await run(`SELECT 1 FROM ${S}.settings LIMIT 1`)).length === 0) {
    await saveSettings(seed.settings, run);
    for (const [table, rows] of Object.entries(seed.collections)) for (const row of rows) await insert(table, row, run);
  }
});
