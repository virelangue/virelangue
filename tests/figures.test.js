// Tests des figures de diction : paronymes voisins, amas et jonctions, voyelles tournantes.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');
const A = V.art;

const moy = a => a.reduce((s, x) => s + x, 0) / a.length;
const mots = ipa => ipa.split(' ').map(w => ({ ph: V.toks(w) }));
const paro = (a, b) => A.paronyme(V.toks(a), V.toks(b));
const mes = (ipa, groups = []) => A.mesure(mots(ipa), { groups });
const serie = (o, n) => { const r = []; for (let seed = 1; seed <= n; seed++) r.push(V.gen({ props: 1, orn: 1, den: 5, art: 60, ...o, seed })); return r; };
const BASE = { groups: [['s', 'ʃ']], props: 1, orn: 1, den: 5, art: 60 };

test('paronyme : deux mots à un son près, et rien pour les mots courts, identiques ou plus éloignés', () => {
  // chasse et chausse : une voyelle remplacée.
  assert.ok(paro('ʃas', 'ʃos') >= .7);
  // Plus les deux sons se confondent, plus la paire vaut : sac et chaque (un trait) devant sac et lac.
  assert.equal(paro('sak', 'ʃak'), 1);
  assert.ok(paro('sak', 'ʃak') > paro('sak', 'lak') && paro('sak', 'lak') >= .7);
  assert.equal(paro('kʁy', 'kʁi'), 1);
  // Un son ajouté ou retiré : trou et trouve.
  assert.equal(paro('tʁu', 'tʁuv'), .6);
  assert.equal(paro('tʁuv', 'tʁu'), .6);
  // Symétrique.
  for (const [a, b] of [['ʃas', 'ʃos'], ['sak', 'lak'], ['pɔʁt', 'pɔst']]) assert.equal(paro(a, b), paro(b, a));
  // Ni homophones, ni mots de moins de trois sons, ni deux sons d'écart.
  assert.equal(paro('ʃas', 'ʃas'), 0);
  assert.equal(paro('sa', 'ʃa'), 0);
  assert.equal(paro('saʃe', 'suʃɛ'), 0);
  assert.equal(paro('ʃas', 'ʃosɔ̃'), 0);
});

test('mesure : compte des paronymes voisins, des jonctions, des amas et des voyelles tournantes', () => {
  // « chasse, chausse » : un paronyme, et s puis ch à la jonction.
  const a = mes('ʃas ʃos');
  assert.equal(a.par, 1); assert.equal(a.jon, 1);
  // « sèche chose », « seize sous » : la même consonne redoublée, ou deux consonnes à un trait d'écart.
  assert.equal(mes('sɛʃ ʃoz', [['s', 'ʃ']]).jon, 1);
  assert.equal(mes('sɛz su').jon, 1);
  // Une voyelle entre deux mots : pas de jonction.
  assert.equal(mes('la pi a ɔ̃ ni o').jon, 0);
  // « trois tortues trottaient » : tr puis t, t puis tr.
  const t = mes('tʁwa tɔʁty tʁɔtɛ', [['t', 'ʁ']]);
  assert.ok(t.ama >= 3, 'amas : ' + t.ama);
  // « pruneau cru, pruneau cuit » dit d'un souffle : pr juste après cr. Seules deux syllabes voisines comptent.
  assert.ok(mes('pʁyno kʁy pʁyno kɥi').ama >= 1);
  assert.equal(mes('pʁyno kʁy').ama, 0);
  // Aucun amas sans groupe de consonnes.
  assert.equal(mes('la pi a ɔ̃ ni o').ama, 0);
  // « ton thé t'a-t-il ôté ta toux » : t devant six voyelles.
  const v = mes('tɔ̃ te ta til ote ta tu', [['t']]);
  assert.ok(v.voy >= 5, 'voyelles tournantes : ' + v.voy);
  assert.equal(v.par, 0);
  // La même syllabe redite ne tourne pas.
  assert.equal(mes('ta ta ta ta').voy, 0);
  // Une pause coupe tout : rien ne se compte d'un souffle à l'autre.
  const p = A.mesure([{ ph: V.toks('ʃas') }, { punct: 1, p: '|', ph: [] }, { ph: V.toks('ʃos') }]);
  assert.equal(p.par, 0); assert.equal(p.jon, 0);
});

test('gen : figures à zéro, les phrases sont celles du moteur sans figures, et les comptes sont rendus quand même', () => {
  for (const o of [BASE, { ...BASE, art: 0 }, { groups: [], props: 2, orn: 2, den: 3, art: 100, ecarts: 'grands' }, { ...BASE, v: 'qc' }]) for (let seed = 1; seed <= 3; seed++) {
    const a = V.gen({ ...o, seed }), b = V.gen({ ...o, seed, paronymes: 0, amas: 0, voyelles: 0 });
    assert.equal(a.text, b.text);
    for (const k of ['par', 'jon', 'ama', 'voy']) assert.ok(Number.isInteger(a.score[k]) && a.score[k] >= 0, k);
  }
  // Chaque réglage est borné de 0 à 100.
  const o = { ...BASE, seed: 3 };
  for (const k of ['paronymes', 'amas', 'voyelles']) {
    assert.equal(V.gen({ ...o, [k]: 250 }).text, V.gen({ ...o, [k]: 100 }).text, k);
    assert.equal(V.gen({ ...o, [k]: -5 }).text, V.gen(o).text, k);
  }
});

test('gen : même germe, même phrase, avec les figures comme sans', () => {
  const o = { ...BASE, seed: 7, paronymes: 100, amas: 100, voyelles: 100 };
  assert.equal(V.gen(o).text, V.gen(o).text);
  assert.equal(V.gen({ ...o, v: 'qc' }).text, V.gen({ ...o, v: 'qc' }).text);
  assert.ok(V.gen({ ...o, v: 'qc' }).text.length > 5);
});

test('gen : les paronymes rapprochent des mots à un son près, sans chasser les sons visés', () => {
  const N = 10;
  for (const groups of [[['s', 'ʃ']], []]) {
    const sans = serie({ groups }, N), avec = serie({ groups, paronymes: 100 }, N);
    const p0 = moy(sans.map(r => r.score.par)), p1 = moy(avec.map(r => r.score.par));
    assert.ok(p1 > 2 * p0 && p1 >= 1.5, `${JSON.stringify(groups)} : ${p0.toFixed(2)} puis ${p1.toFixed(2)} paronymes par phrase`);
    if (groups.length) assert.ok(moy(avec.map(r => r.score.d)) > .85 * moy(sans.map(r => r.score.d)), 'densité des sons visés');
    assert.ok(avec.some((r, i) => r.text !== sans[i].text));
  }
});

test('gen : les amas et jonctions multiplient les groupes de consonnes et les rencontres entre mots', () => {
  const N = 10, f = r => r.score.ama + r.score.jon;
  for (const groups of [[['t', 'ʁ']], [['p', 't', 'k']]]) {
    const sans = serie({ groups }, N), avec = serie({ groups, amas: 100 }, N);
    const a0 = moy(sans.map(f)), a1 = moy(avec.map(f));
    assert.ok(a1 > 1.5 * a0 && a1 >= 3, `${JSON.stringify(groups)} : ${a0.toFixed(2)} puis ${a1.toFixed(2)} amas et jonctions par phrase`);
    assert.ok(moy(avec.map(r => r.score.d)) > .8 * moy(sans.map(r => r.score.d)), 'densité des sons visés');
  }
});

test('gen : les voyelles tournantes font tourner les voyelles derrière la consonne visée', () => {
  const N = 10;
  for (const groups of [[['t']], []]) {
    const sans = serie({ groups }, N), avec = serie({ groups, voyelles: 100 }, N);
    const v0 = moy(sans.map(r => r.score.voy)), v1 = moy(avec.map(r => r.score.voy));
    assert.ok(v1 > 1.5 * v0 && v1 >= 4, `${JSON.stringify(groups)} : ${v0.toFixed(2)} puis ${v1.toFixed(2)} voyelles tournantes par phrase`);
    if (groups.length) assert.ok(moy(avec.map(r => r.score.d)) > .9 * moy(sans.map(r => r.score.d)), 'densité des sons visés');
  }
});

test('gen : les trois figures ensemble tiennent sur une phrase longue et dans les deux variantes', () => {
  for (const v of ['fr', 'qc']) {
    const r = V.gen({ groups: [['s', 'ʃ']], props: 4, orn: 5, den: 9, art: 80, paronymes: 100, amas: 100, voyelles: 100, v, seed: 2 });
    assert.ok(r.text.length > 100 && r.score.syl > 30, v);
    assert.ok(r.score.par + r.score.jon + r.score.ama + r.score.voy > 5, v);
  }
});
