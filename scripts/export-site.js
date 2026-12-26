// Saves the public pages of the running site as plain files for GitHub Pages.
//   SOURCE_URL  the running site, e.g. https://my-portfolio.onrender.com
//   TARGET_URL  where the files will be served, e.g. https://me.github.io/portfolio
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const source = new URL(process.env.SOURCE_URL).origin;
const target = process.env.TARGET_URL.replace(/\/+$/, '');
const base = new URL(target).pathname.replace(/\/+$/, '');
const out = path.resolve(process.env.OUT_DIR || 'dist');

async function get(url, expected = 200) {
  for (let attempt = 1; ; attempt++) {
    let problem;
    try {
      const response = await fetch(source + url, { redirect: 'error', signal: AbortSignal.timeout(90_000) });
      // The header tells our own answer from a host's "waking up" page.
      if (response.status === expected && response.headers.has('x-portfolio')) return response;
      problem = `answered ${response.status}`;
    } catch (error) { problem = error.message; }
    if (attempt === 6) throw new Error(`${url}: ${problem}`);
    console.log(`${url}: ${problem}, trying again`);
    await new Promise((resolve) => setTimeout(resolve, 10_000));
  }
}

const found = new Set();
function convert(html) {
  for (const [, link] of html.matchAll(/\s(?:href|src)="(\/[^"?#]*)/g)) found.add(link);
  return html
    .replace('<html ', '<html data-static ')
    .replaceAll(`content="${source}/`, `content="${new URL(target).origin}${base}/`)
    .replace(/(\saction=")\/message"/g, `$1${source}/message"`)
    .replace(/(\s(?:href|src|action)=")\/(?!\/)/g, `$1${base}/`)
    // GitHub Pages serves the list from the folder's index.html.
    .replaceAll(`"${base}/blog"`, `"${base}/blog/"`).replaceAll(`"${base}/blog?`, `"${base}/blog/?`);
}

async function save(file, content) {
  const full = path.join(out, file);
  if (!full.startsWith(out + path.sep)) throw new Error(`Unexpected path ${file}`);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, content);
}

await get('/health');
await rm(out, { recursive: true, force: true });
await cp('public', out, { recursive: true, filter: (file) => !/admin\.(css|js)$/.test(file) });
await save('.nojekyll', '');
await save('index.html', convert(await (await get('/')).text()));
await save('blog/index.html', convert(await (await get('/blog')).text()));
await save('404.html', convert(await (await get('/no-such-page', 404)).text()));

const posts = [...found].filter((link) => /^\/blog\/[^/]+$/.test(link));
for (const link of posts) await save(`${decodeURIComponent(link).slice(1)}.html`, convert(await (await get(link)).text()));
const uploads = [...found].filter((link) => link.startsWith('/uploads/'));
for (const link of uploads) {
  // A picture that was deleted but is still named somewhere should not stop the rest.
  const response = await fetch(source + link, { signal: AbortSignal.timeout(90_000) });
  if (response.status === 404) { console.warn(`Missing upload: ${link}`); continue; }
  if (!response.ok) throw new Error(`${link}: answered ${response.status}`);
  await save(decodeURIComponent(link).slice(1), Buffer.from(await response.arrayBuffer()));
}
console.log(`Saved ${posts.length} posts and ${uploads.length} uploads for ${target}`);
