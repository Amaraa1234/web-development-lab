// Лаб 11 — DOM-оос хамааралгүй ЦЭВЭР функцүүд (node-д шууд тест хийнэ)

/* ---------- 1. Counter / Set ---------- */

/** Closure: count нь гаднаас харагдахгүй, зөвхөн буцаасан методоор өөрчлөгдөнө. */
export function createCounter(start = 0) {
  let count = start;
  return {
    inc: () => ++count,
    dec: () => --count,
    reset: () => (count = start),
    value: () => count,
  };
}

/** Immutable: оригинал Set-д хүрэхгүй, шинэ Set буцаана. */
export function toggleInSet(set, id) {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/* ---------- 2. Tab ---------- */

/** Индексийг [0, n) мужид "боож" буцаана (сөрөг утгад ч зөв). */
export function wrapIndex(i, n) {
  if (!Number.isInteger(n) || n <= 0) return 0;
  return ((i % n) + n) % n;
}

/** Товчлуураас дараагийн tab-ийн индекс; хамааралгүй товчинд null. */
export function tabIndexFromKey(key, current, count) {
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown': return wrapIndex(current + 1, count);
    case 'ArrowLeft':
    case 'ArrowUp':   return wrapIndex(current - 1, count);
    case 'Home':      return 0;
    case 'End':       return count > 0 ? count - 1 : 0;
    default:          return null;
  }
}

/** Ангиллаар шүүнэ ('all' = бүгд). Үргэлж шинэ массив буцаана. */
export function filterByTab(items, tab) {
  return tab === 'all' ? [...items] : items.filter((it) => it.category === tab);
}

/* ---------- 3. Lightbox ---------- */

export function stepIndex(i, delta, n) {
  return wrapIndex(i + delta, n);
}

export function captionText(item, i, n) {
  if (!item) return '';
  return `${i + 1} / ${n} — ${item.title} (${item.place})`;
}

/* ---------- 4. Аюулгүй байдал / тусламж ---------- */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** HTML-д орох хэрэглэгчийн текстийг цэвэрлэнэ. */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESC[ch]);
}

/** Сүүлийн дуудлагаас хойш `wait` мс өнгөрөхөд л fn-ийг ажиллуулна. */
export function debounce(fn, wait = 250) {
  let timer = null;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}
