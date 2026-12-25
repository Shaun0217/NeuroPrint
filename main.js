/* Shared by every page: the phone menu, and the reading level switch on region pages. */

function menu(open) {
  const m = document.getElementById('menu-overlay'), b = document.getElementById('menu-toggle');
  if (!m || !b) return;
  m.classList.toggle('active', open);
  b.setAttribute('aria-expanded', open);
  b.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  document.documentElement.style.overflow = open ? 'hidden' : '';
}
function toggleMenu() { menu(!document.getElementById('menu-overlay').classList.contains('active')); }
function closeMenu() { menu(false); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.querySelector('#menu-overlay.active')) { menu(false); document.getElementById('menu-toggle').focus(); }
});
document.addEventListener('click', e => { if (e.target.closest('#menu-overlay a')) menu(false); });
matchMedia('(min-width: 1101px)').addEventListener('change', e => { if (e.matches) menu(false); });

/* region pages: plain language or scientific detail */
function showText(type) {
  document.querySelectorAll('.text-panel').forEach(p => p.classList.toggle('active', p.id === type));
  document.querySelectorAll('.toggle-buttons button').forEach(b => { const on = b.id === 'btn-' + type; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
}
