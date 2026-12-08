/* WATER — шүүлтүүр солих, засвар үйлчилгээний удирдлагын систем */
'use strict';

const KEY = 'water_app_v1';
const DAY = 864e5;
const CATS = [
  'Ус гоожиж байна',
  'Усны урсгал удааширсан',
  'Шүүлтүүрээс дуу гарч байна',
  'Амт/үнэр өөрчлөгдсөн',
  'Бусад / Сэтгэгдэл'
];
const STAT = ['Шинэ', 'Засварлаж байна', 'Шийдвэрлэсэн'];

const FILTERS_LIST = [
  'PP — Механик шүүлтүүр (1-р шат)',
  'CTO — Шахмал нүүрсэн шүүлтүүр (2-р шат)',
  'RO — Мембран шүүлтүүр',
  'Post Carbon — Амт, үнэр тэнцвэржүүлэгч',
  'Шүүлтүүрийн бүтэн багц'
];

const MONTHS_OPT = [
  { m: 1, days: 30, label: '1 сар (30 хоног)' },
  { m: 2, days: 60, label: '2 сар (60 хоног)' },
  { m: 3, days: 90, label: '3 сар (90 хоног)' },
  { m: 6, days: 180, label: '6 сар (180 хоног)' }
];

let state;
let ui = { filter: 'all', q: '', open: {} };

/* ---------- Огноо & Туслах ---------- */
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const iso = d => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4);
  return z.toISOString().slice(0, 10);
};
const off = n => iso(new Date(today().getTime() + n * DAY));
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysTo = s => Math.round((parse(s) - today()) / DAY);
const nextDue = d => iso(new Date(parse(d.last).getTime() + d.interval * DAY));
const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const nowStr = () => {
  const d = new Date();
  return iso(d) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};

/* ---------- Анхны өгөгдөл ---------- */
function seed() {
  const D = (id, name, interval, ago, lastFilter = FILTERS_LIST[4]) => ({
    id, name, interval, last: off(-ago), lastFilter
  });
  return {
    session: null,
    orgs: [
      {
        id: 'o1', name: 'Мөнх Тэнгэр ХХК', contact: '99112233', start: off(-200), end: off(165),
        dispensers: [D('d1', 'Dispenser #1 — 1-р давхар Хүлээн авах', 180, 60, FILTERS_LIST[4])]
      },
      {
        id: 'o2', name: 'Алтан Гадас Банк', contact: '88114455', start: off(-340), end: off(25),
        dispensers: [
          D('d2', 'Dispenser #1 — 1-р давхар Үйлчилгээний танхим', 180, 172, FILTERS_LIST[0]),
          D('d3', 'Dispenser #2 — 3-р давхар Ажилчдын гал тогоо', 180, 40, FILTERS_LIST[4]),
          D('d4', 'Dispenser #3 — 5-р давхар Хурлын өрөө', 180, 186, FILTERS_LIST[2])
        ]
      },
      {
        id: 'o3', name: 'Номин Сургууль', contact: '95556677', start: off(-100), end: off(265),
        dispensers: [
          D('d5', 'Dispenser #1 — Үүдний хонгил', 120, 30, FILTERS_LIST[1]),
          D('d6', 'Dispenser #2 — Хоолны газар', 120, 80, FILTERS_LIST[4])
        ]
      },
      {
        id: 'o4', name: 'Эрдэнэ Эмнэлэг', contact: '99887766', start: off(-300), end: off(65),
        dispensers: [
          D('d7', 'Dispenser #1 — Хүлээлгийн хэсэг', 90, 95, FILTERS_LIST[3]),
          D('d8', 'Dispenser #2 — 2-р давхар Эмчийн өрөө', 90, 20, FILTERS_LIST[4])
        ]
      },
      {
        id: 'o5', name: 'Сэлэнгэ Зочид Буудал', contact: '86001122', start: off(-50), end: off(315),
        dispensers: [D('d9', 'Dispenser #1 — Лобби', 150, 10, FILTERS_LIST[4])]
      }
    ],
    reports: [
      { id: 'r1', orgId: 'o2', dispId: 'd4', dispName: 'Dispenser #3 — 5-р давхар Хурлын өрөө', cat: CATS[0], comment: 'Доод хэсгээс ус дуслаад байна, шалан дээр чийг үүссэн.', date: off(-2) + ' 09:30', status: 'Шинэ' },
      { id: 'r2', orgId: 'o4', dispId: 'd7', dispName: 'Dispenser #1 — Хүлээлгийн хэсэг', cat: CATS[3], comment: 'Усны амт хүчтэй өөрчлөгдсөн байна.', date: off(-5) + ' 14:10', status: 'Засварлаж байна' },
      { id: 'r3', orgId: 'o3', dispId: null, dispName: null, cat: CATS[4], comment: 'Үйлчилгээнд сэтгэл хангалуун байна, баярлалаа!', date: off(-9) + ' 11:00', status: 'Шийдвэрлэсэн' }
    ]
  };
}

const load = () => {
  try { state = JSON.parse(localStorage.getItem(KEY)) || seed(); }
  catch { state = seed(); }
};
const save = () => localStorage.setItem(KEY, JSON.stringify(state));

/* ---------- Тооцоолол ---------- */
const openIssue = id => state.reports.some(r => r.dispId === id && r.status !== 'Шийдвэрлэсэн');

function dInfo(d) {
  const n = daysTo(nextDue(d));
  const issue = openIssue(d.id);
  let cls, label, text;
  if (n < 0) {
    cls = 'bad';
    label = 'Хугацаа хэтэрсэн';
    text = `${Math.abs(n)} хоног хэтэрсэн`;
  } else if (n <= 10) {
    cls = 'warn';
    label = 'Хугацаа дөхсөн';
    text = n === 0 ? 'Өнөөдөр солино' : `${n} хоногийн дараа солино`;
  } else {
    cls = 'ok';
    label = 'Хэвийн';
    text = `${n} хоногийн дараа солино`;
  }
  return { n, issue, cls, label, text, due: n <= 10 };
}

function oInfo(o) {
  const c = daysTo(o.end);
  const ds = o.dispensers.map(dInfo);
  return {
    c,
    expSoon: c <= 30,
    expired: c < 0,
    ds,
    dueCount: ds.filter(x => x.due).length,
    issueCount: ds.filter(x => x.issue).length
  };
}

const contractText = c => (c < 0 ? `${Math.abs(c)} хоногийн өмнө дууссан` : `${c} хоног үлдсэн`);
const badge = (cls, t) => `<span class="badge b-${cls}">${t}</span>`;

/* ---------- Нийтлэг хэсгүүд ---------- */
const $ = s => document.querySelector(s);

function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.hidden = true; }, 2800);
}

function closeModal() {
  const m = $('#modal');
  m.hidden = true;
  m.innerHTML = '';
}

function modal(html) {
  const m = $('#modal');
  m.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`;
  m.hidden = false;
  const f = m.querySelector('input,select,textarea');
  if (f) f.focus();
}

const topbar = sub => `
  <header class="top">
    <div class="logo">WATER <span class="logo-badge">${sub}</span></div>
    <div class="who">
      <button class="btn ghost sm" data-act="logout">Эрх солих / Гарах</button>
    </div>
  </header>
`;

function dispCard(d, admin, orgId = '') {
  const i = dInfo(d);
  const cardCls = i.issue ? 'issue' : i.cls;
  return `
    <div class="d ${cardCls}">
      <div>
        <div class="d-title">${esc(d.name)}</div>
        <div class="row mt-1">
          ${badge(i.cls, i.label)}
          ${i.issue ? badge('issue', 'Эвдрэлтэй') : ''}
        </div>
      </div>
      <div class="d-grid">
        <span>Сүүлийн шүүлтүүр:</span><b>${esc(d.lastFilter || FILTERS_LIST[4])}</b>
        <span>Сүүлд солисон:</span><b>${d.last}</b>
        <span>Хугацаа:</span><b>${d.interval} хоног</b>
        <span>Дараагийн солилт:</span><b>${nextDue(d)}</b>
      </div>
      <div>
        <div class="d-status ${i.cls}">${i.text}</div>
        ${admin ? `
          <div class="row mt-2">
            <button class="btn sm" data-act="replace" data-id="${d.id}">Шүүлтүүр солих</button>
            <button class="btn line sm" style="color:var(--bad);border-color:var(--bad-line)" data-act="del-disp" data-org="${orgId}" data-id="${d.id}">Устгах</button>
          </div>` : ''}
      </div>
    </div>
  `;
}

/* ---------- Шүүлтүүр солих Modal ---------- */
function openReplaceModal(dispId) {
  const d = state.orgs.flatMap(o => o.dispensers).find(x => x.id === dispId);
  if (!d) return;

  const matchedMonth = MONTHS_OPT.find(x => x.days === d.interval)?.m || 6;
  const initDays = MONTHS_OPT.find(x => x.m === matchedMonth)?.days || 180;
  const initDue = iso(new Date(today().getTime() + initDays * DAY));

  modal(`
    <div class="modal-head"><h3>Шүүлтүүр солих</h3></div>
    <p class="meta" style="margin-bottom:12px">Аппарат: <b>${esc(d.name)}</b></p>
    <form class="f" id="replaceForm" data-disp="${d.id}">
      <label>Солих шүүлтүүрийн төрөл
        <select name="filterType" required>
          ${FILTERS_LIST.map(f => `<option value="${esc(f)}"${f === d.lastFilter ? ' selected' : ''}>${esc(f)}</option>`).join('')}
        </select>
      </label>

      <label>Хугацаа (сараар сонгох)
        <select name="months" id="replaceMonths" required>
          ${MONTHS_OPT.map(x => `<option value="${x.m}" data-days="${x.days}"${x.m === matchedMonth ? ' selected' : ''}>${x.label}</option>`).join('')}
        </select>
      </label>

      <div class="alert a-warn" id="replacePreview" style="margin:2px 0;background:var(--ice-soft);color:var(--royal);border-color:var(--line)">
        Солих огноо: <b>${iso(today())}</b> · Дараагийн солилт: <b id="nextDuePreview">${initDue}</b> (<span id="daysPreview">${initDays}</span> хоног)
      </div>

      <div class="row mt-2">
        <button class="btn" type="submit">Солихыг баталгаажуулах</button>
        <button class="btn line" type="button" data-act="close">Цуцлах</button>
      </div>
    </form>
  `);
}

/* ---------- Нэвтрэх дэлгэц ---------- */
function loginView() {
  return `
    <main class="login">
      <div class="login-hero">
        <h1>WATER</h1>
        <p>Шүүлтүүр солих хуваарь, гэрээний хугацаа ба засвар үйлчилгээний систем</p>
      </div>
      <section class="card">
        <div>
          <h3>Компанийн эрх</h3>
          <p class="meta mt-1">Бүх байгууллага, аппарат, шүүлтүүрийн хуваарь болон эвдрэлийн мэдэгдлийг удирдана.</p>
        </div>
        <button class="btn" data-act="login-admin">Админаар нэвтрэх</button>
      </section>
      <section class="card org-card">
        <div>
          <h3>Байгууллагын эрх</h3>
          <p class="meta mt-1">Өөрийн байгууллагын аппаратууд, гэрээ болон мэдэгдлийн явцыг харна.</p>
          <div class="f mt-2">
            <label>Байгууллага сонгох
              <select id="loginOrg">
                ${state.orgs.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}
              </select>
            </label>
          </div>
        </div>
        <button class="btn" data-act="login-org">Байгууллагаар нэвтрэх</button>
      </section>
    </main>
  `;
}

/* ---------- Компанийн (админ) харагдац ---------- */
function getFilteredOrgs() {
  const infos = state.orgs.map(o => [o, oInfo(o)]);
  const q = ui.q.trim().toLowerCase();
  return infos.filter(([o, i]) => {
    const matchQ = !q || o.name.toLowerCase().includes(q) || o.contact.toLowerCase().includes(q);
    const matchF =
      ui.filter === 'all' ||
      (ui.filter === 'due' && i.dueCount > 0) ||
      (ui.filter === 'exp' && i.expSoon) ||
      (ui.filter === 'issue' && i.issueCount > 0);
    return matchQ && matchF;
  });
}

function adminView() {
  const infos = state.orgs.map(o => [o, oInfo(o)]);
  const disps = infos.reduce((a, [, i]) => a + i.ds.length, 0);
  const due = infos.reduce((a, [, i]) => a + i.dueCount, 0);
  const exp = infos.filter(([, i]) => i.expSoon).length;
  const open = state.reports.filter(r => r.status !== 'Шийдвэрлэсэн').length;
  const list = getFilteredOrgs();

  const kpi = (n, t, cls = '') => `
    <div class="kpi ${cls}">
      <b>${n}</b>
      <span>${t}</span>
    </div>
  `;

  return topbar('Компанийн эрх') + `
    <main class="wrap">
      <div class="kpis">
        ${kpi(state.orgs.length, 'Гэрээт байгууллага')}
        ${kpi(disps, 'Идэвхтэй аппарат')}
        ${kpi(due, 'Шүүлтүүр солих / хэтэрсэн', due ? 'alert-warn' : '')}
        ${kpi(exp, 'Гэрээ дуусах дөхсөн', exp ? 'alert-bad' : '')}
        ${kpi(open, 'Нээлттэй мэдэгдэл', open ? 'alert-issue' : '')}
      </div>

      <div class="sec-head">
        <h2>Гэрээт байгууллагууд (${list.length})</h2>
        <button class="btn" data-act="add-org">+ Байгууллага нэмэх</button>
      </div>

      <div class="bar">
        <input id="search" type="search" placeholder="Байгууллагын нэр эсвэл утсаар хайх..." value="${esc(ui.q)}" aria-label="Хайх">
        <select id="filter" aria-label="Шүүлтүүр">
          ${[
            ['all', 'Бүх байгууллага'],
            ['due', 'Шүүлтүүр солих шаардлагатай'],
            ['exp', 'Гэрээ дуусах дөхсөн'],
            ['issue', 'Эвдрэлтэй аппараттай']
          ].map(([v, t]) => `<option value="${v}"${ui.filter === v ? ' selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>

      <div id="orgList">
        ${renderOrgList(list)}
      </div>

      <h2>Эвдрэл гэмтэл ба Сэтгэгдэл</h2>
      <div class="card" id="reportsBox">${reportsList(state.reports, true)}</div>

      <div class="mt-3">
        <button class="btn line sm" data-act="reset">Анхны өгөгдөл сэргээх</button>
      </div>
    </main>
  `;
}

function renderOrgList(list) {
  if (!list.length) {
    return '<div class="card empty">Тохирох байгууллага олдсонгүй. Хайлт эсвэл шүүлтүүрээ өөрчилнө үү.</div>';
  }
  return list.map(([o, i]) => orgCard(o, i)).join('');
}

function orgCard(o, i) {
  const isOpen = ui.open[o.id] !== false;
  return `
    <article class="card org">
      <div class="org-h">
        <div>
          <h3>${esc(o.name)}</h3>
          <div class="org-sub">
            <span>Утас: <b>${esc(o.contact)}</b></span>
            <span>Гэрээ: <b>${o.start}</b> → <b>${o.end}</b> (${contractText(i.c)})</span>
          </div>
        </div>
        <div class="row">
          ${badge(i.expired ? 'bad' : i.expSoon ? 'warn' : 'ok', i.expired ? 'Гэрээ дууссан' : i.expSoon ? 'Гэрээ дуусах дөхсөн' : 'Гэрээ хэвийн')}
          ${badge('info', `${i.ds.length} аппарат`)}
          ${i.dueCount ? badge('warn', `${i.dueCount} шүүлтүүр солих`) : ''}
          ${i.issueCount ? badge('issue', `${i.issueCount} эвдрэлтэй`) : ''}
          <button class="btn line sm" data-act="add-disp" data-id="${o.id}">+ Аппарат</button>
          <button class="btn sm" data-act="toggle" data-id="${o.id}">${isOpen ? 'Хураах' : 'Дэлгэх'}</button>
        </div>
      </div>
      ${isOpen
        ? `<div class="disp">${o.dispensers.map(d => dispCard(d, true, o.id)).join('') || '<p class="empty">Аппарат бүртгээгүй байна.</p>'}</div>`
        : ''}
    </article>
  `;
}

function reportsList(reps, admin) {
  if (!reps.length) return '<p class="empty">Одоогоор мэдэгдэл бүртгэгдээгүй байна.</p>';
  return [...reps].reverse().map(r => {
    const o = state.orgs.find(x => x.id === r.orgId);
    const d = o && o.dispensers.find(x => x.id === r.dispId);
    const sc = r.status === 'Шинэ' ? 'bad' : r.status === 'Шийдвэрлэсэн' ? 'ok' : 'warn';
    const dispLabel = d ? esc(d.name) : r.dispName ? `${esc(r.dispName)} (Устсан)` : 'Ерөнхий сэтгэгдэл';
    return `
      <div class="rep">
        <div class="rep-head">
          <div class="row">
            ${admin ? `<b>${esc(o ? o.name : 'Устсан байгууллага')}</b><span>·</span>` : ''}
            <span>${dispLabel}</span>
            ${badge('info', esc(r.cat))}
          </div>
          <span class="meta">${esc(r.date)}</span>
        </div>
        <p class="rep-comment">${esc(r.comment)}</p>
        <div class="row">
          ${admin
            ? `<label class="meta">Төлөв:
                <select data-act="status" data-id="${r.id}">
                  ${STAT.map(s => `<option${s === r.status ? ' selected' : ''}>${s}</option>`).join('')}
                </select>
              </label>`
            : badge(sc, r.status)}
        </div>
      </div>
    `;
  }).join('');
}

/* ---------- Байгууллагын харагдац ---------- */
function orgView() {
  const o = state.orgs.find(x => x.id === state.session.orgId);
  if (!o) { state.session = null; save(); return render(); }
  const i = oInfo(o);
  const reps = state.reports.filter(r => r.orgId === o.id);
  const dueList = o.dispensers.filter(d => dInfo(d).due);

  return topbar(esc(o.name)) + `
    <main class="wrap">
      <section class="card">
        <div class="org-h">
          <div>
            <h3>${esc(o.name)}</h3>
            <div class="org-sub">
              <span>Холбоо барих: <b>${esc(o.contact)}</b></span>
              <span>Гэрээний хугацаа: <b>${o.start}</b> → <b>${o.end}</b></span>
            </div>
          </div>
          ${badge(i.expired ? 'bad' : i.expSoon ? 'warn' : 'ok', contractText(i.c))}
        </div>
      </section>

      ${i.expSoon
        ? `<div class="alert ${i.expired ? 'a-bad' : 'a-warn'}">
            ${i.expired ? 'Таны гэрээний хугацаа дууссан байна.' : `Анхааруулга: гэрээний хугацаа ${i.c} хоногийн дараа дуусна.`}
            Гэрээ сунгуулахын тулд WATER компанитай холбогдоно уу.
          </div>`
        : ''}

      ${dueList.length
        ? `<div class="alert ${dueList.some(d => dInfo(d).n < 0) ? 'a-bad' : 'a-warn'}">
            Сануулга: ${dueList.length} аппаратын шүүлтүүр солих хугацаа дөхсөн эсвэл хэтэрсэн байна
            (${dueList.map(d => esc(d.name.split('—')[0].trim())).join(', ')}).
          </div>`
        : ''}

      <h2>Миний аппаратууд (${o.dispensers.length})</h2>
      <div class="disp" style="border-top:0;padding-top:0;margin-top:0">
        ${o.dispensers.length ? o.dispensers.map(d => dispCard(d, false)).join('') : '<div class="card empty">Аппарат бүртгэгдээгүй байна.</div>'}
      </div>

      <h2>Эвдрэл гэмтэл мэдэгдэх & Сэтгэгдэл бичих</h2>
      <form class="card f" id="repForm">
        <label>Аппарат
          <select name="disp">
            <option value="">Ерөнхий сэтгэгдэл</option>
            ${o.dispensers.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}
          </select>
        </label>
        <label>Төрөл
          <select name="cat">${CATS.map(c => `<option>${c}</option>`).join('')}</select>
        </label>
        <label>Дэлгэрэнгүй тайлбар
          <textarea name="comment" rows="3" required placeholder="Асуудал эсвэл сэтгэгдлээ дэлгэрэнгүй бичнэ үү..."></textarea>
        </label>
        <div class="row">
          <button class="btn" type="submit">Мэдэгдэл илгээх</button>
        </div>
      </form>

      <h2>Миний илгээсэн мэдэгдлүүд (${reps.length})</h2>
      <div class="card">${reportsList(reps, false)}</div>
    </main>
  `;
}

/* ---------- Render & Үйлдлүүд ---------- */
function render() {
  const s = state.session;
  $('#app').innerHTML = !s ? loginView() : s.role === 'admin' ? adminView() : orgView();
}

document.addEventListener('click', e => {
  if (e.target.id === 'modal') return closeModal();
  const b = e.target.closest('[data-act]');
  if (!b || b.tagName === 'SELECT') return;

  const act = b.dataset.act;
  const id = b.dataset.id;

  if (act === 'login-admin') {
    state.session = { role: 'admin' };
  } else if (act === 'login-org') {
    state.session = { role: 'org', orgId: $('#loginOrg').value };
  } else if (act === 'logout') {
    state.session = null;
  } else if (act === 'toggle') {
    ui.open[id] = ui.open[id] === false;
  } else if (act === 'replace') {
    return openReplaceModal(id);
  } else if (act === 'del-disp') {
    const org = state.orgs.find(o => o.id === b.dataset.org);
    const disp = org && org.dispensers.find(d => d.id === id);
    if (!org || !disp) return;
    if (!confirm(`"${disp.name}" аппаратыг устгах уу?`)) return;
    org.dispensers = org.dispensers.filter(d => d.id !== id);
    toast('Аппарат устгагдлаа');
  } else if (act === 'add-org') {
    return modal(`
      <div class="modal-head"><h3>Шинэ байгууллага нэмэх</h3></div>
      <form class="f" id="orgForm">
        <label>Байгууллагын нэр<input name="name" required placeholder="Жишээ: Говь ХХК"></label>
        <label>Холбоо барих утас<input name="contact" required placeholder="99110011"></label>
        <label>Гэрээ эхлэх огноо<input type="date" name="start" value="${iso(today())}" required></label>
        <label>Гэрээ дуусах огноо<input type="date" name="end" value="${off(365)}" required></label>
        <div class="row mt-2">
          <button class="btn" type="submit">Хадгалах</button>
          <button class="btn line" type="button" data-act="close">Цуцлах</button>
        </div>
      </form>
    `);
  } else if (act === 'add-disp') {
    return modal(`
      <div class="modal-head"><h3>Шинэ аппарат нэмэх</h3></div>
      <form class="f" id="dispForm" data-org="${id}">
        <label>Аппаратын нэр ба байршил<input name="name" required placeholder="Dispenser #2 — 2-р давхар Гал тогоо"></label>
        <label>Шүүлтүүр солих хугацаа (сар)
          <select name="months">
            ${MONTHS_OPT.map(x => `<option value="${x.m}"${x.m === 6 ? ' selected' : ''}>${x.label}</option>`).join('')}
          </select>
        </label>
        <label>Сүүлд шүүлтүүр солисон огноо<input type="date" name="last" value="${iso(today())}" required></label>
        <div class="row mt-2">
          <button class="btn" type="submit">Хадгалах</button>
          <button class="btn line" type="button" data-act="close">Цуцлах</button>
        </div>
      </form>
    `);
  } else if (act === 'close') {
    return closeModal();
  } else if (act === 'reset') {
    if (!confirm('Бүх өгөгдлийг анхны төлөвт сэргээх үү?')) return;
    state = seed();
    ui = { filter: 'all', q: '', open: {} };
    toast('Анхны өгөгдөл сэргээгдлээ');
  }

  save();
  render();
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'replaceMonths') {
    const opt = t.selectedOptions[0];
    const days = +(opt?.dataset.days || 180);
    const dueEl = $('#nextDuePreview');
    const daysEl = $('#daysPreview');
    if (dueEl) dueEl.textContent = iso(new Date(today().getTime() + days * DAY));
    if (daysEl) daysEl.textContent = days;
  } else if (t.id === 'filter') {
    ui.filter = t.value;
    const box = $('#orgList');
    if (box) box.innerHTML = renderOrgList(getFilteredOrgs());
  } else if (t.dataset.act === 'status') {
    const rep = state.reports.find(r => r.id === t.dataset.id);
    if (!rep) return;
    rep.status = t.value;
    save();
    toast('Мэдэгдлийн төлөв шинэчлэгдлээ');
    render();
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'search') {
    ui.q = e.target.value;
    const box = $('#orgList');
    if (box) box.innerHTML = renderOrgList(getFilteredOrgs());
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const v = Object.fromEntries(new FormData(f));

  if (f.id === 'replaceForm') {
    const d = state.orgs.flatMap(o => o.dispensers).find(x => x.id === f.dataset.disp);
    if (!d) return;
    const mObj = MONTHS_OPT.find(x => x.m === +v.months) || MONTHS_OPT[3];
    d.last = iso(today());
    d.interval = mObj.days;
    d.lastFilter = v.filterType;
    toast(`${v.filterType} (${mObj.m} сар)-аар солигдлоо. Дараагийн солилт: ${nextDue(d)}`);
  } else if (f.id === 'orgForm') {
    if (v.end < v.start) return toast('Гэрээ дуусах огноо эхлэхээс өмнө байж болохгүй');
    state.orgs.push({
      id: uid('o'),
      name: v.name.trim(),
      contact: v.contact.trim(),
      start: v.start,
      end: v.end,
      dispensers: []
    });
    toast('Шинэ байгууллага нэмэгдлээ');
  } else if (f.id === 'dispForm') {
    const org = state.orgs.find(o => o.id === f.dataset.org);
    if (!org) return;
    const mObj = MONTHS_OPT.find(x => x.m === +v.months) || MONTHS_OPT[3];
    org.dispensers.push({
      id: uid('d'),
      name: v.name.trim(),
      interval: mObj.days,
      last: v.last,
      lastFilter: FILTERS_LIST[4]
    });
    toast('Шинэ аппарат нэмэгдлээ');
  } else if (f.id === 'repForm') {
    if (!v.comment.trim()) return toast('Тайлбар хэсгийг бөглөнө үү');
    const org = state.orgs.find(o => o.id === state.session.orgId);
    const disp = org && org.dispensers.find(d => d.id === v.disp);
    state.reports.push({
      id: uid('r'),
      orgId: state.session.orgId,
      dispId: v.disp || null,
      dispName: disp ? disp.name : null,
      cat: v.cat,
      comment: v.comment.trim(),
      date: nowStr(),
      status: 'Шинэ'
    });
    toast('Мэдэгдэл амжилттай илгээгдлээ');
  }

  closeModal();
  save();
  render();
});

load();
render();