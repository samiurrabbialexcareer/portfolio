import { Marked } from 'marked';

class Raw { constructor(value) { this.value = value; } toString() { return this.value; } }
export const raw = (value) => new Raw(value);

export const escape = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const render = (value) => {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (Array.isArray(value)) return value.map(render).join('');
  return value instanceof Raw ? value.value : escape(value);
};

// html`...` escapes every value put into it, unless it came from html`` or raw().
export const html = (strings, ...values) => raw(strings.reduce((out, s, i) => out + render(values[i - 1]) + s));

export const lines = (text) => String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
export const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
export const tagList = (text) => String(text || '').split(',').map((t) => t.trim()).filter(Boolean);

export const isSafeUrl = (url) => /^(https?:\/\/|mailto:|tel:|\/(?![/\\])|#)/i.test(url);

export const slugify = (text) => String(text).normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');

export function formatDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// Markdown for posts. HTML typed into a post is shown as text, never run.
const marked = new Marked({
  gfm: true,
  renderer: {
    html: ({ text }) => escape(text),
    heading({ tokens, depth }) {
      const level = Math.min(Math.max(depth, 2), 4);
      return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`;
    },
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      if (!isSafeUrl(href)) return text;
      const outside = /^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : '';
      return `<a href="${escape(href)}"${title ? ` title="${escape(title)}"` : ''}${outside}>${text}</a>`;
    },
    image: ({ href, text }) => (isSafeUrl(href) ? `<img src="${escape(href)}" alt="${escape(text)}" loading="lazy">` : escape(text)),
  },
});
export const markdown = (text) => raw(marked.parse(String(text || '')));
