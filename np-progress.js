/* NeuroPrint passport: remembers, on this device only, which regions were opened
   and which labs were finished. Nothing is sent anywhere. */
(function () {
  const KEY = 'neuroprint.passport.v1';
  const blank = () => ({ regions: {}, labs: {}, checks: {} });
  function load() {
    try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return blank(); }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: carry on without saving */ } }
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  window.NPPassport = {
    REGIONS: ['prefrontal', 'frontal', 'motor', 'somatosensory', 'parietal', 'temporal', 'occipital', 'callosum', 'cerebellum', 'brainstem'],
    LABS: {
      tours: { name: 'Signal Tours', href: 'signal_tours.html' },
      cases: { name: 'Case Files', href: 'case_files.html' },
      find: { name: 'Find It', href: 'find_it.html' },
      neuron: { name: 'Neuron Lab', href: 'neuron_lab.html' },
      split: { name: 'Split-Brain Lab', href: 'split_brain.html' },
      body: { name: 'Body Map', href: 'body_map.html' },
      perception: { name: 'Perception Lab', href: 'perception_lab.html' },
      quiz: { name: 'Anatomy Quiz', href: 'brain_quiz.html' }
    },
    get: load,
    /* returns true the first time a region is stamped */
    stamp(id) { const s = load(); if (s.regions[id]) return false; s.regions[id] = today(); save(s); return true; },
    finish(id) { const s = load(); if (s.labs[id]) return false; s.labs[id] = today(); save(s); return true; },
    check(id, score) { const s = load(); s.checks[id] = Math.max(s.checks[id] || 0, score); save(s); },
    count() { const s = load(); return this.REGIONS.filter(r => s.regions[r]).length; },
    reset() { try { localStorage.removeItem(KEY); } catch (e) { /* nothing stored */ } }
  };
})();
