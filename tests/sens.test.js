// Vocabulaire par champs, micro base vectorielle et génération guidée par le sens.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');
const S = V.sem;
const near = (a, b) => Math.abs(a - b) < 1e-4;
const content = r => r.tokens.filter(t => !t.punct && /\p{L}{4,}/u.test(t.t));

test('lexique : plusieurs milliers de racines, chacune dans un champ', () => {
  assert.ok(V.LEXN.fr > 7000 && V.LEXN.qc > V.LEXN.fr, `${V.LEXN.fr} racines en France, ${V.LEXN.qc} au Québec`);
  assert.ok(S.champs.length >= 40, `${S.champs.length} champs`);
  assert.equal(S.axes, S.champs.length);
  assert.equal(new Set(S.champs.map(f => f.c)).size, S.champs.length, 'codes de champ en double');
  for (const v of ['fr', 'qc']) {
    // Tout nom, adjectif ou verbe du lexique est dans la base ; seuls les adverbes et les locutions n'y sont pas.
    const sans = V.ALLV[v].filter(e => !e.sv && !/ment$/.test(e.t) && !/\s/.test(e.t)).map(e => e.t);
    assert.ok(sans.length < 80, `${sans.length} mots sans champ : ${sans.slice(0, 30).join(', ')}`);
    assert.ok(S.taille(v) > 7000, `${S.taille(v)} lignes dans la base ${v}`);
    assert.ok(S.themes(v).length >= 40, `${S.themes(v).length} thèmes en ${v}`);
  }
  for (const w of ['mer', 'eau', 'arbre', 'heure', 'histoire', 'homme', 'soleil', 'chanson']) assert.ok(S.lemme(w, 'fr'), `${w} absent du lexique`);
});

test('h muet et h aspiré : élision devinée par les règles', () => {
  const je = inf => V.M.conjugue(inf).modes[0].temps[0].formes[0].t;
  for (const [inf, f] of [['habiter', "j'habite"], ['honorer', "j'honore"], ['hériter', "j'hérite"], ['hiberner', "j'hiberne"], ['harmoniser', "j'harmonise"], ['halluciner', "j'hallucine"], ['humer', "j'hume"],
    ['hurler', 'je hurle'], ['heurter', 'je heurte'], ['hisser', 'je hisse'], ['hâter', 'je hâte'], ['hocher', 'je hoche'], ['happer', 'je happe'], ['haleter', 'je halète']]) assert.equal(je(inf), f);
});

test('base vectorielle : vecteurs normés, proximité par champs', () => {
  for (const w of ['baleine', 'violon', 'chanter', 'rouge', 'neige']) {
    const x = S.vec(w, 'fr');
    assert.equal(x.length, S.axes);
    assert.ok(near(Math.hypot(...x), 1), `norme de ${w}`);
    assert.ok(near(S.sim(w, w), 1), `${w} proche de lui-même`);
  }
  const s = (a, b) => S.sim(a, b, 'fr');
  assert.ok(near(s('baleine', 'dauphin'), s('dauphin', 'baleine')), 'proximité symétrique');
  assert.ok(s('baleine', 'dauphin') > s('baleine', 'rivière') && s('baleine', 'rivière') > s('baleine', 'violon'), 'même champ, champ voisin, champ étranger');
  assert.ok(s('violon', 'piano') > s('violon', 'fête') && s('violon', 'fête') > s('violon', 'marteau'), 'musique, fête, outils');
  assert.equal(S.sim('zzzz', 'piano'), null, 'mot inconnu : pas de sens');
  assert.equal(S.vec({ champ: '?' }), null);
  assert.ok(near(S.sim({ champ: 'M' }, 'mer', 'fr'), S.sim('mer', { champ: 'M' }, 'fr')));
});

test('base vectorielle : voisins triés, stables, filtrés', () => {
  for (const v of ['fr', 'qc']) {
    const a = S.voisins('baleine', { v, k: 15 }), b = S.voisins('baleine', { v, k: 15 });
    assert.deepEqual(a, b);
    assert.equal(a.length, 15);
    assert.ok(!a.some(x => x.t === 'baleine'), 'le mot est son propre voisin');
    for (let i = 1; i < a.length; i++) assert.ok(a[i - 1].s >= a[i].s, 'voisins non triés');
    assert.ok(a.slice(0, 5).every(x => S.champsDe(x.t, v).some(f => f.c === 'M')), `voisins de baleine hors de la mer : ${a.slice(0, 5).map(x => x.t)}`);
    assert.ok(S.voisins('baleine', { v, cat: 'verbe', k: 8 }).every(x => x.cat === 'verbe'));
    assert.ok(!S.voisins('baleine', { v, sauf: [a[0].t] }).some(x => x.t === a[0].t));
  }
  assert.ok(S.voisins('poutine', { v: 'qc', k: 6 }).some(x => S.champsDe(x.t, 'qc').some(f => f.c === 'Q')), 'poutine sans voisin du Québec');
  assert.deepEqual(S.voisins('zzzz'), []);
  // Texte libre : la somme des mots reconnus, formes fléchies comprises.
  assert.equal(S.lemme('chantaient', 'fr'), 'chanter');
  assert.equal(S.lemme('généraux', 'fr'), 'général');
  assert.equal(S.lemme("l'océan", 'fr'), 'océan');
  assert.equal(S.lemme('les', 'fr'), null);
  const t = S.voisins('les vagues et les bateaux du port', { k: 10 });
  assert.ok(t.filter(x => S.champsDe(x.t, 'fr').some(f => f.c === 'M')).length >= 7, `texte marin : ${t.map(x => x.t)}`);
});

test('mot : champs et voisins d’un mot du lexique, rien pour un mot inventé', () => {
  const r = V.mot('baleine');
  assert.equal(r.sens.champs[0].nom, 'mer');
  assert.equal(r.sens.voisins.length, 12);
  assert.equal(V.mot('libelluler').sens, null);
  assert.ok(V.mot('chanter').sens.voisins.length > 0);
});

for (const v of ['fr', 'qc']) {
  const o = { groups: [['p', 'b']], props: 2, orn: 2, v };
  // Part des mots pleins de la phrase qui relèvent du champ c.
  const part = (c, p) => { let a = 0, b = 0; for (let seed = 1; seed <= 30; seed++) for (const t of content(V.gen({ ...o, ...p, seed }))) { const l = S.champsDe(t.t, v); if (l.length) { b++; if (l.some(f => f.c === c)) a++; } } return a / b; };

  test(`${v} : le thème et le réglage Sens orientent le vocabulaire`, () => {
    const fort = part('M', { theme: 'M', sens: 100 }), moyen = part('M', { theme: 'M', sens: 60 }), nul = part('M', { theme: 'M', sens: 0 });
    assert.ok(nul < 0.08, `sans sens : ${nul}`);
    assert.ok(moyen > 0.25 && moyen > 5 * nul, `60 % : ${moyen}`);
    assert.ok(fort > moyen && fort > 0.6, `100 % : ${fort}`);
  });

  test(`${v} : thème rendu, tiré avec le germe, absent sur demande`, () => {
    assert.deepEqual(V.gen({ ...o, theme: 'M', seed: 3 }).theme, { c: 'M', nom: 'mer' });
    const a = V.gen({ ...o, seed: 3 }), b = V.gen({ ...o, seed: 3 });
    assert.ok(S.themes(v).includes(a.theme.c), 'thème tiré hors de la liste');
    assert.deepEqual(a.theme, b.theme);
    assert.equal(a.text, b.text);
    assert.ok(new Set(Array.from({ length: 30 }, (_, i) => V.gen({ ...o, seed: i + 1 }).theme.c)).size > 10, 'thèmes tirés trop peu variés');
    assert.equal(V.gen({ ...o, theme: '-', seed: 3 }).theme, null);
    assert.equal(V.gen({ ...o, sens: 0, theme: 'M', seed: 3 }).theme, null);
    assert.ok(V.gen({ ...o, theme: 'M', seed: 3 }).score.sem > 0.3, 'cohérence non mesurée');
    // Sans thème, les mots s'attirent entre eux : proximité moyenne des mots pleins de la phrase, deux à deux.
    const lie = p => { let t = 0, n = 0; for (let seed = 1; seed <= 20; seed++) { const w = content(V.gen({ ...o, ...p, seed })).map(k => S.vec(k.t, v)).filter(Boolean); for (let i = 0; i < w.length; i++) for (let j = 0; j < i; j++) { t += S.sim(w[i], w[j]); n++; } } return t / n; };
    const avec = lie({ theme: '-', sens: 100 }), sans = lie({ sens: 0 });
    assert.ok(avec > 3 * sans && avec > 0.4, `proximité moyenne : ${avec} avec le sens, ${sans} sans`);
  });

  test(`${v} : même germe, même phrase, quel que soit ce qui a été généré avant`, () => {
    const p = { ...o, seed: 11, inv: 40, theme: '' }, a = V.gen(p);
    V.gen({ groups: [['k', 'g']], seed: 5, inv: 100, v: v === 'fr' ? 'qc' : 'fr' }); V.gen({ ...o, seed: 12, theme: 'M', inv: 100 }); V.compte(v, 5);
    const b = V.gen(p);
    assert.equal(a.text, b.text); assert.equal(a.ipa, b.ipa);
  });

  test(`${v} : le réglage Enfilades dose les chaînes de « de » et de « et »`, () => {
    const ENF = /\b(?:de|du|des|d'|et|mais|puis|alors|car)\b|, /g, AUTRES = /\b(?:qui|comme|que|qu'|pour|sans|avant de|afin de|à force de|en \p{L}+ant|quand|lorsque|dès que|tandis que|pendant que|parce que|puisque)\b/gu;
    const taux = (enf, re) => { let n = 0, w = 0; for (let seed = 1; seed <= 40; seed++) { const r = V.gen({ groups: [['s', 'ʃ']], props: 2, orn: 3, v, seed, enf }); n += (r.text.match(re) || []).length; w += r.text.split(' ').length; } return n / w; };
    const e0 = taux(0, ENF), e25 = taux(25, ENF), e100 = taux(100, ENF), a0 = taux(0, AUTRES), a100 = taux(100, AUTRES);
    assert.ok(e100 > 2 * e0 && e25 < e100 && e25 >= e0 * 0.9, `enfilades : ${e0} à 0 %, ${e25} à 25 %, ${e100} à 100 %`);
    assert.ok(a0 > 4 * a100 && a0 > 0.1, `autres tournures : ${a0} à 0 %, ${a100} à 100 %`);
  });

  test(`${v} : peu de répétitions dans une longue phrase`, () => {
    let d = 0, n = 0;
    for (let seed = 1; seed <= 20; seed++) { const w = content(V.gen({ groups: [['s', 'ʃ']], props: 4, orn: 5, den: 9, v, seed })).filter(t => !t.verbe).map(t => t.t.toLowerCase().replace(/s$/, '')); d += new Set(w).size; n += w.length; }
    assert.ok(d / n > 0.75, `${d} mots distincts sur ${n}`);
  });
}

test('compte des dérivés : par tranches, même total que d’un seul coup', () => {
  let c, n = 0;
  do { c = V.compte('qc', 20); n++; assert.ok(n < 5000, 'compte sans fin'); } while (!c.fini);
  assert.ok(n > 1, 'une seule tranche');
  assert.equal(c.n, V.nDerives('qc'));
  assert.ok(c.n > 50000, `${c.n} dérivés`);
  assert.deepEqual(V.compte('qc', 1), { n: c.n, fini: true });
});
