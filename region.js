/* Adds to every region page: a passport stamp, read-aloud, a three-question check,
   and links to the next region and to related labs. The page works without it. */
(function () {
  const ORDER = NPPassport.REGIONS;
  const LABS = {
    prefrontal:    [['perception_lab.html#stroop', 'Try the Stroop test'], ['signal_tours.html#resist', 'Follow a resisted impulse']],
    frontal:       [['signal_tours.html#read', 'Follow a word from page to speech'], ['case_files.html', 'Diagnose a patient']],
    motor:         [['body_map.html', 'Explore the body map'], ['signal_tours.html#catch', 'Follow the signal: catching a ball']],
    somatosensory: [['body_map.html', 'Explore the body map'], ['signal_tours.html#hot', 'Follow a burned finger']],
    parietal:      [['perception_lab.html#change', 'Test your attention'], ['case_files.html', 'Diagnose a patient']],
    temporal:      [['signal_tours.html#song', 'Follow a song into memory'], ['case_files.html', 'Diagnose a patient']],
    occipital:     [['perception_lab.html#blindspot', 'Find your blind spot'], ['perception_lab.html#lines', 'Measure an illusion']],
    callosum:      [['split_brain.html', 'Run the split-brain experiment'], ['signal_tours.html#lefthand', 'Follow a signal across the bridge']],
    cerebellum:    [['signal_tours.html#catch', 'Follow the signal: catching a ball'], ['case_files.html', 'Diagnose a patient']],
    brainstem:     [['signal_tours.html#hot', 'Follow a burned finger'], ['neuron_lab.html', 'See how a nerve fires']]
  };

  const tag = document.currentScript, id = tag.dataset.region, topic = NP.TOPICS[id];
  const column = document.querySelector('[data-region-body]'), tools = document.getElementById('tools');
  if (!topic || !column) return;

  const css = document.createElement('style');
  css.textContent = `
    .rg-check{margin-top:56px;padding-top:36px;border-top:1px solid var(--line)}
    .rg-check h2{font-size:1.6rem;margin-bottom:6px}
    .rg-q{margin-top:28px;border:0;padding:0;min-width:0}
    .rg-q legend{font-weight:500;font-size:1.08rem;line-height:1.45;color:var(--ink);margin-bottom:12px;padding:0}
    .rg-q .opts{display:grid;gap:8px}
    .rg-q button{display:block;width:100%;min-height:48px;text-align:left;font:400 1rem/1.45 var(--sans);color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:4px;padding:12px 16px;cursor:pointer}
    .rg-q button:hover:not(:disabled){border-color:var(--ink)}
    .rg-q button:disabled{cursor:default;color:var(--faint)}
    .rg-q button.right{border-color:var(--good);background:var(--good-bg);color:var(--good)}
    .rg-q button.wrong{border-color:var(--bad);background:var(--bad-bg);color:var(--bad)}
    .rg-why{margin:10px 0 0}
    .rg-next{margin-top:52px;border-top:1px solid var(--line)}
    .rg-next a{display:flex;justify-content:space-between;gap:20px;align-items:baseline;padding:16px 0;border-bottom:1px solid var(--line);text-decoration:none}
    .rg-next a:hover{text-decoration:underline}
    .rg-next a span{font-weight:350;font-size:.95rem;color:var(--soft);text-align:right}`;
  document.head.appendChild(css);

  /* ---------- stamp + read aloud ---------- */
  const fresh = NPPassport.stamp(id), n = NPPassport.count();
  if ('speechSynthesis' in window) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-secondary'; b.textContent = 'Read it to me';
    const stop = () => { speechSynthesis.cancel(); b.textContent = 'Read it to me'; b.dataset.on = ''; };
    b.addEventListener('click', () => {
      if (b.dataset.on) return stop();
      const paras = [document.querySelector('h1'), ...document.querySelectorAll('.job, .say, .text-panel.active p')].map(p => p.textContent.trim());
      b.dataset.on = '1'; b.textContent = 'Stop';
      /* one utterance per paragraph: long single utterances cut off in Chrome */
      paras.forEach((t, i) => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = 'en-US'; u.rate = 0.96;
        if (i === paras.length - 1) u.onend = stop;
        speechSynthesis.speak(u);
      });
    });
    document.querySelectorAll('.toggle-buttons button').forEach(t => t.addEventListener('click', stop));
    window.addEventListener('pagehide', stop);
    tools.appendChild(b);
  }
  const st = document.createElement('span');
  st.className = 'rg-stamp';
  st.innerHTML = `${fresh ? 'New stamp collected.' : 'Already stamped.'} <a href="passport.html">Passport: ${n} of 10 regions</a>`;
  tools.insertAdjacentElement('afterend', st);

  /* ---------- check ---------- */
  const pool = NP.QUESTIONS.filter(q => q.topic === id);
  const box = document.createElement('section');
  box.className = 'rg-check';
  column.appendChild(box);
  function build() {
    const set = [...NP.shuffle(pool.filter(q => q.tier === 1)).slice(0, 2), ...NP.shuffle(pool.filter(q => q.tier === 2)).slice(0, 1)];
    let done = 0, right = 0;
    box.innerHTML = '<h2>Check yourself</h2><p class="rg-lead">Three quick questions. The last one is harder.</p>';
    set.forEach(q => {
      const f = document.createElement('fieldset');
      f.className = 'rg-q';
      f.innerHTML = `<legend>${q.q}</legend><div class="opts"></div><p class="rg-why" aria-live="polite"></p>`;
      const opts = f.querySelector('.opts');
      NP.shuffle(q.a).forEach(a => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = a;
        b.addEventListener('click', () => {
          const ok = a === q.a[0];
          opts.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === q.a[0]) x.classList.add('right'); });
          if (!ok) b.classList.add('wrong');
          f.querySelector('.rg-why').textContent = (ok ? 'Correct. ' : 'Not quite. ') + q.why;
          done++; right += ok;
          if (done === set.length) finish(right, set.length);
        });
        opts.appendChild(b);
      });
      box.appendChild(f);
    });
  }
  function finish(right, total) {
    NPPassport.check(id, right);
    box.querySelector('.rg-lead').textContent = `You got ${right} of ${total}.`;
    const again = document.createElement('button');
    again.type = 'button'; again.className = 'btn btn-secondary'; again.style.marginTop = '22px';
    again.textContent = 'Try different questions';
    again.addEventListener('click', () => { build(); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    box.appendChild(again);
  }
  build();

  /* ---------- where to go next ---------- */
  const next = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];
  const nav = document.createElement('nav');
  nav.className = 'rg-next';
  nav.setAttribute('aria-label', 'Keep exploring');
  nav.innerHTML = LABS[id].map(([h, t]) => `<a href="${h}">${t}<span>Interactive lab</span></a>`).join('') +
    `<a href="${NP.TOPICS[next].href}">${NP.TOPICS[next].name}<span>Next region</span></a>`;
  column.appendChild(nav);
})();
