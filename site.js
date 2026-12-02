// Anisched's site, the parts both pages share: the language switch (the same
// key as the MYOUN home and Anicel's site, so one choice carries across the
// origin) and the builds, read from the app repository's GitHub releases.
(function () {
  const LANGS = ['ja', 'ko', 'en', 'fr', 'zhHans'];
  const KEY = 'anicel-lang';
  const tagOf = (lang) => (lang === 'zhHans' ? 'zh-Hans' : lang);

  const buttons = document.querySelectorAll('[data-set-lang]');
  const apply = (lang) => {
    document.documentElement.lang = tagOf(lang);
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    try { localStorage.setItem(KEY, lang); } catch (_) {}
  };
  buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.setLang)));
  let first = 'ja';
  try {
    const saved = localStorage.getItem(KEY);
    const reader = navigator.language || '';
    if (saved && LANGS.includes(saved)) first = saved;
    else if (reader.startsWith('ko')) first = 'ko';
    else if (reader.startsWith('fr')) first = 'fr';
    else if (reader.startsWith('zh')) first = 'zhHans';
    else if (!reader.startsWith('ja')) first = 'en';
  } catch (_) {}
  apply(first);

  // The app repository's releases: one per build, tag build-<n>, its notes a
  // "## <language>" section each (release/whats_new.md in the app repository).
  const API = 'https://api.github.com/repos/myoun99/anisched/releases';
  const getJson = (url) => fetch(url, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const latest = () => getJson(`${API}/latest`);
  const all = () => getJson(`${API}?per_page=30`);

  const number = (rel) => (rel.tag_name || '').replace(/^build-/, '');
  const DATE = { ja: 'ja-JP', ko: 'ko-KR', en: 'en-GB', fr: 'fr-FR', zhHans: 'zh-Hans-CN' };
  const BUILD = { ja: '現在のビルド', ko: '지금 빌드', en: 'Current build', fr: 'Build actuel', zhHans: '当前版本' };
  const day = (rel, l) => new Date(rel.published_at).toLocaleDateString(DATE[l], { year: 'numeric', month: 'long', day: 'numeric' });
  const buildLine = (rel) => LANGS.map((l) => `<span data-lang="${l}">${BUILD[l]} ${number(rel)} · ${day(rel, l)}</span>`).join('');

  const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inline = (s) => escape(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // "- " bullets and paragraphs, nothing more.
  const render = (md) => {
    let html = '', list = false;
    for (const raw of md.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith('- ')) { if (!list) { html += '<ul>'; list = true; } html += `<li>${inline(line.slice(2))}</li>`; }
      else { if (list) { html += '</ul>'; list = false; } html += `<p>${inline(line)}</p>`; }
    }
    return html + (list ? '</ul>' : '');
  };
  // A release's notes, one block per language ("## ja" … "## zhHans").
  const notes = (rel) => {
    const parts = {};
    let at = null;
    for (const line of (rel.body || '').replace(/\r\n/g, '\n').split('\n')) {
      const head = line.match(/^##\s+(ja|ko|en|fr|zhHans)\s*$/);
      if (head) { at = head[1]; parts[at] = ''; continue; }
      if (at) parts[at] += line + '\n';
    }
    return LANGS.map((l) => (parts[l] && parts[l].trim() ? `<div data-lang="${l}">${render(parts[l])}</div>` : '')).join('');
  };

  window.AnischedSite = { LANGS, latest, all, number, day, buildLine, notes };
})();
