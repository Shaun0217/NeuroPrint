/* Every number on the site comes from this file. Change it here and the homepage, the press page,
   the teacher page and the 30-model scene all follow.

   CHECK THESE (Shaun):
   - models:   the live site said 40 before this redesign ("Correct impact metrics: 40 models", commit fe680e7).
   - clinics:  the live site did not mention clinics at all.
   - schools and students match what was live. */
window.NP_SITE = {
  stats: {
    models:   { value: 30,   suffix: '',  label: 'models printed and given out', check: 'Live site said 40.' },
    schools:  { value: 19,   suffix: '',  label: 'schools' },
    clinics:  { value: 3,    suffix: '',  label: 'clinics', check: 'New. Not on the live site.' },
    students: { value: 2000, suffix: '+', label: 'students reached' },
    regions:  { value: 10,   suffix: '',  label: 'brain regions explained' }
  },
  /* TODO (Shaun): towns or states where models are, for example ['Memphis, TN', 'Oxford, MS'].
     Shown under the numbers on the homepage and press page. Nothing is shown while this is empty. */
  places: []
};
(function () {
  function fill() {
    var s = window.NP_SITE.stats, p = window.NP_SITE.places;
    document.querySelectorAll('[data-stat]').forEach(function (e) { var x = s[e.dataset.stat]; if (x) e.textContent = x.value.toLocaleString('en-US') + x.suffix; });
    document.querySelectorAll('[data-places]').forEach(function (e) { e.hidden = !p.length; if (p.length) e.textContent = p.join(', '); });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fill) : fill();
})();
