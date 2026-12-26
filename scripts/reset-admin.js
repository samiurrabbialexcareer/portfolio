// Forgotten password: removes the login only. Your content is not touched.
import { query, close, S } from '../src/db.js';

await query(`DELETE FROM ${S}.sessions`);
await query(`DELETE FROM ${S}.admin`);
await close();
console.log('Login removed. Start (or restart) the site, then open the setup link it prints to create a new one.');
