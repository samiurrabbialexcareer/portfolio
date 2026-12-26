// Everything that can be edited is described here. The database tables, the
// admin forms and the validation are all built from these lists, so adding a
// field below is enough to get a column and a form input for it.

const colour = { name: 'colour', label: 'Colour', type: 'select', options: ['blue', 'green', 'orange'], default: 'blue' };

const logo = [
  { name: 'logo', label: 'Logo', type: 'image', help: 'Leave empty to show the short text instead.' },
  { name: 'logo_text', label: 'Short text', type: 'text', max: 5, help: 'Two or three letters, used when there is no logo.' },
  { name: 'logo_zoom', label: 'Logo zoom', type: 'number', default: 1, min: 0.5, max: 2, step: 0.01, help: 'Above 1 crops the empty margin around a logo, below 1 shrinks it.' },
  colour,
];

const role = [
  { name: 'title', label: 'Role', type: 'text', required: true },
  { name: 'org', label: 'Organisation', type: 'text' },
  { name: 'dates', label: 'Dates', type: 'text', help: 'For example: Aug 2026 – Oct 2026' },
  { name: 'text', label: 'Description', type: 'textarea' },
  { name: 'bullets', label: 'Bullet points', type: 'lines', help: 'One per line.' },
  ...logo,
];

const school = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  { name: 'label', label: 'Small label', type: 'text', help: 'Shown above the title, such as the dates or the provider.' },
  { name: 'text', label: 'Details', type: 'text' },
  { name: 'wide', label: 'Use the full width', type: 'checkbox' },
  ...logo,
];

export const collections = {
  posts: {
    label: 'Blog posts', singular: 'post', group: 'Blog',
    order: "CASE status WHEN 'draft' THEN 0 ELSE 1 END, published_at DESC, id DESC",
    columns: ['category', 'status', 'published_at'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'text', required: true, default: 'Article', suggestions: ['Research', 'Tool', 'Project', 'Article'], help: 'Visitors can filter by this. Pick one or type a new one.' },
      { name: 'summary', label: 'Summary', type: 'textarea', max: 400, help: 'One or two sentences for the card and for search engines.' },
      { name: 'body', label: 'Content', type: 'markdown' },
      { name: 'cover', label: 'Cover image', type: 'image' },
      { name: 'tags', label: 'Tags', type: 'text', help: 'Separate with commas: Python, NLP, Power BI' },
      { name: 'repo_url', label: 'Code link', type: 'url', help: 'GitHub repository.' },
      { name: 'demo_url', label: 'Live link', type: 'url', help: 'Where people can try the tool.' },
      { name: 'paper_url', label: 'Paper or PDF link', type: 'file' },
      { name: 'slug', label: 'Web address', type: 'text', help: 'The end of the link. Leave empty to make it from the title.' },
      { name: 'published_at', label: 'Date', type: 'date', help: 'Leave empty to use the day you publish.' },
      { name: 'status', label: 'Status', type: 'select', options: ['draft', 'published'], default: 'draft', help: 'Only you can see drafts.' },
    ],
  },
  projects: {
    label: 'Projects', singular: 'project', group: 'Homepage', columns: ['kind'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'kind', label: 'Type', type: 'text', help: 'For example: Research' },
      colour,
      { name: 'summary', label: 'Summary', type: 'textarea' },
      { name: 'stack', label: 'Footer note', type: 'text', help: 'For example: MySQL · Python' },
      { name: 'lead', label: 'Details: introduction', type: 'textarea', help: 'Fill in any “Details” field and the card gets a “View details” button.' },
      { name: 'insights', label: 'Details: key insights', type: 'lines', help: 'One per line.' },
      { name: 'approach', label: 'Details: approach', type: 'textarea' },
      { name: 'tools', label: 'Details: tools', type: 'text' },
      { name: 'link_url', label: 'Link', type: 'url', help: 'A GitHub repository, or a blog post on this site such as /blog/my-post' },
      { name: 'link_label', label: 'Link text', type: 'text', default: 'View on GitHub' },
    ],
  },
  experience: { label: 'Experience', singular: 'role', group: 'Homepage', columns: ['org', 'dates'], fields: role },
  leadership: { label: 'Leadership', singular: 'role', group: 'Homepage', columns: ['org'], fields: role },
  education: { label: 'Education', singular: 'entry', group: 'Homepage', columns: ['label'], fields: school },
  certifications: { label: 'Certifications', singular: 'certification', group: 'Homepage', columns: ['label'], fields: school },
  pillars: {
    label: 'About tiles', singular: 'tile', group: 'Homepage', columns: ['label'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'label', label: 'Small label', type: 'text', help: 'For example: 01 · Analysis' },
      { name: 'text', label: 'Text', type: 'textarea' },
      colour,
    ],
  },
  skills: {
    label: 'Skills', singular: 'skill', group: 'Profile card',
    fields: [{ name: 'title', label: 'Skill', type: 'text', required: true }],
  },
  metrics: {
    label: 'Numbers', singular: 'number', group: 'Profile card', columns: ['value'],
    fields: [
      { name: 'title', label: 'Label', type: 'text', required: true, help: 'For example: Members Led' },
      { name: 'value', label: 'Number', type: 'number', default: 1, min: 0, max: 1000000, step: 1 },
      { name: 'suffix', label: 'After the number', type: 'text', max: 3, help: 'For example: +' },
      { ...colour, options: ['blue', 'green', 'orange', 'black'] },
    ],
  },
  badges: {
    label: 'Moving badges', singular: 'badge', group: 'Profile card', columns: ['line', 'icon'],
    fields: [
      { name: 'title', label: 'Name', type: 'text', required: true },
      { name: 'line', label: 'Row', type: 'select', options: ['1', '2', '3'], default: '1' },
      { name: 'icon', label: 'Icon', type: 'select', options: ['db', 'code', 'table', 'chart', 'branch', 'flow'], default: 'code' },
    ],
  },
  sections: {
    label: 'Sections & menu', singular: 'section', group: 'Homepage', columns: ['menu_label', 'visible'],
    fields: [
      { name: 'title', label: 'Heading', type: 'text', required: true },
      { name: 'menu_label', label: 'Menu name', type: 'text', max: 20, help: 'Leave empty to keep this section out of the top menu.' },
      { name: 'meta', label: 'Small text beside the heading', type: 'text', help: 'Write {count} to show how many entries there are.' },
      { name: 'body', label: 'Text', type: 'markdown', help: 'The content of a section you add yourself. Under Projects and Blog, the first line is the introduction.' },
      { name: 'visible', label: 'Show on the homepage', type: 'checkbox', default: 1 },
      { name: 'kind', type: 'internal', default: 'custom' },
    ],
  },
};

// Single values, grouped into admin pages.
export const settings = {
  profile: {
    label: 'Profile', group: 'Profile card',
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'headline', label: 'Headline', type: 'text' },
      { name: 'status', label: 'Availability', type: 'text', help: 'The small badge beside your photo. Leave empty to hide it.' },
      { name: 'avatar', label: 'Photo', type: 'image' },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'phone', label: 'Phone, as shown', type: 'text', help: 'Leave empty to hide it.' },
      { name: 'phone_dial', label: 'Phone, with country code', type: 'text', help: 'Dialled when someone taps the number: +8801…' },
      { name: 'email', label: 'Email', type: 'text' },
      { name: 'resume', label: 'Resume', type: 'file', help: 'PDF. Uploading a new one replaces the link.' },
      { name: 'linkedin', label: 'LinkedIn', type: 'url' },
      { name: 'github', label: 'GitHub', type: 'url' },
      { name: 'skills_title', label: 'Skills heading', type: 'text' },
      { name: 'skills_meta', label: 'Skills small text', type: 'text', help: '{count} is replaced by the number of skills.' },
    ],
  },
  about: {
    label: 'About text', group: 'Homepage',
    fields: [
      { name: 'about_lead', label: 'Opening paragraph', type: 'textarea' },
      { name: 'about_body', label: 'Main text', type: 'textarea', help: 'Leave an empty line between paragraphs.' },
      { name: 'about_more', label: 'Behind “Read more”', type: 'textarea', help: 'Leave empty to remove the button.' },
    ],
  },
  site: {
    label: 'Blog page & search', group: 'Blog',
    fields: [
      { name: 'blog_title', label: 'Blog page heading', type: 'text', required: true },
      { name: 'blog_intro', label: 'Blog page introduction', type: 'textarea' },
      { name: 'seo_title', label: 'Browser tab title', type: 'text', required: true },
      { name: 'seo_description', label: 'Search engine description', type: 'textarea', max: 300 },
    ],
  },
};
