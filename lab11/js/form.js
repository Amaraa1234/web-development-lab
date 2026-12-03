// Бүртгүүлэх товч, QR тасалбар, санал хүсэлтийн форм (бие даасан, validators.js шаардахгүй)
const $ = (id) => document.getElementById(id);

function setError(input, message) {
  const err = $(`${input.id}-error`);
  if (err) err.textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
  input.classList.toggle('is-invalid', Boolean(message));
  input.classList.toggle('is-valid', !message && input.value.trim() !== '');
  return !message;
}

function clearErrors(form) {
  form.querySelectorAll('input, textarea').forEach((el) => {
    el.removeAttribute('aria-invalid');
    el.classList.remove('is-invalid', 'is-valid');
  });
  form.querySelectorAll('.form-error').forEach((el) => { el.textContent = ''; });
}

/* 1. "Бүртгүүлэх" товч → форм руу гүйлгэж, арга хэмжээг сонгоно */
document.querySelectorAll('.event-card .btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const title = btn.closest('.event-card').querySelector('h4').textContent.trim();
    const select = $('event');
    const match = Array.from(select.options).find((o) => o.textContent.trim() === title);
    if (match) select.value = match.value;
    $('registration').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => $('fullname').focus({ preventScroll: true }), 400);
  });
});

/* 2. Бүртгэл + QR */
const registerForm = $('registerForm');
const validateName = () => {
  const v = $('fullname').value.trim();
  return setError($('fullname'), v.length < 2 ? 'Нэрээ дор хаяж 2 тэмдэгтээр бичнэ үү.' : '');
};
const validateStudentId = () => {
  const v = $('studentid').value.trim();
  return setError($('studentid'), /^[A-Za-z]\d{9}$/.test(v) ? '' : 'Код нь 1 үсэг + 9 тоо байна (жишээ: B220910001).');
};
$('fullname').addEventListener('blur', validateName);
$('studentid').addEventListener('blur', validateStudentId);

registerForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const okName = validateName();
  const okId = validateStudentId();
  if (!okName) return $('fullname').focus();
  if (!okId) return $('studentid').focus();

  const name = $('fullname').value.trim();
  const id = $('studentid').value.trim().toUpperCase();
  const eventName = $('event').value;
  const payload = `${id}|${name}|${eventName}`;

  $('qrImage').src = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(payload)}`;
  $('qrStatus').textContent = 'Бүртгэгдсэн';
  $('qrInfo').textContent = `${name} (${id}) — ${eventName}`; // textContent → XSS-гүй
});

/* 3. Санал хүсэлт */
const fbForm = $('feedbackForm');
const fbMsg = $('fb-message');
const counter = $('fb-counter');

const checks = {
  'fb-name': (v) => (v.trim().length < 2 ? 'Нэрээ бичнэ үү.' : ''),
  'fb-email': (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'И-мэйл хаяг буруу байна.'),
  'fb-password': (v) => (v.length >= 8 && /[A-Za-zА-Яа-яӨөҮүЁё]/.test(v) && /\d/.test(v) ? '' : 'Дор хаяж 8 тэмдэгт, үсэг + тоо байх ёстой.'),
  'fb-message': (v) => (v.trim().length < 10 || v.length > 500 ? 'Санал хүсэлт 10–500 тэмдэгт байна.' : ''),
};
const validateField = (id) => setError($(id), checks[id]($(id).value));

Object.keys(checks).forEach((id) => $(id).addEventListener('blur', () => validateField(id)));

fbMsg.addEventListener('input', () => {
  const n = fbMsg.value.length;
  counter.textContent = `${n} / 500`;
  counter.classList.toggle('over', n > 500);
});

const toggle = $('togglePassword');
toggle.addEventListener('click', () => {
  const pass = $('fb-password');
  const show = pass.type === 'password';
  pass.type = show ? 'text' : 'password';
  toggle.setAttribute('aria-pressed', String(show));
  toggle.setAttribute('aria-label', show ? 'Нууц үг нуух' : 'Нууц үг харуулах');
});

const status = $('feedbackStatus');
fbForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const results = Object.keys(checks).map((id) => [id, validateField(id)]);
  const firstBad = results.find(([, ok]) => !ok);
  if (firstBad) {
    status.hidden = true;
    return $(firstBad[0]).focus();
  }
  status.textContent = '✅ Санал хүсэлт амжилттай илгээгдлээ. Баярлалаа!';
  status.className = 'form-status success';
  status.hidden = false;
  fbForm.reset();
  clearErrors(fbForm);
  counter.textContent = '0 / 500';
});

fbForm.addEventListener('reset', () => {
  clearErrors(fbForm);
  status.hidden = true;
  counter.textContent = '0 / 500';
});