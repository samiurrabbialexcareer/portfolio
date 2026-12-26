// Small helpers for the admin forms: uploads, the post editor, confirmations.

async function upload(file) {
  const response = await fetch(`/admin/upload?name=${encodeURIComponent(file.name)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'The upload did not work. Please try again.');
  return result.url;
}

// Runs an upload when a file is picked, showing progress on the button.
function onPick(input, done) {
  input.addEventListener('change', async () => {
    const [file] = input.files;
    if (!file) return;
    const label = input.closest('label').firstChild;
    const text = label.textContent;
    label.textContent = 'Uploading…';
    try { done(await upload(file), file); } catch (error) { alert(error.message); }
    label.textContent = text;
    input.value = '';
  });
}

const changed = (element) => element.dispatchEvent(new Event('input', { bubbles: true }));

for (const box of document.querySelectorAll('[data-upload]')) {
  const field = box.querySelector('input[type=text]');
  const preview = box.querySelector('img');
  if (preview) field.addEventListener('input', () => { preview.hidden = !field.value; preview.src = field.value || 'data:,'; });
  onPick(box.querySelector('input[type=file]'), (url) => { field.value = url; changed(field); });
}

const pageUpload = document.querySelector('[data-upload-page]');
if (pageUpload) onPick(pageUpload, () => location.reload());

for (const editor of document.querySelectorAll('[data-editor]')) {
  const area = editor.querySelector('textarea');
  const preview = editor.querySelector('.editor__preview');
  const toggle = editor.querySelector('[data-preview]');

  const insert = (before, after, ownLine) => {
    area.focus();
    let { selectionStart: start, selectionEnd: end } = area;
    const selected = area.value.slice(start, end);
    const lead = ownLine && start > 0 && area.value[start - 1] !== '\n' ? '\n' : '';
    // execCommand keeps Ctrl+Z working, unlike setting the value.
    if (!document.execCommand('insertText', false, lead + before + selected + after)) {
      area.setRangeText(lead + before + selected + after, start, end);
      changed(area);
    }
    start += lead.length + before.length;
    area.setSelectionRange(start, start + selected.length);
  };

  for (const button of editor.querySelectorAll('[data-wrap]')) {
    button.addEventListener('click', () => {
      const [before, after] = button.dataset.wrap.split('|');
      insert(before, after, 'line' in button.dataset || before.includes('\n'));
    });
  }

  onPick(editor.querySelector('input[type=file]'), (url, file) => {
    insert(`![${file.name.replace(/\.[^.]*$/, '').replace(/[[\]]/g, '')}](${url})`, '', true);
  });

  toggle.addEventListener('click', async () => {
    const show = preview.hidden;
    if (show) {
      const response = await fetch('/admin/preview', { method: 'POST', body: new URLSearchParams({ text: area.value }) });
      if (!response.ok || response.redirected) { alert('The preview did not load. Check that you are still signed in.'); return; }
      preview.innerHTML = await response.text(); // built and escaped by the server
    }
    preview.hidden = !show;
    area.hidden = show;
    toggle.setAttribute('aria-pressed', show);
    toggle.textContent = show ? 'Write' : 'Preview';
    for (const other of editor.querySelectorAll('[data-wrap], input')) other.disabled = show;
  });
}

for (const form of document.querySelectorAll('[data-confirm]')) {
  form.addEventListener('submit', (event) => { if (!confirm(form.dataset.confirm)) event.preventDefault(); });
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    await navigator.clipboard.writeText(button.dataset.copy);
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = 'Copy link'; }, 1500);
  });
}

// Warn before leaving a form with changes that were not saved.
let leaving = false;
for (const form of document.querySelectorAll('[data-guard]')) {
  form.addEventListener('input', () => { form.dataset.dirty = ''; });
  form.addEventListener('submit', () => { leaving = true; });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 's') { event.preventDefault(); form.requestSubmit(); }
  });
}
addEventListener('beforeunload', (event) => {
  if (!leaving && document.querySelector('[data-guard][data-dirty]')) event.preventDefault();
});

// On a phone the menu starts closed.
if (matchMedia('(max-width: 52em)').matches) document.querySelector('.side')?.removeAttribute('open');
