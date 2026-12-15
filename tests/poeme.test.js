// Poèmes : compte des syllabes, rimes, formes, suggestions et vers entiers.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');
const P = V.poeme;
const mesure = (t, compte = 'classique', v = 'fr') => P.analyse({ texte: t, forme: 'libre', compte, v }).lignes[0];
const pleines = A => A.lignes.filter(l => l.i >= 0);

const BELLAY = `Heureux qui, comme Ulysse, a fait un beau voyage,
Ou comme cestuy-là qui conquit la toison,
Et puis est retourné, plein d'usage et raison,
Vivre entre ses parents le reste de son âge !

Quand reverrai-je, hélas, de mon petit village
Fumer la cheminée, et en quelle saison
Reverrai-je le clos de ma pauvre maison,
Qui m'est une province, et beaucoup davantage ?`;

test('compte classique : e muet compté, élidé ou tombé, vers connus', () => {
  const vers = [
    ['Demain, dès l\'aube, à l\'heure où blanchit la campagne,', 12], ['Je partirai. Vois-tu, je sais que tu m\'attends.', 12],
    ['J\'irai par la forêt, j\'irai par la montagne.', 12], ['Je ne puis demeurer loin de toi plus longtemps.', 12],
    ['Seul, inconnu, le dos courbé, les mains croisées,', 12], ['Triste, et le jour pour moi sera comme la nuit.', 12],
    ['Mignonne, allons voir si la rose', 8], ['Sa robe de pourpre au soleil,', 8], ['Les sanglots longs', 4], ['De l\'automne', 3],
    ['Sous le pont Mirabeau coule la Seine', 10], ['Faut-il qu\'il m\'en souvienne', 6], ['La joie venait toujours après la peine', 10],
    ['Il pleure dans mon cœur', 6], ['Comme il pleut sur la ville ;', 6], ['D\'aller là-bas vivre ensemble !', 7], ['Au pays qui te ressemble !', 7],
    ['La cigale, ayant chanté', 7], ['Se trouva fort dépourvue', 7], ['Maître Corbeau, sur un arbre perché,', 10], ['Tenait en son bec un fromage.', 8],
    ['Ô temps, suspends ton vol ! et vous, heures propices,', 12], ['Je suis le ténébreux, le veuf, l\'inconsolé,', 12],
    ['Le prince d\'Aquitaine à la tour abolie :', 12], ['Ma seule étoile est morte, et mon luth constellé', 12], ['Porte le soleil noir de la Mélancolie.', 12],
    ['Souvent, pour s\'amuser, les hommes d\'équipage', 12], ['Prennent des albatros, vastes oiseaux des mers,', 12],
    ['Qui suivent, indolents compagnons de voyage,', 12], ['Le navire glissant sur les gouffres amers.', 12],
  ];
  for (const [t, n] of vers) assert.equal(mesure(t).n, n, t);
});

test('compte : -ent muet des verbes, clitiques après trait d\'union, h aspiré, compte oral', () => {
  assert.equal(mesure('Les portes ferment tard, ils ferment les fenêtres').n, 12);
  assert.equal(mesure('Quand reverrai-je, hélas, de mon petit village').n, 12);
  assert.equal(mesure('les vagues se taisent').n, 5);
  // « souvent » et « moment » gardent leur voyelle nasale : seuls les verbes ont un -ent muet.
  assert.equal(mesure('souvent le moment').n, 5);
  // h aspiré : pas d'élision du e devant « hibou », élision devant « homme ».
  assert.equal(mesure('une hache').n, 3);
  assert.equal(mesure('une heure').n, 2);
  // À l'oral, seules les voyelles prononcées comptent.
  assert.equal(mesure('la petite fille aime l\'hiver').n, 9);
  assert.ok(mesure('la petite fille aime l\'hiver', 'oral').n < 9);
  assert.equal(mesure('samedi je me promène', 'oral').n, mesure('samedi je me promène', 'oral', 'qc').n);
});

test('sonnet : mètre, rimes embrassées, césure et richesse', () => {
  const A = P.analyse({ texte: BELLAY, forme: 'sonnet', metre: 12, v: 'fr' }), L = pleines(A);
  assert.equal(A.vers, 8); assert.equal(A.fixe, 14); assert.equal(A.complet, false); assert.equal(A.faux, 0);
  assert.deepEqual(L.map(l => l.n), Array(8).fill(12));
  assert.equal(L.map(l => l.lettre).join(''), 'ABBAABBA');
  assert.deepEqual(L.map(l => l.rime), ['', '', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok']);
  assert.ok(L.every(l => l.ok && l.cesure === true), 'mesure ou césure');
  assert.ok(L[2].riche >= 2, 'raison et toison : rime au moins suffisante');
  assert.equal(L[4].br, true, 'le second quatrain ouvre une strophe');
});

test('rimes : fausse rime, même mot, vers trop long, vers en trop', () => {
  const o = { forme: 'distique', metre: 0, v: 'fr' };
  assert.equal(pleines(P.analyse({ ...o, texte: 'la mer est belle\nle ciel est gris' }))[1].rime, 'non');
  assert.equal(pleines(P.analyse({ ...o, texte: 'la mer est belle\nla nuit est belle' }))[1].rime, 'meme');
  assert.equal(pleines(P.analyse({ ...o, texte: 'un astre\ndes astres' }))[1].rime, 'meme', 'un mot et son pluriel ne riment pas');
  assert.equal(pleines(P.analyse({ ...o, texte: 'la mer est belle\nla tourterelle' }))[1].rime, 'ok');
  const H = P.analyse({ texte: 'la neige tombe sur la ville\nun\ndeux\ntrois', forme: 'haiku', v: 'fr' }), L = pleines(H);
  assert.equal(H.oral, true); assert.equal(L[0].cible, 5); assert.equal(L[0].ok, false); assert.equal(L[3].trop, true);
  assert.ok(H.faux >= 2);
});

test('formes : catalogue, mètres et forme sur mesure', () => {
  const ids = P.FORMES.map(f => f.id);
  for (const id of ['libre', 'haiku', 'tanka', 'distique', 'croise', 'embrasse', 'plates', 'alexandrins', 'tierce', 'sonnet', 'mesure']) assert.ok(ids.includes(id), id);
  assert.equal(P.FORMES.find(f => f.id === 'sonnet').metre, 12);
  assert.ok(P.FORMES.find(f => f.id === 'haiku').fixe && P.FORMES.find(f => f.id === 'haiku').oral);
  assert.ok(P.METRES.some(([n]) => n === 12) && P.METRES.some(([n]) => n === 8) && P.METRES[0][0] === 0);
  const A = P.analyse({ texte: 'le chat dort\nla nuit sort\n', forme: 'mesure', syllabes: '3 3', schema: 'AA', v: 'fr' }), L = pleines(A);
  assert.deepEqual(L.map(l => [l.n, l.cible, l.lettre, l.rime]), [[3, 3, 'A', ''], [3, 3, 'A', 'ok']]);
  assert.equal(A.complet, true);
  assert.equal(P.suggere({ texte: 'le chat dort\nla nuit sort\n', forme: 'mesure', syllabes: '3 3', schema: 'AA', v: 'fr' }).fini, true);
  // Sans forme, les rimes sont repérées et nommées d'elles-mêmes.
  const F = pleines(P.analyse({ texte: 'la mer est belle\nle ciel est gris\nla tourterelle\ns\'en va sans bruit', forme: 'libre', v: 'fr' }));
  assert.equal(F[0].lettre, F[2].lettre); assert.notEqual(F[0].lettre, F[1].lettre);
});

test('suggestions : la fin du vers tombe juste sur la mesure et sur la rime', () => {
  for (const v of ['fr', 'qc']) {
    const texte = BELLAY.split('\n').slice(0, 4).join('\n') + '\nQuand reverrai-je, hélas, de mon petit ';
    const o = { texte, forme: 'sonnet', metre: 12, v, seed: 3 }, S = P.suggere(o);
    assert.equal(S.vers, 5); assert.equal(S.total, 14); assert.equal(S.cible, 12); assert.equal(S.n, 10); assert.equal(S.reste, 2);
    assert.equal(S.lettre, 'A'); assert.equal(S.modele, 'voyage');
    assert.ok(S.fin.length >= 5, `${S.fin.length} fins de vers en ${v}`);
    for (const x of S.fin) {
      const l = pleines(P.analyse({ ...o, texte: P.colle(texte, x.t) }))[4];
      assert.equal(l.n, 12, x.t); assert.equal(l.rime, 'ok', x.t);
    }
    assert.ok(S.suite.length > 0, 'des mots plus courts pour continuer');
    assert.ok(P.suggere({ ...o, texte: texte.replace(/de mon petit $/, '') }).outils.length > 0, 'mots-outils après une virgule');
    // Même germe, mêmes propositions ; autre germe, autres propositions.
    assert.deepEqual(P.suggere(o), S);
    assert.notDeepEqual(P.suggere({ ...o, seed: 4 }).suite.map(x => x.t), S.suite.map(x => x.t));
  }
});

test('suggestions : accord avec ce qui précède, thème et mots choisis', () => {
  const o = { forme: 'libre', v: 'fr', seed: 1 };
  // Après « l' », des mots à initiale vocalique ; après « la », rien de masculin connu.
  const el = P.suggere({ ...o, texte: 'l\'' }).suite.map(x => x.t);
  assert.ok(el.length > 3 && el.every(t => /^[aeéèêiouyhâîôœ]/i.test(t)), el.join(', '));
  // Après « la », des noms féminins ; après « le », des noms masculins : aucune proposition commune.
  const apres = d => [1, 2, 3, 4].flatMap(seed => P.suggere({ ...o, seed, texte: d + ' ' }).suite.map(x => x.t.split(' ').pop()));
  const la = apres('la'), le = apres('le');
  assert.ok(la.length > 12 && le.length > 12);
  assert.ok(!la.some(t => le.includes(t)), 'propositions communes à « le » et « la »');
  assert.ok(!la.some(t => /(isme|oir)$/.test(t)), la.join(', '));
  assert.ok(!le.some(t => /(tion|esse|ité)$/.test(t)), le.join(', '));
  // Un thème oriente le vocabulaire ; un mot choisi revient dans les propositions, avec ses dérivés.
  const mer = P.suggere({ ...o, texte: '', theme: 'M' }).suite.map(x => x.t).join(' ');
  const cuisine = P.suggere({ ...o, texte: '', theme: V.sem.champs.find(f => /cuisine/.test(f.nom)).c }).suite.map(x => x.t).join(' ');
  assert.notEqual(mer, cuisine);
  const s = w => V.sem.sim(V.sem.vec(w, 'fr'), V.sem.vec('mer', 'fr'));
  const noms = P.suggere({ ...o, texte: 'la ', theme: 'M' }).suite.map(x => x.t);
  assert.ok(noms.filter(t => V.sem.lemme(t, 'fr') && s(t) > .5).length >= noms.length / 2, 'thème mer : ' + noms.join(', '));
  assert.ok(P.suggere({ ...o, texte: 'la ', mots: ['baleine'] }).suite.some(x => /baleine/.test(x.t)));
  // Un vers plein ne propose plus rien à ajouter.
  const plein = P.suggere({ texte: 'Heureux qui, comme Ulysse, a fait un beau voyage', forme: 'alexandrins', metre: 12, v: 'fr' });
  assert.equal(plein.reste, 0); assert.equal(plein.fin.length + plein.suite.length, 0);
});

test('vers entiers : mesure exacte, rime tenue, pas deux fois la même racine en fin de vers', () => {
  for (const v of ['fr', 'qc']) {
    const texte = BELLAY.split('\n').slice(0, 4).join('\n') + '\n', o = { texte, forme: 'sonnet', metre: 12, v, seed: 2, k: 5 };
    const L = P.vers(o);
    assert.ok(L.length >= 3, `${L.length} vers proposés en ${v}`);
    assert.deepEqual(P.vers(o), L, 'même germe, mêmes vers');
    for (const x of L) {
      const l = pleines(P.analyse({ ...o, texte: texte + x.vers }))[4];
      assert.equal(l.n, 12, x.vers); assert.equal(l.rime, 'ok', x.vers); assert.equal(x.n, 12);
    }
    assert.equal(new Set(L.map(x => x.vers.split(' ').pop().replace(/s$/, ''))).size, L.length, 'fins de vers variées : ' + L.map(x => x.vers).join(' / '));
    // Un début de vers est gardé tel quel et complété.
    const D = P.vers({ texte: 'Mon pays ', forme: 'plates', metre: 8, v, seed: 1, k: 4 });
    assert.ok(D.length > 0 && D.every(x => x.vers.startsWith('Mon pays ') && x.n === 8), D.map(x => x.vers).join(' / '));
    // Haïku : 5, 7, 5 à l'oral.
    const H = P.vers({ texte: '', forme: 'haiku', v, theme: 'M', seed: 1, k: 3 });
    assert.ok(H.length > 0 && H.every(x => x.n === 5), H.map(x => x.vers + ' ' + x.n).join(' / '));
  }
});

test('sonnet composé vers après vers : quatorze alexandrins, toutes les rimes justes', () => {
  let texte = '';
  const o = { forme: 'sonnet', metre: 12, v: 'fr', theme: 'M' };
  for (let i = 0; i < 14; i++) {
    const L = P.vers({ ...o, texte, seed: 11 + i, k: 3 });
    assert.ok(L.length > 0, `aucun vers proposé au vers ${i + 1}`);
    texte += L[0].vers + '\n' + (L[0].strophe ? '\n' : '');
  }
  const A = P.analyse({ ...o, texte }), L = pleines(A);
  assert.equal(A.vers, 14); assert.equal(A.complet, true); assert.equal(A.faux, 0, texte);
  assert.deepEqual(L.map(l => l.n), Array(14).fill(12));
  assert.equal(L.map(l => l.lettre).join(''), 'ABBAABBACCDEED');
  assert.equal(L.filter(l => l.rime === 'ok').length, 9);
  assert.equal(pleines(A).filter(l => l.br).length, 3, 'quatre strophes');
  assert.equal(P.suggere({ ...o, texte }).fini, true);
  assert.ok(!/undefined|NaN|null/.test(texte));
});

test('lecture : mots hors lexique lus par les règles, entrées vides ou étranges sans erreur', () => {
  assert.equal(P.dire('le chat', 'fr'), 'lə ʃa');
  assert.ok(P.dire('schtroumpf libellulé', 'fr').length > 5);
  for (const t of ['', '   ', '\n\n\n', '!!! ???', '12 34', 'a', '’', 'l\'', 'ééé-t-il', 'x'.repeat(300)]) {
    for (const forme of ['libre', 'sonnet', 'haiku', 'mesure', 'inconnue']) {
      const o = { texte: t, forme, v: 'fr', syllabes: 'x', schema: '??' };
      assert.doesNotThrow(() => { P.analyse(o); P.suggere(o); P.vers(o); }, `${JSON.stringify(t)} en ${forme}`);
    }
  }
  assert.equal(P.colle('le chat ', 'dort'), 'le chat dort');
  assert.equal(P.colle('le chat', 'dort'), 'le chat dort');
  assert.equal(P.colle('l\'', 'aube'), 'l\'aube');
});
