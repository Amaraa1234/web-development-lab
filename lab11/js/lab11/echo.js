import { escapeHtml, debounce } from './pure.js';

/*
 * ⚠ ЗАСВАРЫН ӨМНӨХ (эмзэг) хувилбар — XSS:
 *
 *   output.innerHTML = 'Хайлт: ' + input.value;          // ← хэрэглэгчийн текст HTML болж задарна
 *   output.innerHTML = 'Хайлт: ' + location.search;      // ← URL (?q=<img onerror=...>) хүртэл
 *
 * Жишээ: <img src=x onerror=alert(document.cookie)> гэж бичихэд скрипт ажиллана.
 *
 * ✔ ЗАСВАР: (1) хэрэглэгчийн утгыг escapeHtml-ээр дамжуулна,
 *            (2) боломжтой бол innerHTML биш textContent ашиглана,
 *            (3) debounce-оор хэт олон дахин render хийхээс сэргийлнэ.
 */
export function initEcho({ input, output, list, items }) {
  function render() {
    const q = input.value.trim();

    // Эхний мөр: escape хийсэн утгыг <mark>-д суулгана
    output.innerHTML = q
      ? `Хайлт: <mark>${escapeHtml(q)}</mark>`
      : 'Хайх үгээ бичнэ үү.';

    const needle = q.toLowerCase();
    const hits = needle
      ? items.filter((p) => `${p.title} ${p.place}`.toLowerCase().includes(needle))
      : [];

    // Өгөгдөл (гарчиг, газар) ч гэсэн escape хийнэ
    list.innerHTML = hits
      .map((p) => `<li><strong>${escapeHtml(p.title)}</strong> — ${escapeHtml(p.place)}</li>`)
      .join('');

    if (q) {
      output.insertAdjacentText('beforeend', ` · ${hits.length} үр дүн`); // текст → аюулгүй
    }
  }

  input.addEventListener('input', debounce(render, 250));

  // ?q=... параметрийг мөн аюулгүй уншина
  const fromUrl = new URLSearchParams(location.search).get('q');
  if (fromUrl) input.value = fromUrl;
  render();
}
