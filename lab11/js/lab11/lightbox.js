import { stepIndex, captionText } from './pure.js';

/**
 * Native <dialog>.showModal(): фокус хөврөгдөнө (trap), арын хуудас inert,
 * Esc автоматаар хаана. Хаагдахад фокусыг нээсэн элемент рүү буцаана.
 */
export function initLightbox({ dialog, img, caption, prevBtn, nextBtn, closeBtn, getItems }) {
  let items = [];
  let index = 0;
  let opener = null;

  function show() {
    const item = items[index];
    img.alt = item.title;
    img.onerror = () => { img.onerror = null; img.src = item.fallback; };
    img.src = item.src;
    caption.textContent = captionText(item, index, items.length); // textContent → XSS-гүй
  }

  function step(delta) {
    index = stepIndex(index, delta, items.length);
    show();
  }

  function open(i, openerEl) {
    items = getItems();
    if (!items.length) return;
    index = i;
    opener = openerEl || document.activeElement;
    show();
    dialog.showModal();
    closeBtn.focus();
  }

  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  closeBtn.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft')  { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    // Esc → <dialog> өөрөө 'cancel' → 'close' үүсгэнэ
  });

  // Арын (backdrop) хэсэг дээр дарвал хаана
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  dialog.addEventListener('close', () => {
    img.removeAttribute('src');
    if (opener && opener.isConnected) opener.focus();
    else document.getElementById('l11Grid')?.querySelector('button')?.focus();
    opener = null;
  });

  return { open };
}
