/* Site audit. No dependencies, no build: `node tools/audit.mjs` checks this folder
   against tools/audit-baseline.json (what was live before the redesign).
   `node tools/audit.mjs --snapshot` rewrites the baseline from the current files. */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), BASE = path.join(ROOT, 'tools/audit-baseline.json');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 16);
const has = f => fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).isFile();
export const pages = () => [...fs.readdirSync(ROOT).filter(f => f.endsWith('.html')), ...(has('brain-explorer/index.html') ? ['brain-explorer/index.html'] : [])].sort();
const attrs = s => Object.fromEntries([...s.matchAll(/([\w-]+)(?:\s*=\s*"([^"]*)")?/g)].map(m => [m[1], m[2] ?? '']));

function scan() {
  const out = { routes: {}, downloads: {}, forms: {}, external: {}, internal: {} };
  for (const f of pages()) {
    const h = read(f).replace(/<!--[\s\S]*?-->/g, '');
    out.routes[f] = { title: (h.match(/<title>([\s\S]*?)<\/title>/) || [])[1]?.trim(), ids: [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]) };
    const urls = [...h.matchAll(/(?:href|src|action)\s*=\s*"([^"]+)"/g), ...h.matchAll(/location\.href\s*=\s*'([^']+)'/g), ...h.matchAll(/\[\s*'([\w-]+\.html(?:#[\w-]*)?)'/g)].map(m => m[1].replace(/&amp;/g, '&'));
    for (const u of urls) {
      if (/^(data:|javascript:)/.test(u) || u.includes('${')) continue;
      if (/^(https?:|mailto:|tel:)/.test(u)) { if (!/^https:\/\/neuroprint\.info/.test(u)) (out.external[u] ??= []).push(f); continue; }
      (out.internal[f] ??= []).push(u);
      if (/\.pdf$/.test(u)) (out.downloads[u.replace(/^\.\.\//, '')] ??= []).push(f);
    }
    for (const m of h.matchAll(/<form([^>]*)>([\s\S]*?)<\/form>/g)) {
      const a = attrs(m[1]); if (!a.action) continue;
      out.forms[f] = { action: a.action, method: a.method, fields: [...m[2].matchAll(/<(input|select|textarea)([^>]*)>/g)].map(x => { const t = attrs(x[2]); return { name: t.name, type: t.type || x[1], required: 'required' in t, ...(t.type === 'hidden' ? { value: t.value } : {}) }; }) };
    }
  }
  for (const k of ['external', 'downloads', 'internal']) for (const u in out[k]) out[k][u] = [...new Set(out[k][u])].sort();
  out.files = Object.fromEntries(fs.readdirSync(ROOT).filter(f => /\.(pdf|png|jpe?g|webp|glb|txt|xml)$/.test(f) || f === 'CNAME').sort().map(f => [f, sha(f)]));
  return out;
}

const now = scan();
if (process.argv.includes('--snapshot')) { fs.writeFileSync(BASE, JSON.stringify(now, null, 1)); console.log('baseline written:', Object.keys(now.routes).length, 'routes'); process.exit(); }
const was = JSON.parse(fs.readFileSync(BASE, 'utf8')), bad = []; let n = 0;
/* removed on purpose, at the owner's request */
const REMOVED = /^digital_sat_/;
const ok = (c, m) => { n++; if (!c) bad.push(m); };
for (const r in was.routes) ok(has(r), `route gone: /${r}`);
for (const d in was.downloads) { ok(has(d), `download gone: ${d}`); ok(now.downloads[d], `download no longer linked: ${d}`); }
for (const f in was.files) { if (REMOVED.test(f)) { ok(!has(f), `should be deleted: ${f}`); continue; } ok(has(f), `file gone: ${f}`); if (/\.(pdf|glb)$|^CNAME$|brain_regions/.test(f) && has(f)) ok(sha(f) === was.files[f], `file changed: ${f}`); }
for (const f in was.forms) ok(JSON.stringify(now.forms[f]) === JSON.stringify(was.forms[f]), `form changed: ${f}`);
for (const u in was.external) if (!/jsdelivr|googleapis|gstatic/.test(u)) ok(now.external[u], `external link gone: ${u}`);
/* every internal link and anchor resolves (extensionless included, as GitHub Pages serves them) */
for (const f in now.internal) for (const u of now.internal[f]) {
  const [p, hash] = u.split('?')[0].split('#'); let t = p ? path.normalize(path.join(path.dirname(f), p)) : f;
  if (t.endsWith('/') || t === '.') t = path.join(t, 'index.html'); if (!has(t) && has(t + '.html')) t += '.html';
  ok(has(t), `broken link in ${f}: ${u}`);
  if (hash && now.routes[t] && !read(t).match(new RegExp(`(id="${hash}"|['"]${hash}['"]|[{,\\s]${hash}:)`)) && !(t.startsWith('brain-explorer') && read('brain-explorer/content.js').includes(`id:'${hash}'`)) && !(t === 'brain_3d.html' && read('brain-engine.js').includes(`'${hash}'`))) ok(false, `missing anchor in ${f}: ${u}`);
}
/* 3D code never on region or teacher pages; stats in the HTML match the config */
const REGION = ['frontal-lobe', 'prefrontal-cortex', 'motor_cortex', 'somatosensory_cortex', 'parietal', 'temporal', 'occipital', 'corpus_callosum', 'cerebellum', 'brainstem'].map(x => x + '.html');
for (const f of [...REGION, 'resources.html']) ok(!/three|brain-engine|brain-data|\.glb|film\.js|\.bin|brain\.js/.test([...read(f).matchAll(/<(?:script|link)[^>]*>/g)].map(m => m[0]).join('')), `3D code on ${f}`);
if (has('site-config.js')) {
  const cfg = {}; new Function('window', 'document', read('site-config.js'))(cfg, { readyState: 'loading', addEventListener() {} }); const S = cfg.NP_SITE.stats;
  for (const f of pages()) for (const m of read(f).matchAll(/data-stat="(\w+)"[^>]*>([^<]*)</g)) ok(S[m[1]] && S[m[1]].value.toLocaleString('en-US') + (S[m[1]].suffix || '') === m[2].trim(), `stat ${m[1]} in ${f} says "${m[2]}"`);
}
console.log(bad.length ? 'PROBLEMS\n  ' + bad.join('\n  ') : 'All good.', `\n${n} checks, ${bad.length} problems.`); process.exit(bad.length ? 1 : 0);
