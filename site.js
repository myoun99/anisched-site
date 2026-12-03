// Anisched's site, the parts both pages share: the language switch (the same
// key as the MYOUN home and Anicel's site, so one choice carries across the
// origin) and the builds, read from the app repository's GitHub releases.
(function () {
  const LANGS = ['ja', 'ko', 'en', 'fr', 'zhHans'];
  const KEY = 'anicel-lang';
  const tagOf = (lang) => (lang === 'zhHans' ? 'zh-Hans' : lang);

  // The head and foot of every page, written once here (the pages carry an
  // empty <header data-site-head> and <footer data-site-foot>).
  const WORDS = {
    guide: { ja: '使い方', ko: '사용법', en: 'Guide', fr: 'Guide', zhHans: '使用说明' },
    updates: { ja: '更新履歴', ko: '업데이트 내역', en: 'Updates', fr: 'Mises à jour', zhHans: '更新记录' },
    privacy: { ja: 'プライバシーポリシー', ko: '개인정보처리방침', en: 'Privacy', fr: 'Confidentialité', zhHans: '隐私政策' },
    home: { ja: 'ホーム', ko: '홈', en: 'Home', fr: 'Accueil', zhHans: '首页' },
  };
  const say = (w) => LANGS.map((l) => `<span data-lang="${l}">${WORDS[w][l]}</span>`).join('');
  const NAMES = { ja: '日本語', ko: '한국어', en: 'EN', fr: 'FR', zhHans: '中文' };
  const head = document.querySelector('[data-site-head]');
  if (head) {
    head.className = 'site-head';
    head.innerHTML =
      '<div class="brand"><a class="maker" href="/">MYOUN</a><a class="wordmark" href="./">Anisched</a></div>' +
      `<nav class="site-nav"><a href="guide/">${say('guide')}</a><a href="updates.html">${say('updates')}</a></nav>` +
      '<div class="lang-switch" role="group" aria-label="Language">' +
      LANGS.map((l) => `<button type="button" data-set-lang="${l}" aria-pressed="false">${NAMES[l]}</button>`).join('') +
      '</div>';
  }
  const foot = document.querySelector('[data-site-foot]');
  if (foot) {
    foot.className = 'site-foot';
    foot.innerHTML = '<p style="margin:0">© MYOUN</p>' +
      `<nav><a href="./">${say('home')}</a><a href="guide/">${say('guide')}</a><a href="updates.html">${say('updates')}</a><a href="privacy.html">${say('privacy')}</a></nav>`;
  }

  const buttons = document.querySelectorAll('[data-set-lang]');
  const apply = (lang) => {
    document.documentElement.lang = tagOf(lang);
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    document.querySelectorAll('img[data-shot]').forEach((img) => {
      img.src = `shots/${lang}/${img.dataset.shot}.webp`;
      img.alt = img.closest('figure').querySelector(`[data-lang="${lang}"]`).textContent;
    });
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

  // A step of the row of screens per press, as a swipe would.
  const track = document.querySelector('.shots-track');
  document.querySelectorAll('[data-shots]').forEach((b) => b.addEventListener('click', () => {
    const step = track.querySelector('.shot').getBoundingClientRect().width + 16;
    track.scrollBy({ left: Number(b.dataset.shots) * step, behavior: 'smooth' });
  }));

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
