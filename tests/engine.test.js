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
      if (!r.text || /undefined|NaN|\bnull\b/.test(r.text + r.ipa)) bad.push(`texte invalide ${pr.t.join('/')}: ${r.text}`);
      for (const t of r.tokens) for (const ph of t.ph) if (!inv.has(ph)) bad.push(`phonème inconnu ${ph} dans ${t.t}`);
    }
    assert.deepEqual(bad, []);
  });

  test(`${v} : toutes les paires ensemble, réglage élevé, germe reproductible`, () => {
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
  const expected = { tutu: 't͡syt͡sy', petit: 'pət͡si', vite: 'vɪt', poutine: 'put͡sɪn', juge: 'ʒyːʒ', 'château': 'ʃɑto' };
  for (const [w, p] of Object.entries(expected)) assert.equal(qc[w], p, w);
});

// Allongement et diphtongaison du Québec : convention décrite en tête de qcw dans site/engine.js.
test('qc : allongement et diphtongaison en syllabe finale fermée', () => {
  const cases = [
    // voyelle longue devant /ʁ v z ʒ/ en syllabe finale fermée, diphtonguée
    ['père', 'pɛʁ', 'paɛ̯ʁ'], ['neige', 'nɛʒ', 'naɛ̯ʒ'], ['rose', 'ʁoz', 'ʁoʊ̯z'], ['bord', 'bɔʁ', 'bɑɔ̯ʁ'],
    ['porte', 'pɔʁt', 'pɑɔ̯ʁt'], ['cœur', 'kœʁ', 'kaœ̯ʁ'], ['char', 'ʃaʁ', 'ʃɑɔ̯ʁ'],
    // voyelle longue par nature, quelle que soit la consonne finale
    ['fête', 'fɛt', 'faɛ̯t'], ['laine', 'lɛn', 'laɛ̯n'], ['pâte', 'pat', 'pɑʊ̯t'], ['cause', 'koz', 'koʊ̯z'],
    ['neutre', 'nøtʁ', 'nøʏ̯tʁ'], ['monde', 'mɔ̃d', 'mõʊ̯̃d'], ['quinze', 'kɛ̃z', 'kẽɪ̯̃z'], ['humble', 'œ̃bl', 'œ̃ʏ̯̃bl'],
    // longues sans diphtongue
    ['lire', 'liʁ', 'liːʁ'], ['dur', 'dyʁ', 'd͡zyːʁ'], ['four', 'fuʁ', 'fuːʁ'], ['cave', 'kav', 'kaːv'],
    ['chèvre', 'ʃɛvʁ', 'ʃɛːvʁ'], ['fleuve', 'flœv', 'flœːv'], ['loge', 'lɔʒ', 'lɔːʒ'], ['lampe', 'lɑ̃p', 'lãːp'],
    ['trottoir', 'tʁɔtwaʁ', 'tʁɔtwɑːʁ'],
    // rien : syllabe ouverte, voyelle brève, voyelle relâchée, syllabe non finale, ê bref
    ['lait', 'lɛ', 'lɛ'], ['mettre', 'mɛtʁ', 'mɛtʁ'], ['patte', 'pat', 'pat'], ['botte', 'bɔt', 'bɔt'],
    ['vite', 'vit', 'vɪt'], ['château', 'ʃato', 'ʃɑto'], ['pâté', 'pate', 'pɑte'], ['soleil', 'sɔlɛj', 'sɔlɛj'], ['prête', 'pʁɛt', 'pʁɛt'],
    // chaque mot d'une locution a sa propre syllabe finale
    ['banc de neige', 'bɑ̃ d nɛʒ', 'bã d naɛ̯ʒ'],
  ];
  for (const [t, p, q] of cases) assert.equal(V.QC(p, t), V.N(q), t);
});

test('qc : une diphtongue ou une voyelle longue est un seul son', () => {
  assert.deepEqual(V.toks('paɛ̯ʁ'), ['p', 'aɛ̯', 'ʁ'].map(V.N));
  assert.deepEqual(V.toks('mõʊ̯̃d'), ['m', 'õʊ̯̃', 'd'].map(V.N));
  assert.deepEqual(V.toks('d͡zyːʁ'), ['d͡z', 'yː', 'ʁ'].map(V.N));
});

test('qc : longueur et diphtongue seulement sur la dernière voyelle de chaque mot', () => {
  const special = s => /[ː\u032f]/.test(s), bad = [];
  for (const e of V.ALLV.qc) for (const ch of e.pq.split(' ')) {
    const t = V.toks(ch), vi = t.map((s, i) => (/[aeiouyɑɛɔøœəɪʏʊ]/.test(s) ? i : -1)).filter(i => i >= 0);
    t.forEach((s, i) => { if (special(s) && i !== vi[vi.length - 1]) bad.push(`${e.t}:${ch}`); });
  }
  assert.deepEqual(bad, []);
});

test('fr : ni allongement ni diphtongue', () => {
  for (const e of V.ALLV.fr) assert.ok(!/[ː\u032f]/.test(e.p), e.t);
});

test('qc : retour vers la France des voyelles longues et des diphtongues', () => {
  const fr = new Set([...V.INV.fr.c, ...V.INV.fr.v].map(x => x[0]));
  for (const [p] of V.INV.qc.v) if (/[ː\u032f]/.test(p)) {
    const b = V.mapVar(p, 'fr');
    assert.ok(fr.has(b) || b === 'ɑ', `${p} → ${b}`);
  }
});
