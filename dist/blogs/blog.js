// Copy, share and small conveniences for blog posts. Pages stay readable without it.
const labels = document.body.dataset;
const status = document.querySelector('#copy-status');

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
}

function flash(button, message, ok = true) {
  const label = button.querySelector('span') ?? button;
  if (!button.dataset.label) button.dataset.label = label.textContent;
  label.textContent = message;
  button.classList.toggle('is-copied', ok);
  if (status) status.textContent = message;
  clearTimeout(button.resetTimer);
  button.resetTimer = setTimeout(() => {
    label.textContent = button.dataset.label;
    button.classList.remove('is-copied');
  }, 1800);
}

const linesIn = scope => [...scope.querySelectorAll('.alias-code')].map(code => code.textContent.trim());

function textFor(button) {
  if (button.dataset.copy) return button.dataset.copy;
  if ('copyRow' in button.dataset) return linesIn(button.closest('.alias-row')).join('\n');
  if ('copyGroup' in button.dataset) return linesIn(button.closest('[data-group]')).join('\n');
  if ('copyAll' in button.dataset) return [...document.querySelectorAll('[data-group]')].map(group => linesIn(group).join('\n')).join('\n\n');
  return '';
}

for (const button of document.querySelectorAll('.copy-btn, [data-copy-all]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    const ok = await copyText(`${textFor(button)}\n`);
    flash(button, ok ? labels.copied : labels.copyFailed, ok);
  });
}

for (const button of document.querySelectorAll('[data-share]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    if (navigator.share) {
      try { await navigator.share({ title: button.dataset.shareTitle, url }); } catch { /* cancelled */ }
      return;
    }
    if (await copyText(url)) flash(button, labels.linkCopied);
  });
}

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();
