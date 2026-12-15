// Tests du moteur, sans dépendance : node tests/engine.js site/index.html
'use strict';
const fs = require('fs'), vm = require('vm');
const file = process.argv[2] || 'site/index.html';
const html = fs.readFileSync(file, 'utf8');
const m = html.match(/<script id="engine">([\s\S]*?)<\/script>/);
if (!m) { console.error('script#engine introuvable'); process.exit(1); }
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(m[1], ctx);
const V = ctx.window.VL;
let fails = 0;
const fail = (...a) => { fails++; console.error('ÉCHEC', ...a); };

// Aucun appel réseau : la page doit rester autonome.
const net = html.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')
  .match(/(?:src|href)\s*=\s*["']\s*(?:https?:)?\/\/|fetch\(|XMLHttpRequest|WebSocket|@import/g);
if (net) fail('référence réseau', net);

for (const v of ['fr', 'qc']) {
  const inv = new Set([...V.INV[v].c, ...V.INV[v].v].map(x => x[0]));
  // Chaque phonème du lexique doit être dans l'inventaire de la variante.
  for (const e of V.ALLV[v]) for (const p of (v === 'qc' ? e.phq : e.ph))
    if (!inv.has(p)) fail(v, 'phonème hors inventaire', e.t, p);
  // Génération sur tous les préréglages et plusieurs niveaux.
  const levels = [[1, 0, 2], [1, 1, 3], [2, 2, 5], [4, 5, 9]];
  for (const pr of V.PRESETS[v]) for (const [props, orn, den] of levels) {
    let r;
    try { r = V.gen({ groups: [pr.t], props, orn, den, v, seed: 7919 }); }
    catch (e) { fail(v, pr.t.join('/'), props, orn, den, e.message); continue; }
    if (!r.text || /undefined|NaN|null/.test(r.text + r.ipa)) fail(v, 'texte invalide', r.text);
    for (const t of r.tokens) for (const ph of t.ph) if (!inv.has(ph)) fail(v, 'phonème généré inconnu', ph, t.t);
  }
  // Toutes les paires ensemble, réglage élevé.
  const all = V.PRESETS[v].map(p => p.t);
  const a = V.gen({ groups: all, props: 8, orn: 10, den: 15, v, seed: 42 });
  if (!a.text || a.tokens.length < 50) fail(v, 'génération extrême trop courte', a.tokens.length);
  // Reproductibilité : même graine, même phrase.
  const b = V.gen({ groups: all, props: 8, orn: 10, den: 15, v, seed: 42 });
  if (a.text !== b.text) fail(v, 'graine non reproductible');
  console.log(v, 'entrées', V.LEXN[v], 'préréglages', V.PRESETS[v].length);
}

// Quelques transcriptions québécoises de référence.
const qc = Object.fromEntries(V.ALLV.qc.map(e => [e.t, e.pq]));
const expect = { tutu: 't͡syt͡sy', petit: 'pət͡si', vite: 'vɪt', poutine: 'put͡sɪn', juge: 'ʒyʒ', 'château': 'ʃɑto' };
for (const [w, p] of Object.entries(expect))
  if (qc[w] !== undefined && qc[w] !== p) fail('qc', w, 'attendu', p, 'obtenu', qc[w]);

if (fails) { console.error(fails, 'échec(s)'); process.exit(1); }
console.log('moteur : OK');
