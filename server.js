import express from 'express';
import path from 'node:path';
import { list, one, getSettings, messages, files, S } from './src/db.js';
import { siteUrl } from './src/publish.js';
import { homePage, blogPage, postPage, notePage } from './src/views.js';
import { getAdmin, isSignedIn, limiter, setupPath } from './src/auth.js';
import { admin } from './src/admin.js';

const app = express();
const port = Number(process.env.PORT) || 3000;
app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY) || false);

app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': [
      "default-src 'self'", "script-src 'self'", "img-src 'self' https: data:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
      "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'X-Portfolio': '1',
    // The GitHub Pages copy is the one search engines should list.
    ...(siteUrl && { 'X-Robots-Tag': 'noindex' }),
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  // Forms may only be sent from this site's own pages. The public copy may send messages.
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    let from = null;
    try { from = new URL(req.headers.origin); } catch { /* missing or "null" */ }
    const fromPages = siteUrl && req.path === '/message' && from?.origin === new URL(siteUrl).origin;
    if (from?.host !== req.headers.host && !fromPages) return res.status(403).type('text').send('This request did not come from the site.');
  }
  next();
});

app.use(express.static(path.join(import.meta.dirname, 'public'), { index: false }));
app.get('/health', (req, res) => res.type('text').send('ok'));

app.get('/uploads/:name', async (req, res, next) => {
  const file = await files.get(req.params.name);
  if (!file) return next();
  res.type(file.type).set('Cache-Control', 'public, max-age=2592000, immutable').send(Buffer.from(file.data));
});

const isPublished = (post) => post.status === 'published';

const tables = ['badges', 'metrics', 'skills', 'pillars', 'projects', 'experience', 'leadership', 'education', 'certifications'];

async function common() {
  const [site, sections, allPosts, ...rows] = await Promise.all([getSettings(), list('sections'), list('posts'), ...tables.map((name) => list(name))]);
  const data = Object.fromEntries(tables.map((name, i) => [name, rows[i]]));
  const posts = allPosts.filter(isPublished);
  // Recent Works always shows; other links need entries in their section.
  const menu = sections.filter((s) => s.menu_label && (s.kind === 'posts' || (s.visible && (s.kind === 'about' || s.kind === 'custom' || data[s.kind]?.length))));
  return { ...data, site, sections, menu, posts, homeUrl: siteUrl || '/' };
}

app.get('/', async (req, res) => res.send(homePage(await common())));

app.get('/index.html', (req, res) => res.redirect(301, '/'));

app.get('/blog', async (req, res) => {
  const data = await common();
  const query = String(req.query.q || '').trim().slice(0, 100);
  const category = String(req.query.category || '');
  const categories = [...new Set(data.posts.map((p) => p.category))].sort();
  const needle = query.toLowerCase();
  const posts = data.posts.filter((p) => (!category || p.category === category)
    && (!needle || [p.title, p.summary, p.tags, p.body].join('\n').toLowerCase().includes(needle)));
  res.send(blogPage({ ...data, posts, categories, category, query }));
});

app.get('/blog/:slug', async (req, res, next) => {
  const post = await one(`SELECT * FROM ${S}.posts WHERE slug = $1`, [req.params.slug.replaceAll('\0', '')]);
  if (!post || (!isPublished(post) && !(await isSignedIn(req)))) return next();
  if (post.cover) post.image = new URL(post.cover, `${req.protocol}://${req.headers.host}`).href;
  res.send(postPage({ ...await common(), post }));
});

const messageLimit = limiter(5, 60 * 60 * 1000);
app.post('/message', express.urlencoded({ extended: false, limit: '20kb' }), async (req, res) => {
  const text = (key, max) => String(req.body?.[key] || '').replaceAll('\0', '').trim().slice(0, max);
  const values = { name: text('name', 100), email: text('email', 200), note: text('note', 4000) };
  const reply = async (status, title, message, form) => res.status(status).send(notePage({ ...await common(), title, text: message, form }));

  if (!values.name || !values.note || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    return reply(400, 'Almost there', 'Please fill in your name, a valid email address, and a note.', values);
  }
  if (messageLimit.blocked(req.ip)) return reply(429, 'Too many messages', 'Please try again in an hour, or send an email instead.', values);
  // The hidden field is only ever filled in by spam bots.
  if (!req.body.website) {
    messageLimit.hit(req.ip);
    await messages.add(values.name, values.email, values.note);
  }
  await reply(200, 'Message sent', `Thank you, ${values.name}. Your message has been delivered.`);
});

app.use('/admin', admin);

app.use(async (req, res) => res.status(404).send(notePage({ ...await common(), title: 'Page not found', text: 'This page does not exist, or it has moved.' })));
app.use(async (error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  const text = status === 413 ? 'That is too large to send.' : status === 500 ? 'Something went wrong. Please try again.' : 'That request could not be read.';
  if (req.path.startsWith('/admin/upload')) return res.status(status).json({ error: text });
  // The page itself needs the database, which may be what failed.
  const data = await common().catch(() => null);
  if (!data) return res.status(503).type('text').send('The site is not available right now. Please try again in a few minutes.');
  res.status(status).send(notePage({ ...data, title: 'Sorry', text }));
});

const hasAdmin = Boolean(await getAdmin());
app.listen(port, () => {
  // Render gives the site's public address in RENDER_EXTERNAL_URL.
  const address = process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`;
  console.log(`Site:  ${address}`);
  console.log(`Admin: ${address}/admin`);
  if (!hasAdmin) console.log(`\nNo admin login yet. Create yours here:\n${address}${setupPath}\n`);
});
