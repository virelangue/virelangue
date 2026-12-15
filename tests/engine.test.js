// Tests du moteur. Ils chargent site/engine.js, le fichier même que la page sert.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');

const inventory = v => new Set([...V.INV[v].c, ...V.INV[v].v].map(x => x[0]));

test('version semver', () => {
  assert.match(V.VERSION, /^\d+\.\d+\.\d+$/);
});

for (const v of ['fr', 'qc']) {
  test(`${v} : chaque phonème du lexique est dans l'inventaire`, () => {
    const inv = inventory(v), bad = [];
    for (const e of V.ALLV[v]) for (const p of (v === 'qc' ? e.phq : e.ph)) if (!inv.has(p)) bad.push(`${e.t}:${p}`);
    assert.deepEqual(bad, []);
  });

  test(`${v} : génération sur tous les préréglages et niveaux`, () => {
    const inv = inventory(v), bad = [];
    for (const pr of V.PRESETS[v]) for (const [props, orn, den] of [[1, 0, 2], [1, 1, 3], [2, 2, 5], [4, 5, 9]]) {
      const r = V.gen({ groups: [pr.t], props, orn, den, v, seed: 7919 });
      if (!r.text || /undefined|NaN|null/.test(r.text + r.ipa)) bad.push(`texte invalide ${pr.t.join('/')}: ${r.text}`);
      for (const t of r.tokens) for (const ph of t.ph) if (!inv.has(ph)) bad.push(`phonème inconnu ${ph} dans ${t.t}`);
    }
    assert.deepEqual(bad, []);
  });

  test(`${v} : toutes les paires ensemble, réglage élevé, graine reproductible`, () => {
    const groups = V.PRESETS[v].map(p => p.t);
    const a = V.gen({ groups, props: 8, orn: 10, den: 15, v, seed: 42 });
    const b = V.gen({ groups, props: 8, orn: 10, den: 15, v, seed: 42 });
    assert.ok(a.tokens.length >= 50, `trop court : ${a.tokens.length} jetons`);
    assert.equal(a.text, b.text);
    assert.equal(a.ipa, b.ipa);
  });
}

test('qc : transcriptions de référence', () => {
  const qc = Object.fromEntries(V.ALLV.qc.map(e => [e.t, e.pq]));
  const expected = { tutu: 't͡syt͡sy', petit: 'pət͡si', vite: 'vɪt', poutine: 'put͡sɪn', juge: 'ʒyʒ', 'château': 'ʃɑto' };
  for (const [w, p] of Object.entries(expected)) assert.equal(qc[w], p, w);
});
