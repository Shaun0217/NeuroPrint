/* Starts the homepage film after the page is usable, and keeps the captions in step with it. */
const root = document.documentElement, $ = s => document.querySelector(s), reel = $('#reel');
const names = [...document.querySelectorAll('.names a')], now = $('.now'), turns = [...document.querySelectorAll('.turns p')], scenes = [...document.querySelectorAll('.scene')];
const range = p => [+(p.dataset.from || -1), +(p.dataset.until || 2)];

/* captions follow the scroll position even before (or without) the 3D */
let shown = -2;
function captions(i, u) {
  const k = i < 1 ? -1 : i > 1 ? 10 : Math.max(0, Math.min(9, Math.floor((u - .1) / .9 * 10.6 - .05)));
  if (k !== shown) {
    shown = k; names.forEach((a, j) => { a.classList.toggle('on', j === k); a.classList.toggle('done', j < k); });
    const a = names[Math.max(0, Math.min(9, k))]; now.style.setProperty('--c', getComputedStyle(a).getPropertyValue('--c')); now.firstElementChild.textContent = a.textContent; now.lastElementChild.textContent = a.dataset.job;
  }
  turns.forEach(p => { const s = scenes.indexOf(p.closest('.scene')), [a, b] = range(p), v = s < i ? 1 : s > i ? 0 : u; p.classList.toggle('on', v >= a && (v < b || (b > 1))); });
}
/* the height a scene is held at. Not innerHeight: on phones that changes while scrolling, when the browser bar slides away */
const pin = $('.pin'), held = () => pin.offsetHeight;
/* words fade out as their scene lets go, and in as the next one takes hold, so they never slide across the brain */
const pins = scenes.map(s => [...s.querySelectorAll('.cap, .past, .hold')]);
function fade(y, vh) {
  scenes.forEach((s, j) => {
    const top = s.offsetTop + reel.offsetTop, end = top + s.offsetHeight - vh;
    const a = Math.min(j ? 1 + (y - top) / (vh * .22) : 1, j < scenes.length - 1 ? 1 - (y - end) / (vh * (innerWidth < vh * .8 ? .08 : .24)) : 1), v = Math.max(0, Math.min(1, a));
    pins[j].forEach(e => { e.style.opacity = v; e.style.pointerEvents = v < .3 ? 'none' : ''; });
  });
}
/* the 3D could not run, or not smoothly: switch to the still version and stay at the same scene */
function toStills() {
  let k = 0; scenes.forEach((s, j) => { if (scrollY >= s.offsetTop + reel.offsetTop - innerHeight / 2) k = j; }); const inside = scrollY > 4 && scrollY < reel.offsetTop + reel.offsetHeight - innerHeight / 2;
  root.className = 'stills'; pins.flat().forEach(e => { e.style.opacity = e.style.pointerEvents = ''; }); document.querySelectorAll('.hold').forEach(h => { h.hidden = true; }); turns.forEach(p => p.classList.add('on'));
  if (inside) scrollTo(0, scenes[k].offsetTop + reel.offsetTop);
}
function follow() { if (root.classList.contains('stills')) return; const vh = held(), y = scrollY; if (root.classList.contains('film')) fade(y, vh); let i = 0; scenes.forEach((s, j) => { if (y >= s.offsetTop + reel.offsetTop - 1) i = j; }); scenes.forEach((s, j) => s.classList.toggle('here', j === i)); const s = scenes[i]; captions(i, Math.max(0, Math.min(1, (y - s.offsetTop - reel.offsetTop) / Math.max(1, s.offsetHeight - vh)))); }

if (root.classList.contains('film')) {
  follow(); addEventListener('scroll', follow, { passive: true }); addEventListener('resize', follow);
  /* keyboard: when a link inside a scene gets focus, go to where that scene is in place */
  addEventListener('focusin', e => {
    const s = e.target.closest('.scene'); if (!s || !e.target.matches(':focus-visible')) return;
    const top = s.offsetTop + reel.offsetTop, end = top + s.offsetHeight - held();
    if (scrollY < top - 2 || scrollY > end + 2) requestAnimationFrame(() => scrollTo(0, scrollY < top ? top : end));
  });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { if (e.matches) location.reload(); });
  const start = async () => {
    if (scrollY > reel.offsetTop + reel.offsetHeight) { addEventListener('scroll', () => load(), { once: true, passive: true }); return; }
    load();
  };
  let begun = false;
  const load = async () => {
    if (begun) return; begun = true;
    try {
      const { startFilm } = await import('./film.js');
      const film = await startFilm({ canvas: $('#screen'), scenes, crowd: window.NP_SITE.stats.models.value, onSlow: toStills });
      root.classList.add('live'); window.film = film;
      const holds = [...document.querySelectorAll('.hold')];
      holds.forEach(h => { h.hidden = false; h.addEventListener('click', () => { const p = film.pause(); holds.forEach(x => { x.textContent = p ? 'Play' : 'Pause'; }); }); });
    } catch (e) { console.warn('Showing still pictures instead of the 3D brain:', e.message); toStills(); }
  };
  const soon = () => (window.requestIdleCallback || (f => setTimeout(f, 200)))(start, { timeout: 1500 });
  document.readyState === 'complete' ? soon() : addEventListener('load', soon);
} else turns.forEach(p => p.classList.add('on'));
