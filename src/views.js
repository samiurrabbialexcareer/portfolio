// Public pages: homepage, blog list, blog post.
import { html, raw, lines, paragraphs, tagList, markdown, formatDate, slugify } from './html.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Fraunces:wght@600&family=Overpass:wght@400;500;600&display=swap';

// Icon set, reused through <use href="#i-...">
const sprite = raw(`<svg width="0" height="0" class="sprite" aria-hidden="true" focusable="false">
    <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 7 8.500 6 8.500-6"/></symbol>
    <symbol id="i-file" viewBox="0 0 24 24"><path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7"/></symbol>
    <symbol id="i-phone" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1.500 1.500 0 0 1-1.600 1.500A16 16 0 0 1 3.500 5.600 1.500 1.500 0 0 1 5 4z"/></symbol>
    <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.200 2.800 2.800L16 9.500"/></symbol>
    <symbol id="i-down" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></symbol>
    <symbol id="i-right" viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></symbol>
    <symbol id="i-link" viewBox="0 0 24 24"><path d="M13 5h6v6M19 5l-9 9M17 14v5H5V7h5"/></symbol>
    <symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></symbol>
  </svg>`);

const icon = (name) => html`<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const external = (url) => (/^https?:/i.test(url) ? raw(' target="_blank" rel="noopener"') : '');

// "{count} roles" -> "3 roles", or "1 role"
const withCount = (text, n) => String(text || '').replace(/\{count\}(\s+\p{L}+?)s\b/gu, (_, word) => `${n}${word}${n === 1 ? '' : 's'}`).replaceAll('{count}', n);

const sectionId = (s) => (s.kind === 'custom' ? `section-${slugify(s.title) || s.id}` : s.kind);
export const postUrl = (post) => `/blog/${encodeURIComponent(post.slug)}`;
const categoryColour = (category) => ({ research: 'orange', tool: 'green', project: 'green' })[category.toLowerCase()] || 'blue';

function page({ site, title, description, image, menu, onHome, body, current }) {
  return html`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="${current === 'post' ? 'article' : 'website'}">
  ${image && html`<meta property="og:image" content="${image}">`}
  <meta name="theme-color" content="#FBF9F5">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${FONTS}">
  <link rel="stylesheet" href="/style.css">
  ${(onHome || current === 'blog') && html`<script src="/site.js" defer></script>`}
</head>
<body>

  ${sprite}

  <a class="skip-link" href="#main">Skip to content</a>
  <div class="backdrop" aria-hidden="true"><span class="glow glow--blue"></span><span class="glow glow--green"></span></div>

  <header class="site-header">
    <div class="site-header__inner">
      <nav class="site-nav" aria-label="Primary sections">
        ${!onHome && html`<a href="/">Home</a>`}
        ${menu.map((s) => (s.kind === 'posts'
          ? html`<a href="/blog"${current && raw(' aria-current="page"')}>${s.menu_label}</a>`
          : html`<a href="${onHome ? '' : '/'}#${sectionId(s)}">${s.menu_label}</a>`))}
      </nav>
    </div>
  </header>

  ${body}

</body>
</html>`.toString();
}

/* Homepage ---------------------------------------------------------------- */

function badgeRow(items, reverse) {
  if (!items.length) return '';
  const badges = items.map((b) => html`<li class="tool tool--${b.icon}">${b.title}</li>`);
  // Listed twice so the loop has no gap.
  return html`<div class="tools${reverse && ' tools--reverse'}">
            <ul>${badges}</ul>
            <ul aria-hidden="true">${badges}</ul>
          </div>`;
}

function rail({ site, badges, metrics, skills }) {
  return html`<aside class="rail">
      <section class="card profile" aria-label="Profile overview">
        <div class="profile__cover" role="group" aria-label="Technology and tools">
          ${['1', '2', '3'].map((line) => badgeRow(badges.filter((b) => b.line === line), line === '2'))}
        </div>
        <div class="profile__body">
          <div class="profile__top">
            <span class="avatar"><img class="profile__avatar" src="${site.avatar}" width="300" height="300" alt="Portrait of ${site.name}"></span>
            ${site.status && html`<span class="status">${icon('check')}${site.status}</span>`}
          </div>
          <div class="profile__identity">
            <h1>${site.name}</h1>
            <p class="profile__headline">${site.headline}</p>
            <div class="profile__contact">
              ${site.location && html`<p class="profile__place">${icon('pin')}${site.location}</p>`}
              ${site.phone && html`<p class="profile__place"><a href="tel:${site.phone_dial || site.phone}" aria-label="Call ${site.phone}">${icon('phone')}${site.phone}</a></p>`}
            </div>
          </div>
          <div class="profile__actions">
            <button class="btn btn--primary" type="button" popovertarget="message">${icon('mail')}Message</button>
            ${site.resume && html`<a class="btn" href="${site.resume}" target="_blank" rel="noopener">${icon('file')}Resume</a>`}
            ${site.linkedin && html`<a class="btn${!site.github && ' profile__linkedin'}" href="${site.linkedin}" target="_blank" rel="noopener">${icon('link')}LinkedIn</a>`}
            ${site.github && html`<a class="btn${!site.linkedin && ' profile__linkedin'}" href="${site.github}" target="_blank" rel="noopener">${icon('link')}GitHub</a>`}
          </div>
          ${metrics.length > 0 && html`<ul class="metrics">
            ${metrics.map((m) => html`<li><strong class="${m.colour}"><b class="visually-hidden">${m.value}${m.suffix}</b><b class="count" style="--to: ${Math.round(m.value)}" aria-hidden="true">${m.suffix}</b></strong><span>${m.title}</span></li>`)}
          </ul>`}
        </div>
      </section>

      ${skills.length > 0 && html`<section class="card focus" aria-labelledby="focus-heading">
        <header class="focus__head">
          <h2 id="focus-heading">${site.skills_title}</h2>
          <span class="meta">${withCount(site.skills_meta, skills.length)}</span>
        </header>
        <ul class="tags">${skills.map((s, i) => html`<li style="--i: ${i}">${s.title}</li>`)}</ul>
      </section>`}
    </aside>`;
}

const logoMark = (item, plain) => {
  if (item.logo) return html`<span class="logo logo--image" style="--zoom: ${item.logo_zoom || 1}"><img src="${item.logo}" loading="lazy" alt=""></span>`;
  return item.logo_text && html`<span class="logo${plain && ' logo--plain'} ${item.colour}" aria-hidden="true">${item.logo_text}</span>`;
};

const bullets = (text) => lines(text).length > 0 && html`<ul class="bullets">${lines(text).map((l) => html`<li>${l}</li>`)}</ul>`;

const panel = (section, count, content) => html`
      <section class="card panel" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-heading">
        <header class="panel__head">
          <h2 id="${sectionId(section)}-heading">${section.title}</h2>
          ${section.meta && html`<span class="meta">${withCount(section.meta, count)}</span>`}
        </header>
        ${content}
      </section>`;

const grid = (section, cards, after) => html`
      <section class="projects" id="${sectionId(section)}" aria-labelledby="${sectionId(section)}-heading">
        <div class="projects__head">
          <h2 id="${sectionId(section)}-heading">${section.title}</h2>
          ${lines(section.body)[0] && html`<p>${lines(section.body)[0]}</p>`}
        </div>
        <div class="projects__grid">${cards}</div>
        ${after}
      </section>`;

const hasDetails = (p) => Boolean(p.lead || p.insights || p.approach || p.tools);

function projectCard(p) {
  return html`<article class="card project">
            <div class="project__body">
              ${p.kind && html`<span class="meta ${p.colour}">${p.kind}</span>`}
              <h3>${p.title}</h3>
              <p>${p.summary}</p>
            </div>
            <footer class="project__foot">
              <span class="meta">${p.stack}</span>
              ${hasDetails(p)
                ? html`<button class="link" type="button" popovertarget="case-${p.id}" aria-label="View details: ${p.title}">View details${icon('right')}</button>`
                : p.link_url && html`<a class="link" href="${p.link_url}"${external(p.link_url)} aria-label="${p.link_label || 'Open'}: ${p.title}">${p.link_label || 'Open'}${icon('right')}</a>`}
            </footer>
          </article>`;
}

function projectDrawer(p) {
  return html`
  <aside class="drawer" id="case-${p.id}" popover role="dialog" aria-labelledby="case-${p.id}-title">
    <header class="drawer__head">
      <span class="meta ${p.colour}">${p.kind}</span>
      <button class="close" type="button" popovertarget="case-${p.id}" popovertargetaction="hide" aria-label="Close project details">${icon('close')}</button>
    </header>
    <h2 id="case-${p.id}-title">${p.title}</h2>
    ${p.lead && html`<p class="lead">${p.lead}</p>`}
    ${p.insights && html`<div class="impact"><span class="meta blue">Key Insights</span>${bullets(p.insights)}</div>`}
    ${p.approach && html`<div><h3 class="meta">Approach</h3>${paragraphs(p.approach).map((t) => html`<p>${t}</p>`)}</div>`}
    ${p.tools && html`<div><h3 class="meta">Tools</h3><p>${p.tools}</p></div>`}
    <footer class="drawer__foot">
      <button class="btn" type="button" popovertarget="case-${p.id}" popovertargetaction="hide">Close</button>
      ${p.link_url && html`<a class="btn btn--primary" href="${p.link_url}"${external(p.link_url)}>${icon('link')}${p.link_label || 'Open'}</a>`}
    </footer>
  </aside>`;
}

const roles = (items) => html`<div class="roles">
          ${items.map((r) => html`<article class="role">
            ${logoMark(r)}
            <div class="role__body">
              <div class="role__head">
                <h3>${r.title}</h3>
                ${r.dates && html`<span class="meta">${r.dates}</span>`}
              </div>
              ${r.org && html`<p class="blue">${r.org}</p>`}
              ${paragraphs(r.text).map((t) => html`<p>${t}</p>`)}
              ${bullets(r.bullets)}
            </div>
          </article>`)}
        </div>`;

const schools = (items) => html`<div class="schools">
          ${items.map((s) => html`<article class="tile school${s.wide ? ' school--wide' : ''}">
            ${logoMark(s, true)}
            <div>
              ${s.label && html`<span class="meta">${s.label}</span>`}
              <h3>${s.title}</h3>
              ${s.text && html`<p>${s.text}</p>`}
            </div>
          </article>`)}
        </div>`;

function about(site, pillars) {
  const more = paragraphs(site.about_more);
  return html`<div class="prose">
          ${site.about_lead && html`<p class="lead">${site.about_lead}</p>`}
          ${paragraphs(site.about_body).map((t) => html`<p>${t}</p>`)}
          ${more.length > 0 && html`<details class="more">
            <summary>
              <span class="when-closed">Read more</span><span class="when-open">Show less</span>
              ${icon('down')}
            </summary>
            <div class="more__body">${more.map((t) => html`<p>${t}</p>`)}</div>
          </details>`}
        </div>
        ${pillars.length > 0 && html`<div class="pillars">
          ${pillars.map((p) => html`<article class="tile">
            <span class="meta ${p.colour}">${p.label}</span>
            <h3>${p.title}</h3>
            <p>${p.text}</p>
          </article>`)}
        </div>`}`;
}

function postCard(post, heading = 'h3') {
  const tag = raw(heading);
  return html`<article class="card project post-card" data-category="${post.category}" data-search="${[post.title, post.summary, post.tags, post.category].join(' ').toLowerCase()}">
            ${post.cover && html`<img class="post-card__cover" src="${post.cover}" loading="lazy" alt="">`}
            <div class="project__body">
              <span class="meta ${categoryColour(post.category)}">${post.category}</span>
              <${tag} class="post-card__title"><a href="${postUrl(post)}">${post.title}</a></${tag}>
              <p>${post.summary}</p>
            </div>
            <footer class="project__foot">
              <span class="meta">${formatDate(post.published_at)}</span>
              <span class="link" aria-hidden="true">Read${icon('right')}</span>
            </footer>
          </article>`;
}

export function homePage(data) {
  const { site, posts, projects, menu } = data;
  // A section with nothing in it is left out.
  const render = {
    about: (s) => panel(s, data.pillars.length, about(site, data.pillars)),
    projects: (s) => projects.length > 0 && grid(s, projects.map(projectCard)),
    posts: (s) => posts.length > 0 && grid(s, posts.slice(0, 4).map((p) => postCard(p)), html`<a class="link" href="/blog">All posts${icon('right')}</a>`),
    experience: (s) => data.experience.length > 0 && panel(s, data.experience.length, roles(data.experience)),
    leadership: (s) => data.leadership.length > 0 && panel(s, data.leadership.length, roles(data.leadership)),
    education: (s) => data.education.length > 0 && panel(s, data.education.length, schools(data.education)),
    certifications: (s) => data.certifications.length > 0 && panel(s, data.certifications.length, schools(data.certifications)),
    custom: (s) => panel(s, 0, html`<div class="article-body">${markdown(s.body)}</div>`),
  };

  return page({
    site, menu, onHome: true, title: site.seo_title, description: site.seo_description,
    body: html`<main class="layout" id="main">
    ${rail(data)}
    <div class="content">
      ${data.sections.filter((s) => s.visible).map((s) => render[s.kind]?.(s))}
    </div>
  </main>
  ${projects.filter(hasDetails).map(projectDrawer)}
  <div class="modal" id="message" popover role="dialog" aria-labelledby="message-title">
    <header class="drawer__head">
      <h2 id="message-title">Message ${site.name}</h2>
      <button class="close" type="button" popovertarget="message" popovertargetaction="hide" aria-label="Close message dialog">${icon('close')}</button>
    </header>
    ${messageForm(site)}
  </div>`,
  });
}

function messageForm(site, values = {}, homeUrl = '') {
  return html`<form action="/message" method="post">
      <label>Your name<input type="text" name="name" autocomplete="name" required maxlength="100" placeholder="Full name" value="${values.name}"></label>
      <label>Your email<input type="email" name="email" autocomplete="email" required maxlength="200" placeholder="you@company.com" value="${values.email}"></label>
      <label>Note<textarea name="note" rows="4" required maxlength="4000" placeholder="Sharing a Business Analyst opportunity...">${values.note}</textarea></label>
      <label class="visually-hidden" aria-hidden="true">Leave this empty<input type="text" name="website" tabindex="-1" autocomplete="off"></label>
      ${site.email && html`<p class="modal__note">Or email <a href="mailto:${site.email}">${site.email}</a></p>`}
      <div class="modal__actions">
        ${!homeUrl ? html`<button class="btn" type="button" popovertarget="message" popovertargetaction="hide">Cancel</button>` : html`<a class="btn" href="${homeUrl}">Back to the site</a>`}
        <button class="btn btn--primary" type="submit">Send message</button>
      </div>
    </form>`;
}

/* Blog -------------------------------------------------------------------- */

export function blogPage({ site, menu, posts, categories, category, query }) {
  const chip = (label, value) => html`<a class="chip" href="/blog${value && `?category=${encodeURIComponent(value)}`}"${value === category && raw(' aria-current="true"')}>${label}</a>`;
  return page({
    site, menu, current: 'blog', title: `${site.blog_title} — ${site.name}`, description: site.blog_intro,
    body: html`<main class="blog" id="main">
    <header class="blog__head">
      <h1>${site.blog_title}</h1>
      ${site.blog_intro && html`<p class="lead">${site.blog_intro}</p>`}
    </header>
    ${categories.length > 0 && html`<div class="blog__filters">
      <nav class="chips" aria-label="Categories">${chip('All', '')}${categories.map((c) => chip(c, c))}</nav>
      <form class="search" action="/blog" role="search">
        ${category && html`<input type="hidden" name="category" value="${category}">`}
        <input type="search" name="q" value="${query}" placeholder="Search posts" aria-label="Search posts">
        <button class="btn" type="submit">Search</button>
      </form>
    </div>`}
    ${posts.length > 0
      ? html`<div class="projects__grid blog__grid">${posts.map((p) => postCard(p, 'h2'))}</div>
    <p data-no-match hidden>No posts match. <a class="link" href="/blog">Show all posts</a></p>`
      : html`<div class="card panel"><p>${categories.length ? html`No posts match. <a class="link" href="/blog">Show all posts</a>` : 'The first posts are on their way.'}</p></div>`}
  </main>`,
  });
}

export function postPage({ site, menu, post }) {
  const published = post.status === 'published';
  const buttons = [['repo_url', 'View code'], ['demo_url', 'Open live'], ['paper_url', 'Read paper']].filter(([key]) => post[key]);
  return page({
    site, menu, current: 'post', title: `${post.title} — ${site.name}`, description: post.summary, image: post.image,
    body: html`<main class="blog blog--post" id="main">
    ${!published && html`<p class="draft-note"><strong>Draft.</strong> Only you can see this page. <a href="/admin/posts/${post.id}">Edit post</a></p>`}
    <article class="card article">
      <header class="article__head">
        <p class="meta"><a class="${categoryColour(post.category)}" href="/blog?category=${encodeURIComponent(post.category)}">${post.category}</a>${post.published_at && html` · <time datetime="${post.published_at}">${formatDate(post.published_at)}</time>`}</p>
        <h1>${post.title}</h1>
        ${post.summary && html`<p class="lead">${post.summary}</p>`}
        ${buttons.length > 0 && html`<div class="article__links">${buttons.map(([key, label], i) => html`<a class="btn${i === 0 && ' btn--primary'}" href="${post[key]}"${external(post[key])}>${icon(key === 'paper_url' ? 'file' : 'link')}${label}</a>`)}</div>`}
      </header>
      ${post.cover && html`<img class="article__cover" src="${post.cover}" alt="">`}
      <div class="article-body">${markdown(post.body)}</div>
      ${tagList(post.tags).length > 0 && html`<ul class="tags" aria-label="Tags">${tagList(post.tags).map((t) => html`<li>${t}</li>`)}</ul>`}
    </article>
    <aside class="card author" aria-label="About the author">
      <img src="${site.avatar}" width="64" height="64" alt="">
      <div>
        <h2>${site.name}</h2>
        <p>${site.headline}</p>
      </div>
      <a class="btn" href="/">See portfolio</a>
    </aside>
  </main>`,
  });
}

export function notePage({ site, menu, title, text, form, homeUrl }) {
  return page({
    site, menu, title: `${title} — ${site.name}`, description: site.seo_description,
    body: html`<main class="blog blog--post" id="main">
    <div class="card article">
      <h1>${title}</h1>
      <p class="lead">${text}</p>
      ${form ? html`<div class="form-page">${messageForm(site, form, homeUrl)}</div>` : html`<div><a class="btn btn--primary" href="${homeUrl}">Back to the site</a></div>`}
    </div>
  </main>`,
  });
}
