import { tabIndexFromKey } from './pure.js';

/**
 * ARIA tabs (automatic activation, roving tabindex).
 * Tab/Shift+Tab → tablist руу орох/гарах, сумаар tab хооронд шилжинэ.
 */
export function initTabs({ tablist, panel, tabs, onChange }) {
  const buttons = tabs.map((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'l11-tab';
    b.id = `l11-tab-${t.id}`;
    b.dataset.tab = t.id;
    b.dataset.index = String(i);
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', panel.id);
    b.textContent = t.label;
    tablist.appendChild(b);
    return b;
  });

  let current = 0;

  function select(index, { focus = false } = {}) {
    current = index;
    buttons.forEach((b, i) => {
      const on = i === index;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1; // roving tabindex
      b.classList.toggle('active', on);
    });
    panel.setAttribute('aria-labelledby', buttons[index].id);
    if (focus) buttons[index].focus();
    onChange(tabs[index].id, index);
  }

  tablist.addEventListener('click', (e) => {
    const b = e.target.closest('[role="tab"]');
    if (b) select(Number(b.dataset.index));
  });

  tablist.addEventListener('keydown', (e) => {
    const next = tabIndexFromKey(e.key, current, buttons.length);
    if (next === null) return;
    e.preventDefault();
    select(next, { focus: true });
  });

  select(0);
  return { select, get current() { return current; } };
}
