// Copies everything on this computer (data/pg) into the Supabase database
// named by DATABASE_URL, replacing what is there. Stop the local site first.
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { collections } from '../src/schema.js';

if (!process.env.DATABASE_URL) {
  console.error('Add DATABASE_URL to the .env file first.');
  process.exit(1);
}
const { transaction, one, close, dataDir, S } = await import('../src/db.js');
if (await one(`SELECT 1 FROM ${S}.admin`) && !process.argv.includes('--replace')) {
  console.error('The online site already has a login, so it may have newer content. Nothing was changed.\nTo overwrite it with the copy on this computer: npm run push-local -- --replace');
  await close();
  process.exit(1);
}

const local = await PGlite.create(path.join(dataDir, 'pg'));
await transaction(async (run) => {
  for (const table of ['settings', 'admin', 'files', 'messages', ...Object.keys(collections)]) {
    const { rows } = await local.query(`SELECT * FROM ${S}.${table}`);
    await run(`DELETE FROM ${S}.${table}`);
    for (const row of rows) {
      const names = Object.keys(row);
      const values = Object.values(row).map((v) => (v instanceof Uint8Array ? Buffer.from(v) : v));
      await run(`INSERT INTO ${S}.${table} (${names.map((n) => `"${n}"`).join(', ')}) VALUES (${names.map((_, i) => `$${i + 1}`).join(', ')})`, values);
    }
    if (rows[0] && 'id' in rows[0] && table !== 'admin') await run(`SELECT setval('${S}.${table}_id_seq', (SELECT MAX(id) FROM ${S}.${table}))`);
    console.log(`${table}: ${rows.length}`);
  }
  await run(`DELETE FROM ${S}.sessions`);
});
await local.close();
await close();
console.log('Done. The online database now matches this computer.');
