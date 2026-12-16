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
  // Après « la », des noms féminins ; après « le », des noms masculins : aucune proposition commune,
  // hors un adjectif placé devant le nom qui a la même forme aux deux genres (le vaste…, la vaste…).
  const apres = d => [1, 2, 3, 4].flatMap(seed => P.suggere({ ...o, seed, texte: d + ' ' }).suite.map(x => x.t.split(' ').pop()));
  const la = apres('la'), le = apres('le');
  assert.ok(la.length > 12 && le.length > 12);
  assert.deepEqual(la.filter(t => le.includes(t) && V.mot(t).cat !== 'adjectif'), [], 'propositions communes à « le » et « la »');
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

// ---------- morphèmes, mots et parasynthétiques dans les poèmes ----------
const neufs = L => L.filter(x => x.neo).map(x => x.t);
const large = { k: { suite: 40, fin: 20 } };

test('morphèmes : catalogue, part de mots inventés, familles choisies', () => {
  assert.ok(P.MORPHEMES.length >= 25);
  for (const m of P.MORPHEMES) assert.ok(m.id && m.nom && m.sens, JSON.stringify(m));
  for (const id of ['re', 'dé', 'esque', 'eur', 'age', 'ité', 'dim']) assert.ok(P.MORPHEMES.some(m => m.id === id), id);
  assert.equal(new Set(P.MORPHEMES.map(m => m.id)).size, P.MORPHEMES.length);
  // Les formants viennent des catalogues, chacun sous l'identifiant du sien ; les intensifs suivent ceux du socle.
  for (const [c, n] of [['fr_FR', 13], ['med', 23], ['meca', 10], ['techno', 12], ['ornitho', 18], ['ortho', 21]]) assert.equal(P.MORPHEMES.filter(m => m.savant === c).length, n, c);
  for (const id of ['maxi', 'mini', 'archi', 'super']) assert.ok(P.MORPHEMES.some(m => m.id === id && !m.savant), id);
  for (const id of ['hyper', 'hypo', 'ophilie', 'ophobie', 'oscope', 'oscopie', 'ographe', 'ographie']) assert.ok(P.MORPHEMES.some(m => m.id === id && m.savant), id);
  assert.ok(P.MORPHEMES.filter(m => !m.savant).length >= 25);
  for (const v of ['fr', 'qc']) {
    const o = { ...large, forme: 'libre', theme: 'M', v, seed: 1 };
    // Sans part demandée ni mot choisi, rien d'inventé : le vocabulaire actuel reste seul.
    assert.deepEqual(neufs(P.suggere({ ...o, texte: '' }).suite), []);
    assert.deepEqual(neufs(P.suggere({ ...o, texte: '', inventes: 0, morphemes: ['re', 'esque'] }).suite), []);
    // La part dose les mots inventés, qui restent en complément des mots du lexique.
    const n20 = neufs(P.suggere({ ...o, texte: 'la baleine ', inventes: 20 }).suite).length, n100 = neufs(P.suggere({ ...o, texte: 'la baleine ', inventes: 100 }).suite).length;
    assert.ok(n20 > 0 && n20 < 40 && n100 > n20, `${v} : ${n20} puis ${n100}`);
    // Un morphème choisi est le seul à servir ; choisir sans donner de part suffit à en proposer.
    for (const inv of [100, undefined]) {
      const esque = neufs(P.suggere({ ...o, texte: 'la baleine est ', inventes: inv, morphemes: ['esque'] }).suite);
      assert.ok(esque.length >= 5, `${v} : ${esque}`);
      assert.ok(esque.every(t => /esques?$/.test(t)), `${v} : ${esque}`);
    }
    // Des verbes inventés, conjugués et accordés au sujet ; deux préfixes choisis s'empilent.
    let tous = [];
    for (let seed = 1; seed < 9; seed++) tous = tous.concat(neufs(P.suggere({ ...o, seed, texte: 'les marins ', inventes: 100, morphemes: ['re', 'dé'] }).suite));
    assert.ok(tous.length > 40, `${v} : ${tous.length}`);
    assert.ok(tous.every(t => /^(?:qui )?(?:r|d)[a-zàâéèêëîïôöûüç]+ent$/.test(t)), `${v} : ${tous.filter(t => !/^(?:qui )?(?:r|d)[a-zàâéèêëîïôöûüç]+ent$/.test(t))}`);
    assert.ok(tous.some(t => /^(?:qui )?(?:red[ée]|rér|dér[ée]|dére)/.test(t)), `${v} : aucun préfixe empilé dans ${tous.slice(0, 30)}`);
  }
});

test('mots inventés : compte et rime justes, même lecture dans une page neuve', () => {
  const chemin = require.resolve('../site/engine.js');
  for (const v of ['fr', 'qc']) {
    const o = { forme: 'sonnet', metre: 12, v, theme: 'M', inventes: 100 };
    // Une fin de vers proposée tombe juste, mot inventé ou non.
    const debut = 'la baleine est ', o8 = { ...o, ...large, forme: 'libre', metre: 8, texte: debut, seed: 4 }, S = P.suggere(o8);
    assert.ok(S.fin.length >= 2 && S.fin.some(x => x.neo), `${v} : ${S.fin.map(x => x.t)}`);
    for (const x of S.fin) assert.equal(pleines(P.analyse({ ...o8, texte: P.colle(debut, x.t) }))[0].n, 8, x.t);
    assert.deepEqual(P.suggere(o8), S, 'reproductible');
    // Un sonnet entier, puis sa relecture par un moteur qui n'a rien suggéré : mêmes comptes, mêmes rimes.
    let texte = '';
    for (let i = 0; i < 14; i++) {
      const L = P.vers({ ...o, texte, seed: 40 + i, k: 3 });
      assert.ok(L.length > 0, `${v} : aucun vers proposé au vers ${i + 1}`);
      texte += L[0].vers + '\n' + (L[0].strophe ? '\n' : '');
    }
    const A = P.analyse({ ...o, texte });
    assert.equal(A.vers, 14); assert.equal(A.faux, 0, texte);
    const mots = texte.match(/[a-zàâäéèêëîïôöûüùçœæ]{4,}/g), inv = mots.filter(w => !P.nature(w, v).lexique);
    assert.ok(inv.length >= 8, `${v} : ${inv.length} mots inventés dans\n${texte}`);
    delete require.cache[chemin];
    const B = require(chemin).poeme.analyse({ ...o, texte });
    assert.equal(B.faux, 0, texte);
    assert.deepEqual(pleines(B).map(l => [l.n, l.cle]), pleines(A).map(l => [l.n, l.cle]));
  }
  // Une rime ouverte par un mot inventé trouve ses réponses dans la même famille.
  const R = P.suggere({ ...large, forme: 'distique', theme: 'M', seed: 4, inventes: 30, texte: 'la mer est baleinesque\nla vague est ' });
  assert.equal(R.cle, 'ɛsk'); assert.equal(R.modele, 'baleinesque');
  assert.ok(R.suite.filter(x => /esque$/.test(x.t)).length >= 3, R.suite.map(x => x.t).join(' '));
  // Un mot inventé écrit à la main est reconnu : verbe au -ent muet, nom après un déterminant.
  const m = t => P.analyse({ texte: t, forme: 'libre', compte: 'oral' }).lignes[0];
  assert.equal(m('le marin et le mousse redédouanent').n, 9);
  assert.equal(m('le marin et le mousse redédouanent').mots.at(-1).p, P.dire('redédouane', 'fr'));
  assert.equal(P.suggere({ forme: 'libre', texte: 'un dédouanage ' }).etat, 'nom');
  assert.equal(P.suggere({ forme: 'libre', texte: 'le marin redédouane ' }).etat, 'verbe');
  assert.equal(P.suggere({ forme: 'libre', texte: 'le schtroumpf ' }).etat, 'nom');
});

test('formants savants dans les poèmes : par défaut pour la médecine et la technique, choisis pour tous les noms', () => {
  const SAV = /(?:ite|ose|ectomie|algie|ologie|ologue|oscopie|othérapie|ophobie|omètre|ographe)$|^(?:cardio?|neuro?|électro?|hydro?|thermo?|turbo?|micro?|télé)/;
  for (const v of ['fr', 'qc']) {
    const o = { ...large, forme: 'libre', v, seed: 1, inventes: 100 }, n = x => neufs(P.suggere({ ...o, ...x }).suite);
    // Choisi, un formant sert à tous les noms, et sert seul.
    const ect = n({ theme: 'M', texte: 'les marins voient une ', morphemes: ['ectomie'] });
    assert.ok(ect.length >= 8 && ect.every(t => /ectomie$/.test(t)), `${v} : ${ect.join(' ')}`);
    const hyd = n({ theme: 'X', texte: 'le piston ', morphemes: ['hydro'] });
    assert.ok(hyd.length >= 5 && hyd.every(t => /hydr/.test(t)), `${v} : ${hyd.join(' ')}`);
    // Sans choix : la mer n'en reçoit pas, la médecine oui.
    assert.deepEqual(n({ theme: 'M', texte: 'la baleine ' }).filter(t => SAV.test(t) && /ectomie|oscopie|ophobie|othérapie|omètre|^hydro|^cardio|^électro/.test(t)), []);
    assert.ok(n({ theme: 'p', texte: 'la rotule ' }).some(t => /ectomie|oscopie|ophobie|othérapie|algie|ite$|^cardio|neuro/.test(t)), `${v} : ${n({ theme: 'p', texte: 'la rotule ' }).join(' ')}`);
  }
  // Écrit à la main, le mot se ramène à sa racine : il se compte, rime et garde son sens.
  const l = t => P.analyse({ texte: t, forme: 'libre' }).lignes[0];
  assert.equal(l('les marins voient une baleinectomie').fin, 'baleine');
  assert.equal(l('les marins voient une baleinectomie').n, 11);
  assert.equal(l('les marins voient une baleinectomie').cle, 'i');
  assert.equal(P.suggere({ forme: 'libre', texte: 'une baleinectomie ' }).etat, 'nom');
  assert.equal(P.suggere({ forme: 'libre', texte: 'un hydropiston ' }).etat, 'nom');
});

test('mots choisis hors lexique : placés tels quels, accordés et conjugués', () => {
  const o = { ...large, forme: 'libre', theme: 'M', seed: 2 }, suite = x => P.suggere({ ...o, ...x }).suite.map(s => s.t);
  // Un verbe inventé de l'onglet Mots, combinaison de combinaisons : conjugué selon le sujet.
  assert.ok(suite({ texte: 'le marin ', mots: ['redédouaner'] }).includes('redédouane'));
  assert.ok(suite({ texte: 'les marins ', mots: [{ t: 'redédouaner', cat: 'v' }] }).includes('redédouanent'));
  assert.ok(suite({ texte: 'le marin ', mots: ['se redédouaner'] }).includes('se redédouane'));
  // Un nom inconnu prend article et pluriel ; un adjectif s'accorde ; son sens vient de sa racine quand il en a une.
  assert.ok(suite({ texte: '', mots: ['zorglub'] }).some(t => /^(?:le|un|ce|mon) zorglub$/.test(t)));
  assert.ok(suite({ texte: 'les ', mots: ['zorglub'] }).includes('zorglubs'));
  assert.ok(suite({ texte: 'la baleine est ', mots: [{ t: 'chatonnesque', cat: 'adj' }] }).includes('chatonnesque'));
  assert.ok(suite({ texte: 'la baleine est ', mots: [{ t: 'baleineux', cat: 'adj' }] }).includes('baleineuse'));
  const sansTheme = P.suggere({ ...large, forme: 'libre', seed: 2, texte: 'le ', mots: [{ t: 'baleinesque', cat: 'adj' }] }).suite.map(s => s.t);
  assert.ok(V.sem.voisins('baleine', { v: 'fr', k: 80 }).some(x => sansTheme.includes(x.t)), sansTheme.join(' '));
  // Les mots du lexique restent proposés à côté : complément, pas remplacement.
  assert.ok(suite({ texte: 'le marin ', mots: ['redédouaner'] }).filter(t => !/redédouan/.test(t)).length > 20);
  // Étiquettes de la page.
  assert.deepEqual(P.nature('baleines', 'fr'), { t: 'baleines', lexique: true, cat: 'nom', para: false });
  assert.deepEqual(P.nature('redédouaner', 'fr'), { t: 'redédouaner', lexique: false, cat: 'verbe', para: false });
  assert.deepEqual(P.nature({ t: 'Chatonnesque', cat: 'adj' }, 'qc'), { t: 'chatonnesque', lexique: false, cat: 'adjectif', para: false });
  assert.equal(P.nature('xyzzy', 'fr').cat, 'nom');
  assert.equal(P.nature('', 'fr'), null);
});

test('parasynthétiques : composés avec le contexte, conjugués, comptés comme ils se prononcent', () => {
  for (const v of ['fr', 'qc']) {
    const o = { forme: 'alexandrins', theme: 'M', v, seed: 3 }, m = P.parasynthetique(o);
    assert.match(m.t, /^dés?[a-zàâäéèêëîïôöûüùçœæ]+er$/);
    assert.equal(m.pre.t + m.base, m.t);
    assert.ok(m.n <= 9, `${m.t} : ${m.n} syllabes`);
    assert.deepEqual(P.parasynthetique(o), m, 'reproductible');
    assert.notEqual(P.parasynthetique({ ...o, seed: 4 }).t, m.t);
    // Ses morceaux viennent du contexte : ici la mer.
    const mer = new Set(V.sem.voisins('mer', { v, k: 400 }).map(x => x.t));
    assert.ok([m.parts.head, m.parts.tail].some(t => mer.has(t) || t === 'mer'), JSON.stringify(m.parts));
    const mm = { t: m.t, pre: m.pre, base: m.base };
    assert.deepEqual(P.nature(mm, v), { t: m.t, lexique: false, cat: 'verbe', para: true });
    // Placé parmi les mots choisis, il se conjugue dans les propositions, et son compte suit sa prononciation.
    const il = m.t.slice(0, -1), S = P.suggere({ ...o, ...large, texte: 'le marin ', mots: [mm] });
    assert.ok([...S.suite, ...S.fin].some(x => x.t === il || x.t === 'qui ' + il), `${il} absent : ${S.suite.map(x => x.t).slice(0, 8)}`);
    const l = P.analyse({ ...o, compte: 'oral', texte: `le marin ${il} la mer`, mots: [mm] }).lignes[0];
    assert.equal(l.mots[2].p, m.p.slice(0, -1));
    assert.equal(l.n, 3 + m.n - 1 + 2);
  }
  // Le parasynthétique de son onglet se place de la même façon, tournure médicale comprise.
  const x = V.parasynthetique({ groups: [['s', 'ʃ']], seed: 5, v: 'fr', adj: 1 });
  assert.equal(x.pre.t + x.verbe, x.inf);
  assert.equal(P.nature({ t: x.inf, pre: x.pre, base: x.verbe }, 'fr').para, true);
  assert.ok(P.suggere({ ...large, forme: 'libre', texte: 'il ', mots: [{ t: x.inf, pre: x.pre, base: x.verbe }] }).suite.some(s => s.t === x.inf.slice(0, -1)));
  const y = V.parasynthetique({ seed: 5, termes: { base: 'tournure', tournure: 'sclérose en plaques' } }), ym = { t: y.inf, pre: y.pre, base: y.verbe };
  assert.equal(P.nature(ym, 'fr').para, true);
  assert.ok(P.suggere({ ...large, forme: 'libre', texte: 'il ', mots: [ym] }).suite.some(s => s.t === 'déensclérosenplaque'));
});

test('mots choisis, part et morphèmes étranges : sans erreur', () => {
  const bizarres = [null, 5, { t: 5 }, { t: '' }, { t: 'x'.repeat(200) }, { t: 'se' }, { t: "s'" }, { t: 'abc', pre: { t: 1 } }, 'ééé-t-il', { t: 'se zzz' }, { t: 'dégrosgraser', pre: { t: 'dégros', p: 'degʁo' }, base: 'graser' }, { t: 'chat', cat: 'v' }, { t: 'beau', cat: 'zzz', genre: 7 }];
  for (const inventes of ['abc', -5, 1e9, null, undefined, 50]) for (const morphemes of [['zzz', 3, 're'], 're', null, [], {}]) {
    const o = { mots: bizarres, inventes, morphemes, forme: 'distique', metre: 8 };
    assert.ok(Array.isArray(P.suggere({ ...o, texte: 'le ' }).suite));
    assert.ok(Array.isArray(P.vers({ ...o, texte: '' })));
    assert.equal(P.analyse({ ...o, texte: 'abc zzz' }).vers, 1);
    assert.ok(P.parasynthetique({ ...o, texte: 'a\nb\nc' }).t);
  }
  assert.ok(!/undefined|NaN|null/.test(JSON.stringify(P.suggere({ mots: bizarres, inventes: 100, texte: 'les ' }).suite.map(x => x.t))));
});

test('mots inventés : la part montrée suit la part demandée, avec ou sans contexte', () => {
  // Un mot inventé prend la place de sa racine à égalité de rang : il ne monte pas en tête des propositions.
  const part = (inventes, o) => {
    let n = 0, neo = 0;
    for (const v of ['fr', 'qc']) for (let seed = 1; seed <= 6; seed++) for (const texte of ['', 'le marin ']) {
      const S = P.suggere(Object.assign({ forme: 'libre', metre: 12, v, seed, inventes, texte }, o));
      for (const x of [...S.suite, ...S.fin]) { n++; if (x.neo) neo++; }
    }
    return neo / n;
  };
  for (const o of [{}, { theme: 'M' }]) {
    assert.equal(part(0, o), 0);
    const p20 = part(20, o), p100 = part(100, o);
    assert.ok(p20 > 0.08 && p20 < 0.3, `part montrée à 20 % : ${p20}`);
    assert.ok(p100 > 0.45 && p100 > p20 * 2, `part montrée à 100 % : ${p100}`);
  }
});
