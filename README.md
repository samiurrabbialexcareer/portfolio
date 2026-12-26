# Portfolio

Portfolio site with a blog and an admin panel. Node.js, Express and Postgres.

## How it fits together

| Service | Job |
|---|---|
| GitHub Pages | The public site, as plain files. Always fast. |
| Render | The admin panel and the message form. |
| Supabase | The database: all content, messages and uploaded files. |

`.github/workflows/pages.yml` copies the public pages from Render to GitHub Pages: after a code change, when the admin panel asks for it, and every hour.

## Run it on your computer

Needs Node 22.13 or newer.

    npm install
    npm start

Site: http://localhost:3000. Admin: http://localhost:3000/admin.

Without `DATABASE_URL` it uses its own local Postgres in `data/pg`. With `DATABASE_URL` in `.env` it uses Supabase, so **edits made here are then edits to the live site**.

The first start prints a one-time link for creating the admin login. Forgot the password? Stop the site, run `npm run reset-admin`, start it and open the new link. Your content is kept.

## Put it online

1. **Supabase:** create a project, and set `region` in `render.yaml` to the Render region nearest to it. Under Connect, copy the **Session pooler** connection string (Render cannot use the direct one) and put your database password in it.
2. **This computer:** copy `.env.example` to `.env`, set `DATABASE_URL`, stop the site, then run `npm run push-local` to send your content and login to Supabase.
3. **GitHub:** push this folder to a public repository. Under Settings > Pages, set Source to **GitHub Actions**.
4. **Render:** New > Blueprint, pick the repository, and paste `DATABASE_URL` when asked.
5. **GitHub:** under Settings > Secrets and variables > Actions > Variables, add `RENDER_URL` with the address Render gave you. Then run "Publish site" in the Actions tab.
6. **Optional, for publishing right after each save:** create a fine-grained GitHub token for this repository only, with Actions set to read and write. Add it in Render as `GITHUB_TOKEN`.

Never commit `.env` or paste its values anywhere public. If the repository has a different name, change `SITE_URL` and `GITHUB_REPO` in `render.yaml`.

## Where things are

| Path | What it is |
|---|---|
| `src/schema.js` | Every editable field. Add one here and it appears in the database and the admin form; then show it in `src/views.js`. |
| `src/views.js` | Public pages |
| `src/admin.js`, `src/admin-views.js` | Admin panel |
| `src/db.js` | Database |
| `public/` | Styles, scripts, logos, the original resume and photo |
| `src/seed.js` | First-run content. Later changes here have no effect; use the admin panel. |
| `archive/index.html` | The original one-page version |
