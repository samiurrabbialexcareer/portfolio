import { html, raw, formatDate } from './html.js';
import { collections, settings } from './schema.js';
import { postUrl } from './views.js';
import { siteUrl } from './publish.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Overpass:wght@400;600&display=swap';

const document = (title, body) => html`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${title} · Admin</title>
  <link rel="stylesheet" href="${FONTS}">
  <link rel="stylesheet" href="/admin.css">
  <script src="/admin.js" defer></script>
</head>
<body>
${body}
</body>
</html>`.toString();

const capital = (text) => text[0].toUpperCase() + text.slice(1);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const notice = (text, kind = 'ok') => text && html`<p class="notice notice--${kind}" role="${kind === 'error' ? 'alert' : 'status'}">${text}</p>`;

/* Sidebar ------------------------------------------------------------------ */

const groups = {};
for (const [name, item] of [...Object.entries(settings), ...Object.entries(collections)]) (groups[item.group] ||= []).push([name, item.label]);
const menu = [['Blog', groups.Blog.reverse()], ['Profile card', groups['Profile card']], ['Homepage', groups.Homepage]];

function layout(locals, current, title, body, actions) {
  const link = (href, label, name, badge) => html`<a href="${href}"${current === name && raw(' aria-current="page"')}>${label}${badge > 0 && html`<span class="count">${badge}</span>`}</a>`;
  return document(title, html`<a class="skip" href="#main">Skip to content</a>
<div class="shell">
  <details class="side" open>
    <summary>Menu</summary>
    <nav aria-label="Admin">
      ${link('/admin', 'Dashboard', 'dashboard')}
      ${link('/admin/messages', 'Messages', 'messages', locals.unread)}
      ${menu.map(([label, items]) => html`<h2>${label}</h2>${items.map(([name, text]) => link(`/admin/${name}`, text, name))}`)}
      <h2>Settings</h2>
      ${link('/admin/files', 'Uploaded files', 'files')}
      ${link('/admin/account', 'Password', 'account')}
      <div class="side__end">
        <a href="${siteUrl || '/'}" target="_blank">Open the site</a>
        <form method="post" action="/admin/logout"><button class="plain">Sign out</button></form>
      </div>
    </nav>
  </details>
  <main id="main">
    <header class="top"><h1>${title}</h1>${actions && html`<div class="row">${actions}</div>`}</header>
    ${body}
  </main>
</div>`);
}

/* Signing in --------------------------------------------------------------- */

const input = (name, label, type, autocomplete, value = '', extra = '') => html`<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" autocomplete="${autocomplete}" value="${value}" required${raw(extra)}></div>`;
const gate = (title, body) => document(title, html`<main class="gate"><h1>${title}</h1>${body}</main>`);

export function setupPage({ code, allowed, username, error }) {
  if (!allowed) {
    return gate('Setup link needed', html`<p>To create the admin login, open the setup link printed in the terminal window or host log where the site is running. It changes each time the site restarts.</p>`);
  }
  return gate('Create your login', html`${notice(error, 'error')}
    <form method="post" action="/admin/setup">
      <input type="hidden" name="code" value="${code}">
      ${input('username', 'Username', 'text', 'username', username)}
      ${input('password', 'Password, 10 characters or more', 'password', 'new-password', '', ' minlength="10"')}
      ${input('repeat', 'Password again', 'password', 'new-password')}
      <button class="btn btn--main">Create login</button>
    </form>`);
}

export function loginPage({ ready, username, error }) {
  if (!ready) return setupPage({ allowed: false });
  return gate('Sign in', html`${notice(error, 'error')}
    <form method="post" action="/admin/login">
      ${input('username', 'Username', 'text', 'username', username)}
      ${input('password', 'Password', 'password', 'current-password')}
      <button class="btn btn--main">Sign in</button>
    </form>`);
}

export const accountPage = (locals, { username, saved, error }) => layout(locals, 'account', 'Password', html`
  ${notice(error, 'error')}${notice(saved && 'Password changed. Other devices have been signed out.')}
  <form class="form" method="post" action="/admin/account">
    <input type="hidden" name="username" autocomplete="username" value="${username}">
    ${input('current', 'Current password', 'password', 'current-password')}
    ${input('password', 'New password, 10 characters or more', 'password', 'new-password', '', ' minlength="10"')}
    ${input('repeat', 'New password again', 'password', 'new-password')}
    <div class="save"><button class="btn btn--main">Change password</button></div>
  </form>`);

/* Dashboard ---------------------------------------------------------------- */

const status = (value) => html`<span class="state state--${value}">${capital(value)}</span>`;

export function dashboard(locals, { posts, messages, counts, publish }) {
  const { hasPages, instant } = locals.publishing;
  const published = posts.filter((p) => p.status === 'published').length;
  const shortcut = (name) => html`<li><a href="/admin/${name}">${(collections[name] || settings[name]).label}</a>${counts[name] !== undefined && html`<span>${counts[name]}</span>`}</li>`;
  return layout(locals, 'dashboard', 'Dashboard', html`
  ${publish === 'started' && notice('Publishing. Your public site updates in about two minutes.')}${publish === 'failed' && notice('GitHub did not accept the publish request. Check GITHUB_TOKEN and GITHUB_REPO in Render; the hourly update still runs.', 'error')}
  ${!published && notice('Recent Works is empty until you publish your first post. Open a draft, set its status to Published and save.', 'info')}
  <div class="columns">
    <section>
      <header class="section-head"><h2>Blog posts</h2><span>${published} published, ${plural(posts.length - published, 'draft')}</span></header>
      ${posts.length ? html`<ul class="lines">${posts.slice(0, 6).map((p) => html`<li><a href="/admin/posts/${p.id}">${p.title}</a>${status(p.status)}</li>`)}</ul>` : html`<p class="empty">No posts yet.</p>`}
    </section>
    <section>
      <header class="section-head"><h2>Messages</h2><span>${locals.unread} unread</span></header>
      ${messages.length ? html`<ul class="lines">${messages.map((m) => html`<li><a href="/admin/messages#m${m.id}">${m.is_read ? m.name : html`<strong>${m.name}</strong>`}</a><span>${formatDate(m.created_at)}</span></li>`)}</ul>` : html`<p class="empty">Messages from your contact form arrive here.</p>`}
    </section>
    <section>
      <header class="section-head"><h2>Homepage</h2></header>
      <ul class="lines">${['about', 'projects', 'experience', 'leadership', 'education', 'certifications', 'sections'].map(shortcut)}</ul>
    </section>
    <section>
      <header class="section-head"><h2>Profile card</h2></header>
      <ul class="lines">${['profile', 'skills', 'metrics', 'badges'].map(shortcut)}</ul>
    </section>
  </div>
  ${hasPages && html`<p class="hint hint--end">${instant ? 'Changes you save reach the public site by themselves in about two minutes.' : 'Changes you save reach the public site within about an hour.'}</p>`}`,
  html`${instant && html`<form method="post" action="/admin/publish"><button class="btn">Publish now</button></form>`}<a class="btn btn--main" href="/admin/posts/new">Write a post</a>`);
}

/* Messages and files ------------------------------------------------------- */

const deleteForm = (action, question, hidden) => html`<form method="post" action="${action}" data-confirm="${question}">${hidden}<button class="btn btn--danger">Delete</button></form>`;

export const messagesPage = (locals, messages) => layout(locals, 'messages', 'Messages', messages.length
  ? html`${messages.map((m) => html`<article class="message${!m.is_read && ' message--new'}" id="m${m.id}">
      <header class="section-head"><h2>${m.name}</h2><span>${formatDate(m.created_at)}</span></header>
      <p><a href="mailto:${m.email}">${m.email}</a></p>
      <p class="message__note">${m.note}</p>
      <div class="row">
        <a class="btn" href="mailto:${m.email}?subject=${encodeURIComponent('Re: your message')}">Reply by email</a>
        <form method="post" action="/admin/messages/${m.id}/read"><input type="hidden" name="read" value="${m.is_read ? 0 : 1}"><button class="btn">Mark as ${m.is_read ? 'unread' : 'read'}</button></form>
        ${deleteForm(`/admin/messages/${m.id}/delete`, `Delete the message from ${m.name}? This cannot be undone.`)}
      </div>
    </article>`)}`
  : html`<p class="empty">No messages yet. When someone uses the Message button on your site, their note arrives here.</p>`);

const isPicture = (name) => /\.(png|jpe?g|gif|webp)$/i.test(name);

export const filesPage = (locals, files) => layout(locals, 'files', 'Uploaded files', html`
  <p class="hint">PNG, JPG, WebP, GIF or PDF, up to 10 MB each.</p>
  ${files.length ? html`<ul class="files">${files.map((f) => html`<li>
    <a class="files__view" href="/uploads/${f.name}" target="_blank">${isPicture(f.name) ? html`<img src="/uploads/${f.name}" loading="lazy" alt="">` : 'PDF'}</a>
    <p class="files__name">${f.name}</p>
    <p class="hint">${Math.max(1, Math.round(f.size / 1024))} KB · ${f.used ? 'In use' : 'Not used'}</p>
    <div class="row">
      <button class="btn" type="button" data-copy="/uploads/${f.name}">Copy link</button>
      ${deleteForm('/admin/files/delete', `${f.used ? 'This file is in use on your site. ' : ''}Delete ${f.name}? This cannot be undone.`, html`<input type="hidden" name="name" value="${f.name}">`)}
    </div>
  </li>`)}</ul>` : html`<p class="empty">No uploads yet. You can also upload from any image field.</p>`}`,
html`<label class="btn btn--main">Upload file<input class="hidden-input" type="file" data-upload-page accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"></label>`);

/* Forms -------------------------------------------------------------------- */

const optionLabels = { db: 'Database', code: 'Code', table: 'Table', chart: 'Chart', branch: 'Git branch', flow: 'Flow' };

function control(f, value, describedBy) {
  const base = raw(`id="f-${f.name}" name="${f.name}"${f.required ? ' required' : ''}${describedBy ? ` aria-describedby="${describedBy}"` : ''}`);
  switch (f.type) {
    case 'textarea': return html`<textarea ${base} rows="4">${raw('\n')}${value}</textarea>`;
    case 'lines': return html`<textarea ${base} rows="5">${raw('\n')}${value}</textarea>`;
    case 'markdown': return html`<div class="editor" data-editor>
        <div class="editor__bar" role="toolbar" aria-label="Formatting">
          <button type="button" data-wrap="## |" data-line>Heading</button>
          <button type="button" data-wrap="**|**">Bold</button>
          <button type="button" data-wrap="_|_">Italic</button>
          <button type="button" data-wrap="- |" data-line>List</button>
          <button type="button" data-wrap="[|](https://)">Link</button>
          <button type="button" data-wrap="${'```\n|\n```'}">Code</button>
          <label class="editor__image">Image<input class="hidden-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>
          <button type="button" data-preview aria-pressed="false">Preview</button>
        </div>
        <textarea ${base} rows="18">${raw('\n')}${value}</textarea>
        <div class="editor__preview" hidden></div>
      </div>`;
    case 'select': return html`<select ${base}>${f.options.map((o) => html`<option value="${o}"${String(value) === o && raw(' selected')}>${optionLabels[o] || capital(o)}</option>`)}</select>`;
    case 'number': return html`<input ${base} type="number" value="${value}" min="${f.min}" max="${f.max}" step="${f.step}">`;
    case 'date': return html`<input ${base} type="date" value="${value}">`;
    case 'image':
    case 'file': return html`<div class="upload" data-upload>
        ${f.type === 'image' && html`<img class="upload__preview" src="${value || 'data:,'}" alt=""${!value && raw(' hidden')}>`}
        <input ${base} type="text" value="${value}" placeholder="Paste a link or upload">
        <label class="btn">Upload<input class="hidden-input" type="file" accept="${f.type === 'image' ? 'image/png,image/jpeg,image/webp,image/gif' : 'application/pdf'}"></label>
      </div>`;
    default: return html`<input ${base} type="text" value="${value}"${f.suggestions && raw(` list="l-${f.name}"`)}>${f.suggestions && html`<datalist id="l-${f.name}">${f.suggestions.map((s) => html`<option value="${s}"></option>`)}</datalist>`}`;
  }
}

function field(f, values, errors = {}) {
  if (f.type === 'internal') return '';
  const value = values[f.name] ?? '';
  const error = errors[f.name];
  if (f.type === 'checkbox') return html`<div class="field field--check"><label><input type="checkbox" name="${f.name}" value="1"${Number(value) === 1 && raw(' checked')}> ${f.label}</label></div>`;
  const describedBy = [error && `e-${f.name}`, f.help && `h-${f.name}`].filter(Boolean).join(' ');
  return html`<div class="field${error && ' field--error'}">
      <label for="f-${f.name}">${f.label}</label>
      ${control(f, value, describedBy)}
      ${error && html`<p class="error" id="e-${f.name}">${error}</p>`}
      ${f.help && html`<p class="hint" id="h-${f.name}">${f.help}</p>`}
    </div>`;
}

const problems = (errors) => errors && notice('Not saved yet. Fix the marked fields and save again.', 'error');

export const settingsPage = (locals, name, values, { errors, saved } = {}) => layout(locals, name, settings[name].label, html`
  ${problems(errors)}${notice(saved && 'Saved.')}
  <form class="form" method="post" action="/admin/${name}" data-guard${errors && raw(' data-dirty')}>
    ${settings[name].fields.map((f) => field(f, values, errors))}
    <div class="save"><button class="btn btn--main">Save</button></div>
  </form>`);

// Fields each section kind really uses.
const sectionFields = {
  about: ['title', 'menu_label', 'meta', 'visible'],
  projects: ['title', 'menu_label', 'body', 'visible'],
  posts: ['title', 'menu_label', 'body', 'visible'],
  custom: ['title', 'menu_label', 'meta', 'body', 'visible'],
};

export function editPage(locals, table, row, values, { errors, saved } = {}) {
  const { singular, fields } = collections[table];
  const used = table === 'sections' ? sectionFields[row?.kind || 'custom'] || sectionFields.about : fields.map((f) => f.name);
  const isPost = table === 'posts';
  const canDelete = row && (table !== 'sections' || row.kind === 'custom');
  return layout(locals, table, row ? `Edit ${singular}` : `New ${singular}`, html`
  <p class="back"><a href="/admin/${table}">Back to ${collections[table].label.toLowerCase()}</a></p>
  ${problems(errors)}${notice(saved && (row.status === 'published' ? 'Saved and published.' : 'Draft saved. Set the status to Published when it is ready.'))}
  <form class="form${isPost && ' form--wide'}" method="post" action="/admin/${table}/${row ? row.id : 'new'}" data-guard${errors && raw(' data-dirty')}>
    ${fields.map((f) => (used.includes(f.name) ? field(f, values, errors)
      // Keep the value of a field this section does not show.
      : f.type !== 'internal' && html`<input type="hidden" name="${f.name}" value="${values[f.name]}">`))}
    <div class="save"><button class="btn btn--main">Save</button><a class="btn" href="/admin/${table}">Cancel</a></div>
  </form>
  ${canDelete && html`<div class="danger">${deleteForm(`/admin/${table}/${row.id}/delete`, `Delete “${row.title}”? This cannot be undone.`)}</div>`}`,
  isPost && row && html`<a class="btn" href="${postUrl(row)}" target="_blank">${row.status === 'published' ? 'View post' : 'View draft'}</a>`);
}

/* Lists -------------------------------------------------------------------- */

function cell(f, row) {
  const value = row[f.name];
  if (f.type === 'checkbox') return value ? 'Yes' : 'Hidden';
  if (f.type === 'date') return formatDate(value);
  if (f.name === 'status') return status(value);
  if (f.type === 'select') return optionLabels[value] || capital(value);
  return value;
}

export function listPage(locals, table, rows, { saved, deleted } = {}) {
  const { label, singular, columns = [], fields, order } = collections[table];
  const shown = columns.map((name) => fields.find((f) => f.name === name));
  const heading = { menu_label: 'Menu', visible: 'Shown', line: 'Row' };
  return layout(locals, table, label, html`
  ${notice(saved && `Saved “${saved.title}”.`)}${notice(deleted && 'Deleted.')}
  ${table === 'sections' && html`<p class="hint">The order here is the order on your homepage. A section with no entries stays hidden until you add one.</p>`}
  ${rows.length ? html`<div class="table-wrap"><table>
    <thead><tr><th>${fields[0].label}</th>${shown.map((f) => html`<th>${heading[f.name] || f.label}</th>`)}${!order && html`<th>Order</th>`}</tr></thead>
    <tbody>${rows.map((row, i) => html`<tr>
      <td><a href="/admin/${table}/${row.id}">${row.title}</a></td>
      ${shown.map((f) => html`<td>${cell(f, row)}</td>`)}
      ${!order && html`<td><form class="order" method="post" action="/admin/${table}/${row.id}/move">
        <button name="to" value="up" aria-label="Move ${row.title} up"${i === 0 && raw(' disabled')}>↑</button>
        <button name="to" value="down" aria-label="Move ${row.title} down"${i === rows.length - 1 && raw(' disabled')}>↓</button>
      </form></td>`}
    </tr>`)}</tbody>
  </table></div>` : html`<p class="empty">Nothing here yet.</p>`}`,
  html`<a class="btn btn--main" href="/admin/${table}/new">Add ${singular}</a>`);
}
