// Lexique par racines : les formes et les prononciations viennent des règles, les mots inventés sont dosés.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');
const M = V.M;
const g2p = t => V.N(t.split(' ').map(w => M.g2p(w)).join(' '));
const PLD = new Set(['les', 'des', 'ces', 'mes', 'ses', 'tes']);

test('racines : la prononciation vient des règles, sauf quelques exceptions', () => {
  const all = V.ALLV.fr, diff = all.filter(e => e.p !== g2p(e.t));
  assert.ok(diff.length / all.length < 0.03, `${diff.length} exceptions sur ${all.length} : ${diff.map(e => e.t).join(', ')}`);
});

test('racines : verbes à l\'infinitif, tous conjugables', () => {
  const vs = V.ALLV.qc.filter(e => e.inf);
  assert.ok(vs.length > 150, `${vs.length} verbes`);
  for (const e of vs) {
    assert.match(e.t, /(?:er|ir|re|oir)$/, e.t);
    assert.ok(M.simple(e.t), e.t);
  }
});

for (const v of ['fr', 'qc']) {
  const inv = new Set([...V.INV[v].c, ...V.INV[v].v].map(x => x[0]));
  const D = V.derives(v), words = (k) => D[k].flatMap(e => e.m ? [e.m.t, e.f.t] : [e.t]);
  const derived = new Set(['NM', 'NF', 'ADJ', 'VT', 'VI', 'ADV'].flatMap(words));
  // Part des noms, adjectifs et adverbes de la phrase qui sont des dérivés : le moteur marque leur profondeur (d).
  const share = r => { const c = r.tokens.filter(t => !t.punct && !t.verbe && /\p{L}{4,}/u.test(t.t)); return c.filter(t => t.d).length / Math.max(1, c.length); };

  test(`${v} : mots dérivés dans l'inventaire et sans hiatus`, () => {
    assert.ok(derived.size > 3000, `${derived.size} dérivés`);
    const bad = [];
    for (const k of ['NM', 'NF', 'VT', 'VI', 'ADV']) for (const e of D[k]) {
      const ph = v === 'qc' ? e.phq : e.ph;
      if (ph.some(p => !inv.has(p))) bad.push(e.t);
    }
    assert.deepEqual(bad, []);
  });

  test(`${v} : le réglage dose les mots inventés`, () => {
    const mean = n => { let s = 0; for (let seed = 1; seed <= 30; seed++) s += share(V.gen({ groups: [['s', 'ʃ']], props: 2, orn: 2, den: 3, inv: n, v, seed })); return s / 30; };
    const a = mean(0), b = mean(20), c = mean(100);
    assert.equal(a, 0, 'des mots inventés à 0 %');
    assert.ok(b > 0.05 && b < 0.4, `20 % : ${b}`);
    assert.ok(c > 0.5 && c > 3 * b, `100 % : ${c}`);
  });

  test(`${v} : combinaisons de combinaisons dans les phrases, dicibles et reproductibles`, () => {
    let deep = 0, flat = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const o = { groups: [['p', 'b']], props: 2, orn: 2, den: 3, inv: 100, v, seed }, r = V.gen(o);
      assert.equal(V.gen(o).text, r.text, 'même germe, même phrase');
      for (const t of r.tokens) {
        if (t.d === 2) { deep++; assert.ok(!derived.has(t.t.toLowerCase()), `${t.t} est un dérivé simple`); assert.ok(t.ph.every(p => inv.has(p)), `${t.t} sort de l'inventaire`); }
        else if (t.d === 1) flat++;
      }
    }
    assert.ok(deep > 10 && flat > deep, `${deep} combinaisons de combinaisons pour ${flat} dérivés simples`);
    assert.ok(V.gen({ groups: [['p', 'b']], props: 2, orn: 2, inv: 0, v, seed: 3 }).tokens.every(t => !t.d), 'aucun mot inventé à 0 %');
  });

  test(`${v} : accords, pluriels et contractions`, () => {
    let pl = 0, sg = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const r = V.gen({ groups: [['p', 'b']], props: 2, orn: 3, den: 3, v, seed });
      if (/\bde (?:les|des|le)\b|\bà côté de des\b/.test(r.text)) assert.fail(`contraction manquée : ${r.text}`);
      for (const t of r.tokens.filter(t => t.verbe)) {
        if (t.pl) { pl++; assert.match(t.t, /(?:ent|ont)(?: |$)|^(?:ont|sont) /, `${t.t} dans ${r.text}`); }
        else { sg++; assert.doesNotMatch(t.t, /ent$|^(?:ont|sont) /, `${t.t} dans ${r.text}`); }
      }
      r.tokens.forEach((t, i) => { if (PLD.has(t.t.toLowerCase()) && r.tokens[i + 1]?.v0) assert.equal(t.sP, '‿', `liaison absente : ${r.text}`); });
    }
    assert.ok(pl > 20 && sg > 100, `${pl} pluriels, ${sg} singuliers`);
  });
}

test('qc : radical anglais conservé dans les formes conjuguées', () => {
  let seen = 0;
  for (let seed = 1; seed < 300 && seen < 2; seed++) {
    const r = V.gen({ groups: [[V.N('t͡ʃ')]], props: 2, orn: 0, den: 15, v: 'qc', inv: 0, seed });
    for (const t of r.tokens) if (t.verbe && /check|pitch|catch/.test(t.t)) { seen++; assert.ok(t.p.includes(V.N('t͡ʃ')), `${t.t} /${t.p}/`); }
  }
  assert.ok(seen > 0, 'aucun checker, pitcher ou catcher tiré');
});
