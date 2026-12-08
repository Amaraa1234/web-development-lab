/* WATER — шүүлтүүр солих, засвар үйлчилгээний удирдлагын систем */
'use strict';
const KEY = 'water_app_v1';
const DAY = 864e5;
const CATS = ['Ус гоожиж байна','Усны урсгал удааширсан','Шүүлтүүрээс дуу гарч байна','Амт/үнэр өөрчлөгдсөн','Бусад / Сэтгэгдэл'];
const STAT = ['Шинэ','Засварлаж байна','Шийдвэрлэсэн'];
let state, ui = { filter: 'all', q: '', open: {} };

/* ---------- Огноо ---------- */
const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const iso = d => { const z = new Date(d.getTime() - d.getTimezoneOffset()*6e4); return z.toISOString().slice(0,10); };
const off = n => iso(new Date(today().getTime() + n*DAY));
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const daysTo = s => Math.round((parse(s) - today()) / DAY);
const nextDue = d => iso(new Date(parse(d.last).getTime() + d.interval*DAY));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2,5);
const nowStr = () => { const d = new Date(); return iso(d) + ' ' + String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };

/* ---------- Анхны өгөгдөл ---------- */
function seed() {
  // Дуусах хугацаа/сэлгэлтийг өнөөдрөөс тооцсон тул үргэлж бодитой харагдана
  const D = (id, name, interval, ago) => ({ id, name, interval, last: off(-ago) });
  return {
    session: null,
    orgs: [
      { id: 'o1', name: 'Мөнх Тэнгэр ХХК', contact: '99112233', start: off(-200), end: off(165), dispensers: [
        D('d1','Dispenser #1 — 1-р давхар Хүлээн авах',180,60)] },
      { id: 'o2', name: 'Алтан Гадас Банк', contact: '88114455', start: off(-340), end: off(25), dispensers: [
        D('d2','Dispenser #1 — 1-р давхар Үйлчилгээний танхим',180,172),
        D('d3','Dispenser #2 — 3-р давхар Ажилчдын гал тогоо',180,40),
        D('d4','Dispenser #3 — 5-р давхар Хурлын өрөө',180,186)] },
      { id: 'o3', name: 'Номин Сургууль', contact: '95556677', start: off(-100), end: off(265), dispensers: [
        D('d5','Dispenser #1 — Үүдний хонгил',120,30),
        D('d6','Dispenser #2 — Хоолны газар',120,80)] },
      { id: 'o4', name: 'Эрдэнэ Эмнэлэг', contact: '99887766', start: off(-300), end: off(65), dispensers: [
        D('d7','Dispenser #1 — Хүлээлгийн хэсэг',90,95),
        D('d8','Dispenser #2 — 2-р давхар Эмчийн өрөө',90,20)] },
      { id: 'o5', name: 'Сэлэнгэ Зочид Буудал', contact: '86001122', start: off(-50), end: off(315), dispensers: [
        D('d9','Dispenser #1 — Лобби',150,10)] }
    ],
    reports: [
      { id: 'r1', orgId: 'o2', dispId: 'd4', cat: CATS[0], comment: 'Доод хэсгээс ус дуслаад байна, шалан дээр чийг үүссэн.', date: off(-2) + ' 09:30', status: 'Шинэ' },
      { id: 'r2', orgId: 'o4', dispId: 'd7', cat: CATS[3], comment: 'Усны амт хүчтэй өөрчлөгдсөн байна.', date: off(-5) + ' 14:10', status: 'Засварлаж байна' },
      { id: 'r3', orgId: 'o3', dispId: null, cat: CATS[4], comment: 'Үйлчилгээнд сэтгэл хангалуун байна, баярлалаа!', date: off(-9) + ' 11:00', status: 'Шийдвэрлэсэн' }
    ]
  };
}
const load = () => { try { state = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { state = seed(); } };
const save = () => localStorage.setItem(KEY, JSON.stringify(state));

/* ---------- Тооцоолол ---------- */
const openIssue = id => state.reports.some(r => r.dispId === id && r.status !== 'Шийдвэрлэсэн');
function dInfo(d) {
  const n = daysTo(nextDue(d)), issue = openIssue(d.id);
  let cls, label, text;
  if (n < 0) { cls = 'bad'; label = 'Хугацаа хэтэрсэн'; text = Math.abs(n) + ' хоног хэтэрсэн'; }
  else if (n <= 10) { cls = 'warn'; label = 'Хугацаа дөхсөн'; text = n === 0 ? 'Өнөөдөр солино' : n + ' хоногийн дараа солино'; }
  else { cls = 'ok'; label = 'Хэвийн'; text = n + ' хоногийн дараа солино'; }
  return { n, issue, cls, label, text, due: n <= 10 };
}
function oInfo(o) {
  const c = daysTo(o.end), ds = o.dispensers.map(dInfo);
  return { c, expSoon: c <= 30, expired: c < 0, ds, dueCount: ds.filter(x => x.due).length, issueCount: ds.filter(x => x.issue).length };
}
const contractText = c => c < 0 ? Math.abs(c) + ' хоногийн өмнө дууссан' : c + ' хоног үлдсэн';
const badge = (cls, t) => `<span class="badge b-${cls}">${t}</span>`;

/* ---------- Нийтлэг хэсгүүд ---------- */
const $ = s => document.querySelector(s);
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); };
const closeModal = () => { $('#modal').hidden = true; };
function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const f = m.querySelector('input,select,textarea'); if (f) f.focus(); }
const topbar = sub => `<header class="top"><div class="logo">WATER<small>${sub}</small></div>
<div class="who"><button class="btn ghost sm" data-act="logout">Эрх солих / Гарах</button></div></header>`;

function dispCard(d, admin) {
  const i = dInfo(d), cls = i.issue ? 'issue' : i.cls;
  return `<div class="d ${cls}"><strong>${esc(d.name)}</strong>
  <div class="row">${badge(i.cls, i.label)}${i.issue ? badge('issue', 'Эвдрэлтэй') : ''}</div>
  <div class="meta">Сүүлд солисон: <b>${d.last}</b><br>Солих интервал: ${d.interval} хоног<br>Дараагийн солилт: <b>${nextDue(d)}</b></div>
  <b style="color:var(--${i.cls === 'ok' ? 'ok' : i.cls === 'warn' ? 'warn' : 'bad'})">${i.text}</b>
  ${admin ? `<button class="btn sm" data-act="replace" data-id="${d.id}">Шүүлтүүр солих</button>` : ''}</div>`;
}

/* ---------- Нэвтрэх дэлгэц ---------- */
function loginView() {
  return `<main class="login"><h1>WATER — Шүүлтүүрийн удирдлагын систем</h1>
  <section class="card"><h2 style="margin:0">Компанийн эрх</h2><p class="meta">Бүх байгууллага, аппаратууд, шүүлтүүрийн хуваарь, эвдрэлийн мэдээллийг удирдана.</p>
  <button class="btn" data-act="login-admin">Админаар нэвтрэх</button></section>
  <section class="card"><h2 style="margin:0">Байгууллагын эрх</h2><p class="meta">Өөрийн байгууллагын аппарат, гэрээ, мэдэгдлийг харна.</p>
  <div class="f"><label>Байгууллага сонгох<select id="loginOrg">${state.orgs.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select></label></div>
  <button class="btn" data-act="login-org">Байгууллагаар нэвтрэх</button></section></main>`;
}

/* ---------- Компанийн (админ) харагдац ---------- */
function adminView() {
  const infos = state.orgs.map(o => [o, oInfo(o)]);
  const disps = infos.reduce((a, [, i]) => a + i.ds.length, 0);
  const due = infos.reduce((a, [, i]) => a + i.dueCount, 0);
  const exp = infos.filter(([, i]) => i.expSoon).length;
  const open = state.reports.filter(r => r.status !== 'Шийдвэрлэсэн').length;
  const q = ui.q.trim().toLowerCase();
  const list = infos.filter(([o, i]) => (!q || o.name.toLowerCase().includes(q)) && (
    ui.filter === 'all' || (ui.filter === 'due' && i.dueCount) || (ui.filter === 'exp' && i.expSoon) || (ui.filter === 'issue' && i.issueCount)));
  const kpi = (n, t) => `<div class="kpi"><b>${n}</b><span>${t}</span></div>`;
  return topbar('Компанийн эрх') + `<main class="wrap">
  <div class="kpis">${kpi(state.orgs.length, 'Гэрээт байгууллага')}${kpi(disps, 'Идэвхтэй аппарат')}${kpi(due, 'Шүүлтүүр солих / хэтэрсэн')}${kpi(exp, 'Гэрээ дуусах дөхсөн')}${kpi(open, 'Нээлттэй эвдрэлийн мэдэгдэл')}</div>
  <h2>Гэрээт байгууллагууд</h2>
  <div class="bar"><input id="search" type="search" placeholder="Байгууллагын нэрээр хайх..." value="${esc(ui.q)}" aria-label="Хайх">
  <select id="filter" aria-label="Шүүлтүүр">${[['all','Бүгд'],['due','Шүүлтүүр солих шаардлагатай'],['exp','Гэрээ дуусах дөхсөн'],['issue','Эвдрэлтэй']].map(([v, t]) => `<option value="${v}"${ui.filter === v ? ' selected' : ''}>${t}</option>`).join('')}</select>
  <button class="btn" data-act="add-org">+ Байгууллага нэмэх</button></div>
  ${list.length ? list.map(([o, i]) => orgCard(o, i)).join('') : '<div class="card empty">Тохирох байгууллага олдсонгүй. Хайлт эсвэл шүүлтүүрээ өөрчилнө үү.</div>'}
  <h2>Эвдрэл гэмтэл ба Сэтгэгдэл</h2><div class="card">${reportsList(state.reports, true)}</div>
  <p style="margin-top:28px"><button class="btn line" data-act="reset">Анхны өгөгдөл сэргээх (Reset Demo Data)</button></p></main>`;
}
function orgCard(o, i) {
  const isOpen = ui.open[o.id] !== false; // анхдагчаар дэлгэсэн
  return `<article class="card org"><div class="org-h"><div><h3>${esc(o.name)}</h3>
  <div class="meta">Холбоо барих: ${esc(o.contact)} · Гэрээ: ${o.start} → ${o.end} (${contractText(i.c)})</div></div>
  <div class="row">${badge(i.expired ? 'bad' : i.expSoon ? 'warn' : 'ok', i.expired ? 'Гэрээ дууссан' : i.expSoon ? 'Гэрээ дуусах дөхсөн' : 'Гэрээ хэвийн')}
  ${badge('info', i.ds.length + ' аппарат')}${i.dueCount ? badge('warn', i.dueCount + ' шүүлтүүр солих') : ''}${i.issueCount ? badge('issue', i.issueCount + ' эвдрэлтэй') : ''}
  <button class="btn line sm" data-act="add-disp" data-id="${o.id}">+ Аппарат нэмэх</button>
  <button class="btn sm" data-act="toggle" data-id="${o.id}">${isOpen ? 'Хураах' : 'Дэлгэх'}</button></div></div>
  ${isOpen ? `<div class="disp">${o.dispensers.map(d => dispCard(d, true)).join('') || '<p class="empty">Аппарат бүртгээгүй байна.</p>'}</div>` : ''}</article>`;
}
function reportsList(reps, admin) {
  if (!reps.length) return '<p class="empty">Одоогоор мэдэгдэл алга.</p>';
  return [...reps].reverse().map(r => {
    const o = state.orgs.find(x => x.id === r.orgId), d = o && o.dispensers.find(x => x.id === r.dispId);
    const sc = r.status === 'Шинэ' ? 'bad' : r.status === 'Шийдвэрлэсэн' ? 'ok' : 'warn';
    return `<div class="rep"><div class="row">${admin ? `<b>${esc(o ? o.name : 'Устсан байгууллага')}</b> — ` : ''}<span>${d ? esc(d.name) : 'Ерөнхий сэтгэгдэл'}</span></div>
    <div class="meta">${esc(r.date)} · ${badge('info', esc(r.cat))}</div><div>${esc(r.comment)}</div>
    <div class="row">${admin ? `<label class="meta">Төлөв: <select data-act="status" data-id="${r.id}">${STAT.map(s => `<option${s === r.status ? ' selected' : ''}>${s}</option>`).join('')}</select></label>` : badge(sc, r.status)}</div></div>`;
  }).join('');
}

/* ---------- Байгууллагын харагдац ---------- */
function orgView() {
  const o = state.orgs.find(x => x.id === state.session.orgId);
  if (!o) { state.session = null; save(); return render(); }
  const i = oInfo(o), reps = state.reports.filter(r => r.orgId === o.id);
  const dueList = o.dispensers.filter(d => dInfo(d).due);
  return topbar(esc(o.name)) + `<main class="wrap">
  <section class="card"><div class="org-h"><div><h3>${esc(o.name)}</h3><div class="meta">WATER-тай хийсэн гэрээ: ${o.start} → <b>${o.end}</b></div></div>
  <div class="row">${badge(i.expired ? 'bad' : i.expSoon ? 'warn' : 'ok', contractText(i.c))}</div></div></section>
  ${i.expSoon ? `<div class="alert ${i.expired ? 'a-bad' : 'a-warn'}">${i.expired ? 'Таны гэрээний хугацаа дууссан байна.' : 'Анхааруулга: гэрээний хугацаа ' + i.c + ' хоногийн дараа дуусна.'} Гэрээгээ сунгуулахын тулд WATER компанитай холбогдоно уу.</div>` : ''}
  ${dueList.length ? `<div class="alert ${dueList.some(d => dInfo(d).n < 0) ? 'a-bad' : 'a-warn'}">Сануулга: ${dueList.length} аппаратын шүүлтүүр солих хугацаа дөхсөн эсвэл хэтэрсэн байна (${dueList.map(d => esc(d.name.split('—')[0].trim())).join(', ')}).</div>` : ''}
  <h2>Миний аппаратууд (${o.dispensers.length})</h2><div class="disp">${o.dispensers.map(d => dispCard(d, false)).join('')}</div>
  <h2>Эвдрэл гэмтэл мэдэгдэх & Сэтгэгдэл бичих</h2>
  <form class="card f" id="repForm"><label>Аппарат<select name="disp"><option value="">Ерөнхий сэтгэгдэл</option>${o.dispensers.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></label>
  <label>Төрөл<select name="cat">${CATS.map(c => `<option>${c}</option>`).join('')}</select></label>
  <label>Дэлгэрэнгүй<textarea name="comment" rows="4" required placeholder="Асуудлаа дэлгэрэнгүй бичнэ үү..."></textarea></label>
  <button class="btn" type="submit">Илгээх</button></form>
  <h2>Миний илгээсэн мэдэгдлүүд</h2><div class="card">${reportsList(reps, false)}</div></main>`;
}

/* ---------- Үндсэн render ---------- */
function render() {
  const s = state.session, a = $('#app');
  a.innerHTML = !s ? loginView() : s.role === 'admin' ? adminView() : orgView();
  const search = $('#search');
  if (search && ui.focusSearch) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); ui.focusSearch = false; }
}

/* ---------- Үйлдлүүд ---------- */
document.addEventListener('click', e => {
  if (e.target.id === 'modal') return closeModal();
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT') return;
  const act = b.dataset.act, id = b.dataset.id;
  if (act === 'login-admin') { state.session = { role: 'admin' }; }
  else if (act === 'login-org') { state.session = { role: 'org', orgId: $('#loginOrg').value }; }
  else if (act === 'logout') { state.session = null; }
  else if (act === 'toggle') { ui.open[id] = ui.open[id] === false; }
  else if (act === 'replace') {
    const d = state.orgs.flatMap(o => o.dispensers).find(x => x.id === id);
    d.last = iso(today()); toast('Шүүлтүүр солигдлоо. Дараагийн солилт: ' + nextDue(d));
  }
  else if (act === 'add-org') return modal(`<h3>Шинэ байгууллага нэмэх</h3><form class="f" id="orgForm">
    <label>Байгууллагын нэр<input name="name" required></label><label>Утас<input name="contact" required></label>
    <label>Гэрээ эхлэх<input type="date" name="start" value="${iso(today())}" required></label>
    <label>Гэрээ дуусах<input type="date" name="end" value="${off(365)}" required></label>
    <div class="row"><button class="btn" type="submit">Хадгалах</button><button class="btn line" type="button" data-act="close">Цуцлах</button></div></form>`);
  else if (act === 'add-disp') return modal(`<h3>Шинэ аппарат нэмэх</h3><form class="f" id="dispForm" data-org="${id}">
    <label>Нэр ба байршил<input name="name" required placeholder="Dispenser #2 — 2-р давхар Гал тогоо"></label>
    <label>Солих интервал (хоног)<input type="number" name="interval" min="1" value="180" required></label>
    <label>Сүүлд шүүлтүүр солисон огноо<input type="date" name="last" value="${iso(today())}" required></label>
    <div class="row"><button class="btn" type="submit">Хадгалах</button><button class="btn line" type="button" data-act="close">Цуцлах</button></div></form>`);
  else if (act === 'close') return closeModal();
  else if (act === 'reset') { if (!confirm('Бүх өгөгдлийг анхны төлөвт сэргээх үү?')) return; state = seed(); ui = { filter: 'all', q: '', open: {} }; toast('Анхны өгөгдөл сэргээгдлээ'); }
  save(); render();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'filter') { ui.filter = t.value; render(); }
  else if (t.dataset.act === 'status') { state.reports.find(r => r.id === t.dataset.id).status = t.value; save(); toast('Төлөв шинэчлэгдлээ'); render(); }
});
document.addEventListener('input', e => { if (e.target.id === 'search') { ui.q = e.target.value; ui.focusSearch = true; render(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f));
  if (f.id === 'orgForm') {
    if (v.end < v.start) return toast('Гэрээ дуусах огноо эхлэхээс өмнө байж болохгүй');
    state.orgs.push({ id: uid('o'), name: v.name.trim(), contact: v.contact.trim(), start: v.start, end: v.end, dispensers: [] });
    toast('Байгууллага нэмэгдлээ');
  } else if (f.id === 'dispForm') {
    state.orgs.find(o => o.id === f.dataset.org).dispensers.push({ id: uid('d'), name: v.name.trim(), interval: +v.interval, last: v.last });
    toast('Аппарат нэмэгдлээ');
  } else if (f.id === 'repForm') {
    state.reports.push({ id: uid('r'), orgId: state.session.orgId, dispId: v.disp || null, cat: v.cat, comment: v.comment.trim(), date: nowStr(), status: 'Шинэ' });
    toast('Мэдэгдэл илгээгдлээ');
  }
  closeModal(); save(); render();
});

load(); render();