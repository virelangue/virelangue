// Tests de l'articulation : table des traits, syllabes, mesure, et effet du réglage « art » sur le tirage.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');
const A = V.art;

const sons = v => [...V.INV[v].c, ...V.INV[v].v].map(x => x[0]);
const moy = a => a.reduce((s, x) => s + x, 0) / a.length;
const mots = ipa => ipa.split(' ').map(w => ({ ph: V.toks(w) }));
const SCH = [['s', 'ʃ']];

test('table articulatoire : chaque son des deux inventaires a ses traits', () => {
  for (const v of ['fr', 'qc']) for (const p of sons(v)) {
    const f = A.trait(p);
    assert.ok(f, `${v} : ${p} sans traits`);
    assert.ok(A.decrit(p).length > 5, `${v} : ${p} sans description`);
    if (f.c) assert.ok(f.l >= 0 && f.l <= 6 && /^(occ|aff|fri|nas|liq|gli)$/.test(f.m), p);
    else assert.ok(f.h >= 0 && f.h <= 3 && f.l >= 0 && f.l <= 2, p);
  }
  assert.equal(A.trait('?'), null);
});

test('écart entre deux sons : nul pour le même son, symétrique, 9 entre consonne et voyelle', () => {
  for (const v of ['fr', 'qc']) { const S = sons(v); for (const a of S) for (const b of S) {
    const e = A.ecart(a, b);
    assert.equal(e, A.ecart(b, a), `${a} ${b}`);
    if (a === b) assert.equal(e, 0); else assert.ok(e >= 1, `${a} et ${b} confondus`);
    assert.ok(A.confusion(a, b) >= 0 && A.confusion(a, b) <= 1 && A.trajet(a, b) >= 0 && A.trajet(a, b) <= 1, `${a} ${b}`);
  } }
  for (const [a, b] of [['s', 'ʃ'], ['s', 'z'], ['p', 'b'], ['t', 'k'], ['y', 'u'], ['i', 'y'], ['e', 'ɛ'], ['ɛ̃', 'œ̃'], ['t', 't͡s'], ['i', 'ɪ'], ['a', 'aː']]) assert.equal(A.ecart(a, b), 1, `${a} ${b}`);
  for (const [a, b] of [['p', 'g'], ['ɑ̃', 'ɔ̃'], ['s', 'ʒ'], ['i', 'u'], ['f', 'z']]) assert.equal(A.ecart(a, b), 2, `${a} ${b}`);
  assert.equal(A.ecart('s', 'a'), 9);
});

test('confusion et trajet : s et ʃ se confondent, p et k font le grand trajet', () => {
  assert.equal(A.confusion('s', 'ʃ'), 1);
  assert.equal(A.confusion('s', 's'), 0);
  assert.equal(A.confusion('p', 'k'), .8);
  assert.equal(A.confusion('p', 'g'), .4);
  assert.equal(A.confusion('m', 'ʃ'), 0);
  assert.equal(A.trajet('p', 'k'), 1);
  assert.equal(A.trajet('a', 'u'), 1);
  assert.ok(A.trajet('s', 'ʃ') < .5 && A.trajet('p', 'ʁ') === 1 && A.trajet('s', 'a') === 0);
});

test('syllabes : attaque maximale, groupes consonne + liquide, semi-voyelles à l’attaque', () => {
  const s = ipa => A.syllabes(V.toks(ipa)).map(x => `${x.o.join('')}.${x.n}.${x.c.join('')}`).join(' ');
  assert.equal(s('saʃɑ̃'), 's.a. ʃ.ɑ̃.');
  assert.equal(s('sɛʃ'), 's.ɛ.ʃ');
  assert.equal(s('aʁʃitɛktyʁ'), '.a.ʁ ʃ.i. t.ɛ.k t.y.ʁ');
  assert.equal(s('tʁwa'), 'tʁw.a.');
  assert.equal(s('ɛkstʁa'), '.ɛ.ks tʁ.a.');
  assert.equal(s('atlas'), '.a.t l.a.s');
  assert.equal(s('fʁɥi'), 'fʁɥ.i.');
  assert.equal(s('pst'), 'pst..');
  assert.deepEqual(A.syllabes([]), []);
  // Tous les sons d'un mot se retrouvent dans ses syllabes, dans l'ordre.
  for (const v of ['fr', 'qc']) for (const e of V.ALLV[v].slice(0, 400)) {
    const ph = v === 'qc' ? e.phq : e.ph;
    assert.deepEqual(A.syllabes(ph).flatMap(x => [...x.o, ...(x.n ? [x.n] : []), ...x.c]), ph, e.t);
  }
});

test('sons voisins : à un trait d’écart des sons visés, dans l’inventaire de la variante', () => {
  const p = A.proches(['s', 'ʃ']).map(o => o.p);
  for (const x of ['z', 'ʒ', 't', 'f']) assert.ok(p.includes(x), x);
  assert.ok(!p.includes('s') && !p.includes('ʃ') && !p.includes('m'));
  assert.ok(A.proches(['t'], 'qc').some(o => o.p === V.N('t͡s')) && !A.proches(['t'], 'fr').some(o => o.p === V.N('t͡s')));
  assert.deepEqual(A.proches([]), []);
});

test('mesure : les virelangues classiques dépassent de loin une phrase ordinaire', () => {
  const m = ipa => A.mesure(mots(ipa), { groups: SCH });
  const seize = m('sɛz ʃɛz sɛʃ'), chiens = m('sɛ̃k ʃjɛ̃ ʃas si ʃa'), chasseur = m('œ̃ ʃasœʁ saʃɑ̃ ʃase sɑ̃ sɔ̃ ʃjɛ̃'), plat = m('lə ʃa dɔʁ syʁ sə sofa');
  assert.equal(seize.syl, 3);
  assert.equal(chiens.syl, 5);
  for (const c of [seize, chiens, chasseur]) assert.ok(c.art > .5 && c.alt >= 3, JSON.stringify(c));
  assert.ok(plat.art < .15 && plat.alt === 0, JSON.stringify(plat));
  // Une pause coupe l'enchaînement : s et ʃ de part et d'autre ne forment pas de passage serré.
  assert.equal(A.mesure([{ ph: V.toks('sa') }, { punct: 1, p: '|', ph: [] }, { ph: V.toks('ʃa') }], { groups: SCH }).alt, 0);
  assert.equal(A.mesure([{ ph: V.toks('sa') }, { ph: V.toks('ʃa') }], { groups: SCH }).alt, 1);
});

test('gen : avec articulation, même germe même phrase, sons de l’inventaire, mesure rendue', () => {
  for (const v of ['fr', 'qc']) {
    const inv = new Set(sons(v));
    for (const groups of [SCH, [['p', 't', 'k']], [['y', 'u'], ['ʁ', 'l']], []]) for (const ecarts of ['fins', 'grands']) {
      const o = { groups, props: 2, orn: 2, den: 5, seed: 7, v, art: 80, ecarts }, a = V.gen(o), b = V.gen(o);
      assert.equal(a.text, b.text);
      assert.equal(a.ipa, b.ipa);
      for (const t of a.tokens) for (const p of t.ph) assert.ok(inv.has(p), `${v} : ${p} dans « ${a.text} »`);
      const m = A.mesure(a.tokens, { groups, v, ecarts });
      assert.ok(Math.abs(m.art - a.score.art) < 1e-9 && m.syl === a.score.syl && m.alt === a.score.alt, a.text);
      assert.ok(a.score.syl > 0);
    }
  }
});

test('gen : à 0 % d’articulation, le choix des écarts ne change rien et la mesure est rendue quand même', () => {
  for (let seed = 1; seed <= 4; seed++) {
    const o = { groups: SCH, props: 1, orn: 1, den: 3, seed }, a = V.gen(o), b = V.gen({ ...o, art: 0, ecarts: 'grands' });
    assert.equal(a.text, b.text);
    assert.ok(a.score.syl > 0 && a.score.art >= 0 && a.score.alt >= 0);
  }
  // art est borné de 0 à 100.
  const o = { groups: SCH, props: 1, orn: 1, den: 5, seed: 3 };
  assert.equal(V.gen({ ...o, art: 250 }).text, V.gen({ ...o, art: 100 }).text);
  assert.equal(V.gen({ ...o, art: -5 }).text, V.gen({ ...o, art: 0 }).text);
});

test('gen : l’articulation serre les sons visés, à longueur égale', () => {
  const N = 10, dur = (o, n = N) => { const r = []; for (let seed = 1; seed <= n; seed++) r.push(V.gen({ ...o, seed })); return r; };
  for (const groups of [SCH, [['ʁ', 'l']], [['y', 'u']]]) {
    const o = { groups, props: 1, orn: 1, den: 3 }, sans = dur(o), avec = dur({ ...o, art: 100 });
    const a0 = moy(sans.map(r => r.score.art)), a1 = moy(avec.map(r => r.score.art));
    assert.ok(a1 > 1.5 * a0 && a1 > .3, `${JSON.stringify(groups)} : ${a0.toFixed(2)} puis ${a1.toFixed(2)}`);
    // Les mots sont pesés par la part de sons visés : la densité monte aussi.
    assert.ok(moy(avec.map(r => r.score.d)) > moy(sans.map(r => r.score.d)), JSON.stringify(groups));
    // La longueur ne dépend pas de la difficulté.
    const w = rs => moy(rs.map(r => r.tokens.filter(t => !t.punct).length));
    assert.ok(Math.abs(w(avec) - w(sans)) < 4, `${w(sans)} puis ${w(avec)} mots`);
  }
  // Phrases longues : l'enchaînement mot à mot tient encore, là où le tri des phrases candidates ne peut plus rien.
  const long = { groups: SCH, props: 4, orn: 5, den: 9 };
  const l0 = moy(dur(long, 3).map(r => r.score.art)), l1 = moy(dur({ ...long, art: 100 }, 3).map(r => r.score.art));
  assert.ok(l1 > 1.8 * l0, `phrases longues : ${l0.toFixed(2)} puis ${l1.toFixed(2)}`);
});

test('gen : sans son visé, tous les sons jouent, et les grands trajets ne donnent pas les écarts fins', () => {
  const N = 6, o = { groups: [], props: 1, orn: 1, den: 5 };
  const run = x => { const r = []; for (let seed = 1; seed <= N; seed++) r.push(V.gen({ ...o, ...x, seed })); return r; };
  const sans = run({}), fins = run({ art: 100 }), grands = run({ art: 100, ecarts: 'grands' });
  assert.ok(moy(fins.map(r => r.score.art)) > 1.3 * moy(sans.map(r => r.score.art)));
  const tr = rs => moy(rs.map(r => A.mesure(r.tokens, { ecarts: 'grands' }).art));
  assert.ok(tr(grands) > 1.3 * tr(fins), `${tr(fins).toFixed(2)} puis ${tr(grands).toFixed(2)}`);
  assert.ok(grands.some((r, i) => r.text !== fins[i].text));
});
