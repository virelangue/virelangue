// Tests de la tenue des groupes choisis : niveau de tenue d'un mot, plancher d'un groupe, réglage rigueur de 0 à 100.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');
const A = V.art;

const niv = (ipa, g) => A.tenue(V.toks(ipa), g);
const pleins = r => r.tokens.filter(k => k.plein || k.verbe);
const COURT = { props: 1, orn: 1, den: 3, art: 30 };
const serie = (o, n) => { const r = []; for (let seed = 1; seed <= n; seed++) r.push(V.gen({ ...COURT, ...o, seed })); return r; };
const part = rs => rs.reduce((s, r) => s + r.score.ten, 0) / rs.reduce((s, r) => s + r.score.pl, 0);

test('tenue : niveau d\'un mot pour un groupe, de 0 (aucun) à 4 (soudés)', () => {
  assert.deepEqual(A.TENUES, ['aucun', 'présent', 'ensemble', 'voisins', 'soudés']);
  const tr = ['t', 'ʁ'];
  assert.equal(niv('tʁɛ', tr), 4);          // « très » : soudés, dans l'ordre du groupe
  assert.equal(niv('lɛtʁ', tr), 4);         // « lettre »
  assert.equal(niv('paʁti', tr), 3);        // « parti » : « rt », à l'envers du groupe, compte comme voisins
  assert.equal(niv('tiʁe', tr), 3);         // « tirer » : un son d'écart
  assert.equal(niv('tapiʁ', tr), 2);        // « tapir » : ensemble, mais loin
  assert.equal(niv('tapi', tr), 1);         // « tapis » : un seul des deux sons
  assert.equal(niv('ami', tr), 0);
  assert.equal(niv('paʁti', ['ʁ', 't']), 4); // l'ordre choisi fait le groupe
  assert.equal(niv('saʃɛ', ['s', 'ʃ']), 3);  // « sachet »
  assert.equal(niv('sɔs', ['s']), 1);        // un groupe d'un seul son ne dépasse pas 1
  assert.equal(niv('tɛt', ['t']), 1);
  assert.equal(niv('apt', ['p', 't', 'k']), 4);
  assert.equal(niv('akt', ['p', 't', 'k']), 3); // « kt » : k est nommé après t
  assert.equal(niv('', tr), 0);
});

test('tenue : le plancher d\'un groupe est le niveau que le lexique tient dans les noms, les verbes et les adjectifs', () => {
  assert.equal(A.exige(['t', 'ʁ'], 'fr'), 4);
  assert.equal(A.exige(['t', 'ʁ'], 'qc'), 4);
  assert.equal(A.exige(['k', 'u'], 'fr'), 4);
  assert.equal(A.exige(['p', 't', 'k'], 'fr'), 3);
  assert.equal(A.exige(['s', 'ʃ'], 'fr'), 1);   // trop peu de verbes et d'adjectifs portent les deux sons
  assert.equal(A.exige(['s'], 'fr'), 1);
  assert.equal(A.exige(['ʔ'], 'fr'), 0);        // son absent du lexique : groupe hors de portée
  // Tous les jeux de sons livrés ont un plancher, dans leur variante.
  for (const v of ['fr', 'qc']) for (const p of V.PRESETS[v]) assert.ok(A.exige(p.t, v) >= 1, v + ' ' + p.k);
});

test('gen : rigueur à zéro, les phrases sont celles du moteur sans rigueur, et la tenue est comptée quand même', () => {
  for (const o of [{ groups: [['s', 'ʃ']] }, { groups: [['t', 'ʁ']], art: 0 }, { groups: [['p', 't', 'k']], v: 'qc', props: 2, orn: 2 }]) for (let seed = 1; seed <= 3; seed++) {
    const a = V.gen({ ...COURT, ...o, seed }), b = V.gen({ ...COURT, ...o, seed, rigueur: 0 });
    assert.equal(a.text, b.text);
    const s = a.score, n = pleins(a).length;
    assert.equal(s.pl, n);
    assert.ok(s.ten >= 0 && s.ten <= s.pl);
    assert.equal(s.niv.reduce((x, y) => x + y, 0), n);
    assert.equal(s.grps, 1);
    assert.ok(s.grp === 0 || s.grp === 1);
  }
  // Borné de 0 à 100, et sans effet sans son ciblé.
  const o = { ...COURT, groups: [['t', 'ʁ']], seed: 3 };
  assert.equal(V.gen({ ...o, rigueur: 250 }).text, V.gen({ ...o, rigueur: 100 }).text);
  assert.equal(V.gen({ ...o, rigueur: -5 }).text, V.gen(o).text);
  const libre = V.gen({ ...COURT, groups: [], seed: 3, rigueur: 100 });
  assert.equal(libre.text, V.gen({ ...COURT, groups: [], seed: 3 }).text);
  assert.equal(libre.score.grps, 0);
  assert.equal(libre.score.ten, 0);
});

test('gen : même germe, même phrase, à toute rigueur', () => {
  for (const rigueur of [30, 60, 100]) for (const v of ['fr', 'qc']) {
    const o = { ...COURT, groups: [['t', 'ʁ'], ['k', 'l']], props: 2, orn: 2, v, seed: 7, rigueur };
    assert.equal(V.gen(o).text, V.gen(o).text);
  }
});

test('gen : à 100 % de rigueur, chaque nom, adjectif, verbe et adverbe tient un groupe choisi à son plancher', () => {
  const cas = [[['t', 'ʁ']], [['s', 'ʃ']], [['p', 't', 'k']], [['k', 'u']], [['i', 'y', 'u']], [['s']], [['t', 'ʁ'], ['k', 'l']]];
  for (const v of ['fr', 'qc']) for (const groups of cas) for (const long of [0, 1]) for (let seed = 1; seed <= 3; seed++) {
    const r = V.gen({ ...(long ? { props: 2, orn: 3, den: 5, art: 60, paronymes: 100 } : COURT), groups, v, seed, rigueur: 100 });
    const id = `${v} ${groups.map(g => g.join(' ')).join(' + ')} germe ${seed}${long ? ' (longue)' : ''} : ${r.text}`;
    const mots = pleins(r);
    assert.ok(mots.length >= 2, id);
    for (const k of mots) assert.ok(groups.some(g => A.tenue(k.ph, g) >= A.exige(g, v)), `« ${k.t} » ne tient aucun groupe. ${id}`);
    assert.equal(r.score.ten, r.score.pl, id);
    // Les mots outils restent libres : il y en a, et ils ne comptent pas.
    assert.ok(r.tokens.some(k => !k.punct && !k.plein && !k.verbe), id);
  }
});

test('gen : la part des mots qui tiennent le groupe monte avec la rigueur', () => {
  const g = { groups: [['t', 'ʁ']] };
  const p0 = part(serie(g, 12)), p50 = part(serie({ ...g, rigueur: 50 }, 12)), p100 = part(serie({ ...g, rigueur: 100 }, 12));
  assert.ok(p0 < .6, 'sans rigueur ' + p0);
  assert.ok(p50 > p0 + .15, `à 50 % : ${p50}, sans : ${p0}`);
  assert.ok(p50 >= .5, 'à 50 % ' + p50);
  assert.equal(p100, 1);
});

test('gen : quand le plancher est bas, la rigueur vise plus haut là où la liste le permet', () => {
  // /s ʃ/ : le plancher est « présent », mais les noms ont de quoi tenir les deux sons voisins (« sachet », « chasseur »).
  const voisins = rs => rs.reduce((s, r) => s + r.score.niv[3] + r.score.niv[4], 0) / rs.reduce((s, r) => s + r.score.pl, 0);
  const g = { groups: [['s', 'ʃ']] };
  const v0 = voisins(serie(g, 12)), v100 = voisins(serie({ ...g, rigueur: 100 }, 12));
  assert.ok(v100 > v0 + .3, `voisins à 100 % : ${v100}, sans : ${v0}`);
  assert.ok(v100 > .6, 'voisins à 100 % ' + v100);
});

test('gen : avec plusieurs groupes, la rigueur les tient tous dans la phrase', () => {
  const g = { groups: [['t', 'ʁ'], ['k', 'l']], props: 2, orn: 2 };
  const couv = rs => rs.reduce((s, r) => s + r.score.grp, 0) / rs.reduce((s, r) => s + r.score.grps, 0);
  const c100 = couv(serie({ ...g, rigueur: 100 }, 8));
  assert.equal(c100, 1);
  for (const r of serie({ ...g, rigueur: 100 }, 3)) assert.equal(r.score.grps, 2);
});

test('mesure : la tenue d\'une phrase se recompte sur ses mots', () => {
  const r = V.gen({ ...COURT, groups: [['t', 'ʁ']], seed: 5, rigueur: 100 }), m = A.mesure(r.tokens, { groups: [['t', 'ʁ']] });
  assert.equal(m.pl, r.score.pl);
  assert.equal(m.ten, r.score.ten);
  assert.deepEqual(m.niv, r.score.niv);
  assert.equal(m.grp, 1);
  // Sans marque de mot plein, rien n'est compté.
  assert.equal(A.mesure([{ ph: V.toks('tʁɛ') }], { groups: [['t', 'ʁ']] }).pl, 0);
  assert.equal(A.mesure([{ ph: V.toks('tʁɛ'), plein: 1 }], { groups: [['t', 'ʁ']] }).ten, 1);
});
