// Keeps the profile column's real height in --rail-height, so it scrolls to its
// end before it sticks however many skills are listed.
const rail = document.querySelector('.rail');
if (rail) new ResizeObserver(() => rail.style.setProperty('--rail-height', `${rail.offsetHeight}px`)).observe(rail);

// On GitHub Pages there is no server to filter posts or take messages at once.
if ('static' in document.documentElement.dataset) {
  // The free message server sleeps; wake it while the visitor is still typing.
  const dialog = document.querySelector('#message');
  dialog?.addEventListener('toggle', (event) => {
    if (event.newState === 'open') fetch(new URL('/health', dialog.querySelector('form').action), { mode: 'no-cors' }).catch(() => {});
  });

  const search = document.querySelector('.search');
  if (search) {
    const params = new URLSearchParams(location.search);
    const query = (params.get('q') || '').trim();
    const category = params.get('category') || '';
    let shown = 0;
    for (const card of document.querySelectorAll('.post-card')) {
      const match = (!category || card.dataset.category === category) && card.dataset.search.includes(query.toLowerCase());
      if (match) shown++; else card.remove();
    }
    document.querySelector('[data-no-match]').hidden = shown > 0;
    search.elements.q.value = query;
    for (const chip of document.querySelectorAll('.chip')) {
      if ((new URL(chip.href).searchParams.get('category') || '') === category) chip.setAttribute('aria-current', 'true');
      else chip.removeAttribute('aria-current');
    }
    if (category) search.append(Object.assign(document.createElement('input'), { type: 'hidden', name: 'category', value: category }));
  }
}
