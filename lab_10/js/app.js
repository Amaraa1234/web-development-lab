// Даалгавар 4: хуудас. Хамаарал: validators.js, form.js (classic script) -> attachValidation, showStatus
import { FeaturedAlbum } from './album.js';
import { searchTitle, byPlace, sortByLikes, sortByDate, uniquePlaces, totalLikes } from './photoTools.js';

const KEY = 'lab10-album';
const fallback = id => `https://picsum.photos/seed/${id}/300/200`;

const MAX_FILE_MB = 5;

// Файлыг жижигрүүлж (хамгийн урт тал 600px) data URL болгоно. localStorage дүүрэхээс сэргийлнэ.
const readImage = (file, maxSize = 600) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, maxSize / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    resolve(canvas.toDataURL('image/jpeg', 0.8));
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('read')); };
  img.src = url;
});

const seed = [
  { id: 1, title: 'Hackathon 2026', place: 'IT Төв', date: '2026-10-15', likes: 2, tags: ['code'] },
  { id: 2, title: 'Акустик Намар', place: 'Оюутны заал', date: '2026-10-20', likes: 4, tags: ['music'] },
  { id: 3, title: 'IELTS Seminar', place: 'Эрдмийн өрөө', date: '2026-10-25', likes: 1, tags: ['study'] },
  { id: 4, title: 'Спортын өдөр', place: 'Оюутны заал', date: '2026-09-30', likes: 0, tags: [] },
];
const load = () => {
  try { const s = localStorage.getItem(KEY); return s ? FeaturedAlbum.from(s) : new FeaturedAlbum(seed); }
  catch { return new FeaturedAlbum(seed); }
};
let album = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(album)); } catch { /* private mode */ } };

const $ = id => document.getElementById(id);
const listEl = $('photoList'), qEl = $('searchInput'), placeEl = $('placeFilter'),
      sortEl = $('sortSelect'), featEl = $('onlyFeatured');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---- БЭЛЭН makeCard, renderCards (өөрчлөхгүй) ---- */
const makeCard = p => `
  <article class="card photo-card ${album.isFeatured(p.id) ? 'featured' : ''}">
    <img class="photo-thumb" src="${esc(p.src || fallback(p.id))}" alt="${esc(p.title)}" loading="lazy"
         onerror="this.onerror=null;this.src='${fallback(p.id)}'">
    <h4>${album.isFeatured(p.id) ? '⭐ ' : ''}${esc(p.title)}</h4>
    <p class="event-location">📍 ${esc(p.place)} · ${esc(p.date)}</p>
    <button type="button" class="btn btn-primary btn-like" data-id="${p.id}" aria-label="Like: ${esc(p.title)}">❤ ${p.likes}</button>
  </article>`;
const renderCards = list => {
  listEl.innerHTML = list.length ? list.map(makeCard).join('') : '<p class="widget-desc">Зураг олдсонгүй.</p>';
  renderStats();
};

/* ---- currentList(): хайлт + газар + онцлох + эрэмбэ ---- */
const currentList = () => {
  let list = searchTitle(album.photos, qEl.value);
  if (placeEl.value !== 'all') list = byPlace(list, placeEl.value);
  if (featEl.checked) list = list.filter(p => album.isFeatured(p.id));
  if (sortEl.value === 'likes') list = sortByLikes(list);
  else if (sortEl.value === 'date') list = sortByDate(list);
  return list;
};

function renderStats() {
  const all = album.photos;
  $('statPhotos').textContent = album.size;
  $('statLikes').textContent = totalLikes(all);
  $('statFeatured').textContent = album.featured.length;
}
function refreshPlaces() {
  const cur = placeEl.value;
  placeEl.innerHTML = '<option value="all">Бүх газар</option>' +
    uniquePlaces(album.photos).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
  placeEl.value = [...placeEl.options].some(o => o.value === cur) ? cur : 'all';
}
const refresh = () => { refreshPlaces(); renderCards(currentList()); };

/* ---- Like товчны listener (event delegation) ---- */
listEl.addEventListener('click', e => {
  const btn = e.target.closest('.btn-like');
  if (!btn) return;
  album.like(Number(btn.dataset.id));
  save();
  renderCards(currentList());   // онцлох өөрчлөгдөж болох тул жагсаалтыг дахин зурна
});

/* ---- Шүүлтүүрийн listener ---- */
qEl.addEventListener('input', () => renderCards(currentList()));
[placeEl, sortEl, featEl].forEach(el => el.addEventListener('change', () => renderCards(currentList())));

/* ---- Нэмэх form: Лаб 9-ийн attachValidation + validator-ууд ---- */
/* ---- Нэмэх form: Лаб 9-ийн attachValidation + validator-ууд + файл сонгох ---- */
attachValidation(
  $('photoForm'),
  { pTitle: validatePhotoTitle, pPlace: validatePlace, pDate: validateDate },
  async values => {
    const fileEl = $('pFile'), errEl = $('pFile-error');
    const file = fileEl.files[0];
    let src = '';
    errEl.textContent = '';

    if (file) {
      if (!file.type.startsWith('image/')) { errEl.textContent = 'Зөвхөн зургийн файл сонгоно уу.'; return; }
      if (file.size > MAX_FILE_MB * 1024 * 1024) { errEl.textContent = `Файл ${MAX_FILE_MB}MB-аас ихгүй байх ёстой.`; return; }
      try { src = await readImage(file); }
      catch { errEl.textContent = 'Зургийг уншиж чадсангүй.'; return; }
    }

    album.add({ title: values.pTitle, place: values.pPlace, date: values.pDate, src });
    save();
    showStatus($('photoStatus'), `«${values.pTitle}» нэмэгдлээ.`, 'success');
    $('photoForm').reset();
    refresh();
  }
);
$('photoForm').addEventListener('reset', () => { $('pFile-error').textContent = ''; });

$('resetAlbum').addEventListener('click', () => {
  album = new FeaturedAlbum(seed);
  save(); refresh();
});

refresh();
