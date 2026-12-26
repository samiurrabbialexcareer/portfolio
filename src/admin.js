// Admin routes. Forms and validation follow schema.js.
import express from 'express';
import { randomBytes } from 'node:crypto';
import { collections, settings } from './schema.js';
import { list, find, insert, update, remove, move, getSettings, saveSettings, messages, files, one, S } from './db.js';
import { isSafeUrl, markdown, slugify } from './html.js';
import * as auth from './auth.js';
import * as view from './admin-views.js';
import { contentChanged, publishNow, publishing } from './publish.js';

export const admin = express.Router();
admin.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
const form = express.urlencoded({ extended: false, limit: '2mb' });

/* Signing in --------------------------------------------------------------- */

const attempts = auth.limiter(10, 15 * 60 * 1000);
const MIN_PASSWORD = 10;

admin.get('/setup', async (req, res) => {
  if (await auth.getAdmin()) return res.redirect('/admin/login');
  res.send(view.setupPage({ code: String(req.query.code || ''), allowed: auth.isSetupCode(req.query.code) }));
});

admin.post('/setup', form, async (req, res) => {
  if (await auth.getAdmin()) return res.redirect(303, '/admin/login');
  const { code, username = '', password = '', repeat } = req.body;
  if (!auth.isSetupCode(code)) return res.status(403).send(view.setupPage({ allowed: false }));
  const error = passwordProblem(password, repeat) || (!username.trim() && 'Choose a username.');
  if (error) return res.status(400).send(view.setupPage({ code, allowed: true, username, error }));
  await auth.createAdmin(username.trim(), password);
  await auth.startSession(req, res);
  res.redirect(303, '/admin');
});

const passwordProblem = (password, repeat) => (String(password).length < MIN_PASSWORD
  ? `Use at least ${MIN_PASSWORD} characters for the password.`
  : password !== repeat && 'The two passwords are not the same.');

admin.get('/login', async (req, res) => {
  if (await auth.isSignedIn(req)) return res.redirect('/admin');
  res.send(view.loginPage({ ready: Boolean(await auth.getAdmin()) }));
});

admin.post('/login', form, async (req, res) => {
  const username = String(req.body.username || '').trim();
  const fail = (status, error) => res.status(status).send(view.loginPage({ ready: true, username, error }));
  if (attempts.blocked(req.ip)) return fail(429, 'Too many attempts. Try again in 15 minutes.');
  attempts.hit(req.ip);
  if (!(await auth.checkLogin(username, String(req.body.password || '')))) return fail(401, 'That username or password is not right.');
  attempts.clear(req.ip);
  await auth.startSession(req, res);
  res.redirect(303, '/admin');
});

// Everything below needs a signed-in admin.
admin.use(async (req, res, next) => {
  if (!(await auth.isSignedIn(req))) {
    return req.path === '/upload' ? res.status(401).json({ error: 'You have been signed out. Sign in again in another tab.' }) : res.redirect(303, '/admin/login');
  }
  res.locals.unread = await messages.unread();
  res.locals.publishing = publishing;
  next();
});

// After any saved change to the content, the public copy is rebuilt.
admin.use((req, res, next) => {
  if (req.method === 'POST' && !/^\/(logout|account|messages|preview|publish|upload)(\/|$)/.test(req.path)) {
    res.on('finish', () => { if (res.statusCode === 303) contentChanged(); });
  }
  next();
});

admin.post('/publish', async (req, res) => res.redirect(303, `/admin?publish=${(await publishNow()) ? 'started' : 'failed'}`));

admin.post('/logout', async (req, res) => { await auth.endSession(req, res); res.redirect(303, '/admin/login'); });

admin.get('/account', async (req, res) => res.send(view.accountPage(res.locals, { username: (await auth.getAdmin()).username, saved: 'saved' in req.query })));
admin.post('/account', form, async (req, res) => {
  const { username } = await auth.getAdmin();
  const { current = '', password = '', repeat } = req.body;
  const fail = (error) => res.status(400).send(view.accountPage(res.locals, { username, error }));
  if (attempts.blocked(req.ip)) return fail('Too many attempts. Try again in 15 minutes.');
  if (!(await auth.checkLogin(username, String(current)))) { attempts.hit(req.ip); return fail('Your current password is not right.'); }
  const error = passwordProblem(password, repeat);
  if (error) return fail(error);
  await auth.changePassword(password);
  await auth.startSession(req, res);
  res.redirect(303, '/admin/account?saved');
});

/* Dashboard, messages, files ----------------------------------------------- */

admin.get('/', async (req, res) => {
  const counts = await one(`SELECT ${Object.keys(collections).map((name) => `(SELECT COUNT(*)::int FROM ${S}.${name}) AS "${name}"`).join(', ')}`);
  res.send(view.dashboard(res.locals, { posts: await list('posts'), messages: await messages.list(5), counts, publish: req.query.publish }));
});

admin.get('/messages', async (req, res) => res.send(view.messagesPage(res.locals, await messages.list())));
admin.post('/messages/:id/read', form, async (req, res) => {
  await messages.mark(req.params.id, req.body?.read !== '0');
  res.redirect(303, '/admin/messages');
});
admin.post('/messages/:id/delete', async (req, res) => {
  await messages.remove(req.params.id);
  res.redirect(303, '/admin/messages');
});

// The file's first bytes decide its type, not its name.
function fileType(data) {
  const start = data.subarray(0, 12).toString('latin1');
  if (start.startsWith('\x89PNG\r\n')) return 'png';
  if (start.startsWith('\xff\xd8\xff')) return 'jpg';
  if (start.startsWith('GIF8')) return 'gif';
  if (start.startsWith('RIFF') && start.endsWith('WEBP')) return 'webp';
  if (start.startsWith('%PDF-')) return 'pdf';
  return null;
}

admin.post('/upload', express.raw({ type: () => true, limit: '10mb' }), async (req, res) => {
  const type = Buffer.isBuffer(req.body) && fileType(req.body);
  if (!type) return res.status(400).json({ error: 'Use a PNG, JPG, WebP, GIF or PDF file.' });
  const base = String(req.query.name || '').replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'file';
  const name = `${base}-${randomBytes(4).toString('hex')}.${type}`;
  await files.add(name, type, req.body);
  res.json({ url: `/uploads/${name}` });
});

admin.get('/files', async (req, res) => {
  const content = JSON.stringify([await getSettings(), ...await Promise.all(Object.keys(collections).map((name) => list(name)))]);
  const rows = (await files.list()).map((f) => ({ ...f, used: content.includes(`/uploads/${f.name}`) }));
  res.send(view.filesPage(res.locals, rows));
});
admin.post('/files/delete', form, async (req, res) => {
  await files.remove(String(req.body.name || ''));
  res.redirect(303, '/admin/files');
});

admin.post('/preview', form, (req, res) => res.send(String(markdown(req.body.text))));

/* Content ------------------------------------------------------------------ */

// Turns a submitted form into clean values, with a message for each problem.
function readForm(fields, body = {}) {
  const values = {};
  const errors = {};
  for (const f of fields) {
    if (f.type === 'internal') continue;
    let value = String(body[f.name] ?? '').replace(/\r\n?/g, '\n').replaceAll('\0', '').trim();
    if (f.type === 'checkbox') { values[f.name] = value ? 1 : 0; continue; }
    if (f.type === 'number') {
      const number = value === '' ? f.default : Number(value);
      if (!Number.isFinite(number) || number < f.min || number > f.max) errors[f.name] = `Enter a number from ${f.min} to ${f.max}.`;
      values[f.name] = Number.isFinite(number) ? number : f.default;
      continue;
    }
    if (f.type === 'url' && /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(value)) value = `https://${value}`;
    if (f.required && !value) errors[f.name] = 'This cannot be empty.';
    else if (f.max && value.length > f.max) errors[f.name] = `Keep this under ${f.max + 1} characters. It is ${value.length} now.`;
    else if (f.type === 'select' && !f.options.includes(value)) errors[f.name] = 'Pick one of the options.';
    else if (f.type === 'date' && value && Number.isNaN(Date.parse(value))) errors[f.name] = 'Enter a valid date.';
    else if (['url', 'image', 'file'].includes(f.type) && value && !isSafeUrl(value)) errors[f.name] = 'Start the link with https:// or /';
    values[f.name] = value;
  }
  return { values, errors };
}

// Gives a post a web address nobody else is using, and a date once published.
async function completePost(values, id) {
  let base = slugify(values.slug || values.title) || 'post';
  if (base === 'index') base = 'index-post'; // index.html is the blog list on GitHub Pages
  const taken = (slug) => one(`SELECT 1 FROM ${S}.posts WHERE slug = $1 AND id <> $2`, [slug, id]);
  values.slug = base;
  for (let n = 2; await taken(values.slug); n++) values.slug = `${base}-${n}`;
  if (values.status === 'published' && !values.published_at) {
    const now = new Date();
    values.published_at = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
}

for (const [name, group] of Object.entries(settings)) {
  admin.get(`/${name}`, async (req, res) => res.send(view.settingsPage(res.locals, name, await getSettings(), { saved: 'saved' in req.query })));
  admin.post(`/${name}`, form, async (req, res) => {
    const { values, errors } = readForm(group.fields, req.body);
    if (Object.keys(errors).length) return res.status(400).send(view.settingsPage(res.locals, name, values, { errors }));
    await saveSettings(values);
    res.redirect(303, `/admin/${name}?saved`);
  });
}

admin.param('table', (req, res, next, table) => (Object.hasOwn(collections, table) ? next() : next('route')));

admin.get('/:table', async (req, res) => {
  const { table } = req.params;
  const saved = await find(table, req.query.saved);
  res.send(view.listPage(res.locals, table, await list(table), { saved, deleted: 'deleted' in req.query }));
});

admin.get('/:table/new', (req, res) => {
  const { table } = req.params;
  const values = Object.fromEntries(collections[table].fields.map((f) => [f.name, f.default ?? '']));
  res.send(view.editPage(res.locals, table, null, values));
});

admin.get('/:table/:id', async (req, res, next) => {
  const row = await find(req.params.table, req.params.id);
  if (!row) return next();
  res.send(view.editPage(res.locals, req.params.table, row, row, { saved: 'saved' in req.query }));
});

admin.post(['/:table/new', '/:table/:id'], form, async (req, res, next) => {
  const { table, id } = req.params;
  const row = id ? await find(table, id) : null;
  if (id && !row) return next();
  const { values, errors } = readForm(collections[table].fields, req.body);
  if (Object.keys(errors).length) return res.status(400).send(view.editPage(res.locals, table, row, values, { errors }));
  if (table === 'posts') await completePost(values, row?.id ?? 0);
  if (row) await update(table, row.id, values);
  const savedId = row ? row.id : await insert(table, values);
  // Posts stay open, since writing takes several saves.
  res.redirect(303, table === 'posts' ? `/admin/posts/${savedId}?saved` : `/admin/${table}?saved=${savedId}`);
});

admin.post('/:table/:id/move', form, async (req, res) => {
  if (!collections[req.params.table].order) await move(req.params.table, req.params.id, req.body.to === 'up' ? -1 : 1);
  res.redirect(303, `/admin/${req.params.table}`);
});

admin.post('/:table/:id/delete', async (req, res) => {
  const { table, id } = req.params;
  // The original sections can be hidden but not deleted.
  if (table === 'sections' && (await find(table, id))?.kind !== 'custom') return res.redirect(303, '/admin/sections');
  await remove(table, id);
  res.redirect(303, `/admin/${table}?deleted`);
});
