import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { one, query, S } from './db.js';

const derive = promisify(scrypt);
const COOKIE = 'portfolio_session';
const SESSION_MS = 14 * 24 * 60 * 60 * 1000;
const sha = (value) => createHash('sha256').update(value).digest('hex');
const same = (a, b) => timingSafeEqual(Buffer.from(sha(a), 'hex'), Buffer.from(sha(b), 'hex'));

export const getAdmin = () => one(`SELECT * FROM ${S}.admin WHERE id = 1`);

// Until a login exists, creating one needs this code, printed in the server's
// own log. A stranger who finds a newly deployed site cannot claim it.
const setupCode = randomBytes(12).toString('hex');
export const setupPath = `/admin/setup?code=${setupCode}`;
export const isSetupCode = (code) => same(String(code || ''), setupCode);

async function hash(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password, salt, 64)).toString('hex')}`;
}

async function matches(password, stored) {
  const [salt, key] = stored.split(':');
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'hex'), 64), Buffer.from(key, 'hex'));
}

const placeholder = await hash(randomBytes(16).toString('hex'));
export async function checkLogin(username, password) {
  const admin = await getAdmin();
  // Hash even when the name is wrong, so response time gives nothing away.
  const ok = await matches(password, admin?.password || placeholder);
  return Boolean(admin) && ok && same(username.toLowerCase(), admin.username.toLowerCase());
}

export async function createAdmin(username, password) {
  // INSERT, not upsert: a second setup request can never replace the login.
  await query(`INSERT INTO ${S}.admin (id, username, password) VALUES (1, $1, $2)`, [username, await hash(password)]);
}

export async function changePassword(password) {
  await query(`UPDATE ${S}.admin SET password = $1 WHERE id = 1`, [await hash(password)]);
  await query(`DELETE FROM ${S}.sessions`);
}

export async function startSession(req, res) {
  const token = randomBytes(32).toString('hex');
  await query(`DELETE FROM ${S}.sessions WHERE expires < $1`, [Date.now()]);
  await query(`INSERT INTO ${S}.sessions (token, expires) VALUES ($1, $2)`, [sha(token), Date.now() + SESSION_MS]);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: SESSION_MS, path: '/' });
}

const readToken = (req) => new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`).exec(req.headers.cookie || '')?.[1];

export async function isSignedIn(req) {
  const token = readToken(req);
  return Boolean(token && await one(`SELECT 1 FROM ${S}.sessions WHERE token = $1 AND expires > $2`, [sha(token), Date.now()]));
}

export async function endSession(req, res) {
  const token = readToken(req);
  if (token) await query(`DELETE FROM ${S}.sessions WHERE token = $1`, [sha(token)]);
  res.clearCookie(COOKIE, { path: '/' });
}

// Counts events per visitor in memory.
export function limiter(max, windowMs) {
  const hits = new Map();
  setInterval(() => { for (const [k, v] of hits) if (v.until < Date.now()) hits.delete(k); }, windowMs).unref();
  return {
    blocked: (key) => { const h = hits.get(key); return Boolean(h && h.until > Date.now() && h.count >= max); },
    hit(key) {
      const h = hits.get(key);
      if (h && h.until > Date.now()) h.count++;
      else hits.set(key, { count: 1, until: Date.now() + windowMs });
    },
    clear: (key) => hits.delete(key),
  };
}
