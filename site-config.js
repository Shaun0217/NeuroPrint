/* Every number on the site comes from this file. Change it here and the homepage,
   the teacher page and the scene with one brain per model all follow. */
window.NP_SITE = {
  stats: {
    models:   { value: 40,   suffix: '',  label: 'models printed and given out' },
    schools:  { value: 19,   suffix: '',  label: 'schools' },
    students: { value: 400,  suffix: '',  label: 'students, roughly' },
    regions:  { value: 10,   suffix: '',  label: 'brain regions explained' }
  }
};
(function () {
  function fill() {
    var s = window.NP_SITE.stats;
    document.querySelectorAll('[data-stat]').forEach(function (e) { var x = s[e.dataset.stat]; if (x) e.textContent = x.value.toLocaleString('en-US') + x.suffix; });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fill) : fill();
})();
