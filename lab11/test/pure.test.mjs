import assert from 'node:assert/strict';
import {
  createCounter, toggleInSet, wrapIndex, tabIndexFromKey, filterByTab,
  stepIndex, captionText, escapeHtml, debounce,
} from '../js/lab11/pure.js';

// createCounter
const c = createCounter(5);
assert.equal(c.inc(), 6); assert.equal(c.dec(), 5); c.inc(); assert.equal(c.reset(), 5);
const c2 = createCounter(); c2.inc();
assert.equal(c.value(), 5); assert.equal(c2.value(), 1); // тусдаа closure

// toggleInSet (immutable)
const s = new Set(['a']);
const s2 = toggleInSet(s, 'b'); const s3 = toggleInSet(s2, 'a');
assert.deepEqual([...s], ['a']); assert.deepEqual([...s2], ['a', 'b']); assert.deepEqual([...s3], ['b']);
assert.notEqual(s, s2);

// wrapIndex
assert.equal(wrapIndex(4, 4), 0); assert.equal(wrapIndex(-1, 4), 3);
assert.equal(wrapIndex(-9, 4), 3); assert.equal(wrapIndex(2, 0), 0);

// tabIndexFromKey
assert.equal(tabIndexFromKey('ArrowRight', 3, 4), 0);
assert.equal(tabIndexFromKey('ArrowLeft', 0, 4), 3);
assert.equal(tabIndexFromKey('Home', 2, 4), 0);
assert.equal(tabIndexFromKey('End', 0, 4), 3);
assert.equal(tabIndexFromKey('a', 0, 4), null);

// filterByTab
const items = [{ category: 'a' }, { category: 'b' }, { category: 'a' }];
assert.equal(filterByTab(items, 'a').length, 2);
assert.equal(filterByTab(items, 'all').length, 3);
assert.notEqual(filterByTab(items, 'all'), items);

// lightbox
assert.equal(stepIndex(0, -1, 5), 4); assert.equal(stepIndex(4, 1, 5), 0);
assert.equal(captionText({ title: 'X', place: 'Y' }, 0, 3), '1 / 3 — X (Y)');
assert.equal(captionText(undefined, 0, 0), '');

// escapeHtml
assert.equal(escapeHtml('<img src=x onerror="a()">'), '&lt;img src=x onerror=&quot;a()&quot;&gt;');
assert.equal(escapeHtml("O'Neil & Co"), 'O&#39;Neil &amp; Co');
assert.equal(escapeHtml(null), '');

// debounce
let n = 0; const d = debounce(() => n++, 30);
d(); d(); d();
await new Promise((r) => setTimeout(r, 80));
assert.equal(n, 1);

console.log('✔ Бүх тест амжилттай');
