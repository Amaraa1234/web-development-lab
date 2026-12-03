import { PHOTOS, TABS } from './data.js';
import { createCounter, toggleInSet, filterByTab, escapeHtml } from './pure.js';
import { initTabs } from './tabs.js';
import { initLightbox } from './lightbox.js';
import { initEcho } from './echo.js';

const $ = (id) => document.getElementById(id);
const grid = $('l11Grid');
const totalEl = $('l11Total');

let activeTab = 'all';
let liked = new Set();            // immutable — зөвхөн toggleInSet-ээр солигдоно
const totalLikes = createCounter(0);

const visible = () => filterByTab(PHOTOS, activeTab);

function render() {
  // Render-ээс өмнө фокус хаана байсныг тэмдэглэнэ
  const a = document.activeElement;
  const focusKey = a && grid.contains(a) ? { id: a.dataset.id, kind: a.dataset.kind } : null;

  grid.innerHTML = visible().map((p, i) => {
    const on = liked.has(p.id);
    return `
      <li class="l11-item card">
        <button type="button" class="l11-thumb" data-kind="open" data-id="${escapeHtml(p.id)}" data-index="${i}"
                aria-label="${escapeHtml(p.title)} — томоор үзэх">
          <img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.title)}" width="300" height="200" loading="lazy"
               onerror="this.onerror=null;this.src='${escapeHtml(p.fallback)}'">
        </button>
        <p class="l11-title">${escapeHtml(p.title)}</p>
        <p class="l11-place">📍 ${escapeHtml(p.place)}</p>
        <button type="button" class="btn ${on ? 'btn-success' : 'btn-secondary'} l11-like"
                data-kind="like" data-id="${escapeHtml(p.id)}" aria-pressed="${on}">
          ${on ? '❤️ Like хийсэн' : '🤍 Like'}
        </button>
      </li>`;
  }).join('') || '<li class="l11-empty">Энэ ангилалд зураг алга.</li>';

  totalEl.textContent = String(totalLikes.value());

  // Render-ийн дараа фокусыг буцаана
  if (focusKey) {
    grid.querySelector(`[data-kind="${focusKey.kind}"][data-id="${CSS.escape(focusKey.id)}"]`)?.focus();
  }
}

const lightbox = initLightbox({
  dialog: $('l11Dialog'), img: $('l11Img'), caption: $('l11Caption'),
  prevBtn: $('l11Prev'), nextBtn: $('l11Next'), closeBtn: $('l11Close'),
  getItems: visible,
});

grid.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-kind]');
  if (!btn) return;
  if (btn.dataset.kind === 'like') {
    const wasLiked = liked.has(btn.dataset.id);
    liked = toggleInSet(liked, btn.dataset.id);
    wasLiked ? totalLikes.dec() : totalLikes.inc();
    render();
  } else {
    lightbox.open(Number(btn.dataset.index), btn);
  }
});

initTabs({
  tablist: $('l11Tabs'), panel: $('l11Panel'), tabs: TABS,
  onChange: (tabId) => { activeTab = tabId; render(); },
});

initEcho({ input: $('echoInput'), output: $('echoOut'), list: $('echoList'), items: PHOTOS });
