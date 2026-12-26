// The public copy on GitHub Pages is rebuilt by .github/workflows/pages.yml.
// With a token set, saving in the admin panel starts that straight away;
// without one, the workflow's hourly run picks the changes up.
const { GITHUB_REPO: repo, GITHUB_TOKEN: token } = process.env;
export const siteUrl = (process.env.SITE_URL || '').replace(/\/+$/, '');
export const publishing = { hasPages: Boolean(siteUrl), instant: Boolean(repo && token) };

export async function publishNow() {
  if (!publishing.instant) return false;
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/pages.yml/dispatches`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-admin' },
      body: JSON.stringify({ ref: 'main' }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) console.error(`GitHub did not start the publish: ${response.status} ${(await response.text()).slice(0, 200)}`);
    return response.ok;
  } catch (error) {
    console.error('GitHub could not be reached:', error.message);
    return false;
  }
}

// Waits for a pause in editing, so several saves become one publish.
let timer;
export function contentChanged() {
  if (!publishing.instant) return;
  clearTimeout(timer);
  timer = setTimeout(publishNow, 30_000);
}
