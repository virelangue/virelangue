// Tests de la morphologie : graphie → API, conjugaison, flexion, dérivation, parasynthétiques. Ils chargent site/engine.js.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');

const C = s => s.normalize('NFC');
const forme = (inf, mode, temps, i, o) => {
  const c = V.conjugue(inf, o);
  assert.ok(c, `${inf} non conjugué`);
  const f = c.modes.find(m => m.mode === mode).temps.find(t => t.temps === temps).formes[i];
  return f && `${f.t} /${f.p}/`.normalize('NFC');
};

test('graphie → API : mots courants et mots inventés', () => {
  const cases = { chat: 'ʃa', oiseau: 'wazo', grenouille: 'gʁənuj', libellule: 'libɛlyl', libellulement: 'libɛlylmɑ̃', parking: 'paʁkiŋ',
    femme: 'fam', ville: 'vil', fille: 'fij', second: 'səgɔ̃', examen: 'ɛgzamɛ̃', prudemment: 'pʁydamɑ̃', chrysanthème: 'kʁizɑ̃tɛm' };
  for (const [w, p] of Object.entries(cases)) assert.equal(V.M.g2p(w), V.N(p), w);
});

test('tous les modes et temps, verbe inventé du 1er groupe', () => {
  const c = V.conjugue('libelluler');
  assert.deepEqual(c.modes.map(m => [m.mode, m.temps.length]),
    [['Indicatif', 8], ['Subjonctif', 4], ['Conditionnel', 3], ['Impératif', 2], ['Infinitif', 2], ['Participe', 2], ['Gérondif', 2]]);
  const want = [
    ['Indicatif', 'futur simple', 0, 'je libellulerai /ʒə libɛlylʁe/'],
    ['Indicatif', 'futur simple', 1, 'tu libelluleras /ty libɛlylʁa/'],
    ['Indicatif', 'passé simple', 5, 'ils libellulèrent /il libɛlylɛʁ/'],
    ['Indicatif', 'passé composé', 3, 'nous avons libellulé /nuz‿avɔ̃ libɛlyle/'],
    ['Indicatif', 'passé antérieur', 0, "j'eus libellulé /ʒy libɛlyle/"],
    ['Subjonctif', 'imparfait', 2, "qu'il libellulât /kil libɛlyla/"],
    ['Subjonctif', 'plus-que-parfait', 5, "qu'ils eussent libellulé /kilz‿ys libɛlyle/"],
    ['Conditionnel', 'passé deuxième forme', 3, 'nous eussions libellulé /nuz‿ysjɔ̃ libɛlyle/'],
    ['Impératif', 'passé', 2, 'ayez libellulé /ɛje libɛlyle/'],
    ['Infinitif', 'passé', 0, 'avoir libellulé /avwaʁ libɛlyle/'],
    ['Participe', 'présent', 0, 'libellulant /libɛlylɑ̃/'],
    ['Gérondif', 'passé', 0, 'en ayant libellulé /ɑ̃n‿ɛjɑ̃ libɛlyle/'],
  ];
  for (const [m, t, i, f] of want) assert.equal(forme('libelluler', m, t, i), C(f), `${m} ${t} ${i}`);
});

test('irréguliers, 2e et 3e groupes, orthographe du 1er groupe', () => {
  const want = [
    ['aller', 'Indicatif', 'présent', 5, 'ils vont /il vɔ̃/'], ['aller', 'Indicatif', 'futur simple', 0, "j'irai /ʒiʁe/"],
    ['être', 'Subjonctif', 'présent', 3, 'que nous soyons /kə nu swajɔ̃/'], ['être', 'Indicatif', 'présent', 2, 'il est /il ɛ/'],
    ['avoir', 'Indicatif', 'passé simple', 4, 'vous eûtes /vuz‿yt/'], ['faire', 'Indicatif', 'présent', 4, 'vous faites /vu fɛt/'],
    ['faire', 'Indicatif', 'imparfait', 0, 'je faisais /ʒə fəzɛ/'], ['vouloir', 'Impératif', 'présent', 0, 'veuille /vœj/'],
    ['prendre', 'Indicatif', 'présent', 5, 'ils prennent /il pʁɛn/'], ['dire', 'Indicatif', 'présent', 4, 'vous dites /vu dit/'],
    ['résoudre', 'Indicatif', 'présent', 3, 'nous résolvons /nu ʁezɔlvɔ̃/'], ['naître', 'Participe', 'passé', 0, 'né /ne/'],
    ['finir', 'Subjonctif', 'présent', 3, 'que nous finissions /kə nu finisjɔ̃/'], ['haïr', 'Indicatif', 'présent', 0, 'je hais /ʒə ɛ/'],
    ['appeler', 'Indicatif', 'présent', 0, "j'appelle /ʒapɛl/"], ['acheter', 'Indicatif', 'futur simple', 0, "j'achèterai /ʒaʃɛtʁe/"],
    ['céder', 'Indicatif', 'présent', 5, 'ils cèdent /il sɛd/'], ['manger', 'Indicatif', 'imparfait', 0, 'je mangeais /ʒə mɑ̃ʒɛ/'],
    ['placer', 'Indicatif', 'passé simple', 3, 'nous plaçâmes /nu plasam/'], ['envoyer', 'Conditionnel', 'présent', 0, "j'enverrais /ʒɑ̃vɛʁɛ/"],
  ];
  for (const [inf, m, t, i, f] of want) assert.equal(forme(inf, m, t, i), C(f), `${inf} ${m} ${t} ${i}`);
});

test('auxiliaire être, accord, pronominaux, impersonnels', () => {
  assert.equal(forme('venir', 'Indicatif', 'passé composé', 5, { genre: 'f' }), C('elles sont venues /ɛl sɔ̃ vəny/'));
  assert.equal(forme('se lever', 'Indicatif', 'plus-que-parfait', 0, { genre: 'f' }), C("je m'étais levée /ʒə metɛ ləve/"));
  assert.equal(forme('se lever', 'Impératif', 'présent', 0), C('lève-toi /lɛv twa/'));
  assert.equal(forme("s'asseoir", 'Indicatif', 'présent', 3), C('nous nous asseyons /nu nuz‿asɛjɔ̃/'));
  assert.equal(forme('falloir', 'Indicatif', 'futur simple', 2), C('il faudra /il fodʁa/'));
  assert.equal(forme('falloir', 'Indicatif', 'futur simple', 0), null);
  assert.equal(V.conjugue('se libelluler').aux, 'être');
});

test('pluriel, féminin, adverbe, verbe tiré d’un nom', () => {
  const pl = { cheval: 'chevaux', travail: 'travaux', détail: 'détails', bijou: 'bijoux', trou: 'trous', œil: 'yeux', bleu: 'bleus', jeu: 'jeux', nez: 'nez', libellule: 'libellules' };
  for (const [a, b] of Object.entries(pl)) assert.equal(V.M.pluriel(a), b, a);
  const fe = { heureux: 'heureuse', menteur: 'menteuse', acteur: 'actrice', fier: 'fière', vif: 'vive', cruel: 'cruelle', bon: 'bonne', muet: 'muette', complet: 'complète', beau: 'belle', long: 'longue', public: 'publique', gris: 'grise', gros: 'grosse' };
  for (const [a, b] of Object.entries(fe)) assert.equal(V.M.feminin(a), b, a);
  const av = { libellule: 'libellulement', lent: 'lentement', vrai: 'vraiment', prudent: 'prudemment', brillant: 'brillamment', heureux: 'heureusement', énorme: 'énormément', gentil: 'gentiment', fou: 'follement' };
  for (const [a, b] of Object.entries(av)) assert.equal(V.M.adverbe(a), b, a);
  const vb = { libellule: 'libelluler', savon: 'savonner', bloc: 'bloquer', travail: 'travailler', zigzag: 'zigzaguer', bijou: 'bijouter' };
  for (const [a, b] of Object.entries(vb)) assert.equal(V.M.verbe(a), b, a);
});

test('mot inventé : prononciation, genre deviné, dérivés', () => {
  const r = V.mot('libellule');
  assert.equal(r.cat, 'nom');
  assert.equal(r.genre, 'f');
  const t = r.derives.map(d => d.t);
  for (const w of ['libellules', 'libellulement', 'libelluler', 'libelluleux']) assert.ok(t.includes(w), w);
  assert.ok(r.derives.every(d => d.p && !/undefined/.test(d.p)));
  const v = V.mot('libelluler');
  assert.equal(v.cat, 'verbe');
  assert.ok(v.derives.some(d => d.t === 'libellulage'));
  assert.equal(V.mot('grand').cat, 'adjectif');
});

test('combinaisons de combinaisons : préfixes et suffixes empilés', () => {
  const d1 = V.M.derive('douaner', { cat: 'v' }).map(d => d.t);
  for (const w of ['redouaner', 'dédouaner', 'prédouaner', 'surdouaner', 'douanoir']) assert.ok(d1.includes(w), w);
  const c = V.M.combine('douaner', { cat: 'v' }), t = c.map(d => d.t);
  for (const w of ['redédouaner', 'déredouaner', 'dédouanement', 'redouanage', 'indouanable', 'douanabilité']) assert.ok(t.includes(w), w);
  const r = c.find(d => d.t === 'redédouaner');
  assert.equal(r.via, 'dédouaner');
  assert.deepEqual(r.fs, ['dé', 're']);
  assert.match(r.proc, /dé-, puis .*re-/);
  // Jamais deux fois le même procédé, aucun doublon, aucun dérivé simple repris.
  assert.ok(c.every(d => d.fs[0] !== d.fs[1]), 'procédé répété');
  assert.equal(new Set(t).size, t.length);
  assert.ok(t.every(w => !d1.includes(w) && w !== 'douaner'));
  // Un nom : le diminutif se verbalise, le verbe tiré du nom se préfixe ; le genre suit.
  const n = V.M.combine('chat', { cat: 'n', genre: 'm' }), nt = n.map(d => d.t);
  for (const w of ['chatonner', 'enchatement', 'désenchater', 'rechater']) assert.ok(nt.includes(w), w);
  assert.equal(V.M.derive('chanson', { cat: 'n', genre: 'f' }).find(d => d.t === 'archichanson').g, 'f');
  // Radical : c et g durs ou doux selon la racine.
  const adj = w => V.M.derive(w, { cat: 'adj' }).map(d => d.t);
  assert.ok(adj('doux').includes('doucissime') && adj('doux').includes('douçâtre'));
  assert.ok(adj('long').includes('longuissime') && adj('rouge').includes('rougeâtre'));
  // L'API d'un mot donne aussi ces combinaisons, avec leur prononciation.
  const m = V.mot('douaner');
  assert.equal(m.combos.find(d => d.t === 'redédouaner').p, 'ʁədedwane');
  assert.ok(V.mot('libellule').combos.some(d => d.t === 'enlibellulement'));
  assert.ok(m.combos.every(d => d.p && !/undefined/.test(d.p)));
});

const inventory = v => new Set([...V.INV[v].c, ...V.INV[v].v].map(x => x[0]));
for (const v of ['fr', 'qc']) test(`${v} : parasynthétiques reproductibles, sons de l'inventaire`, () => {
  const inv = inventory(v), bad = [];
  for (const pr of V.PRESETS[v]) for (const seed of [1, 2, 3, 42]) {
    const a = V.parasynthetique({ groups: [pr.t], seed, v }), b = V.parasynthetique({ groups: [pr.t], seed, v });
    assert.deepEqual(a.phrases, b.phrases);
    assert.match(a.mot.t, /^dés?[a-zàâäéèêëîïôöûüùçœæ]+er$/);
    assert.match(a.phrases[1].t, /^Quand te dé.*-tu \?$/);
    assert.ok(a.phrases[2].t.includes(' se seront dé'));
    for (const f of [a.mot, ...a.phrases]) for (const w of f.p.split(/[ ‿]/)) for (const p of V.toks(w)) if (!inv.has(p)) bad.push(`${p} dans ${f.t}`);
    if (/undefined|NaN|\bnull\b/.test(JSON.stringify(a))) bad.push('valeur vide ' + a.mot.t);
  }
  assert.deepEqual(bad, []);
});

test('parasynthétique : les sons visés gagnent', () => {
  const r = V.parasynthetique({ groups: [['g', 'ʁ']], seed: 1 });
  const ph = V.toks(r.mot.p.replace(/[ ‿]/g, ''));
  assert.ok(ph.filter(p => p === 'g' || p === 'ʁ').length >= 5, r.mot.t);
});

// ---------- la formule et ses termes ----------
const para = (termes, o = {}) => V.parasynthetique({ groups: [['s', 'ʃ']], seed: 5, ...o, termes });
const dits = r => r.phrases.map(f => f.t);

test('formule : sans terme ajusté, le tirage du germe ; les termes rendus le redonnent', () => {
  const a = para(), b = para({});
  assert.deepEqual(dits(b), dits(a));
  assert.deepEqual(a.termes, { base: 'mots', domaine: 'med', adjs: a.base.adjs.map(x => x.t), nom: a.base.head.t, genre: a.base.genre, lien: 'de', comp: a.base.tail.t, tournure: '', pre: 'dé', en: false, pronom: 'je', verbe: 'être', question: 'quand' });
  assert.deepEqual(dits(para(a.termes)), dits(a));
  // Un terme ajusté ne change pas les autres mots tirés.
  const c = para({ pronom: 'tu' });
  assert.deepEqual(c.base.mots, a.base.mots);
  assert.equal(c.mot.t, a.mot.t);
});

test('formule : les listes offertes à la page', () => {
  const F = V.FORMULE;
  assert.deepEqual(F.pronoms, ['je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles']);
  assert.ok(F.questions.length >= 12 && F.questions.includes('quand') && F.questions.includes(''));
  assert.deepEqual(F.verbes, ['être', 'avoir']);
  assert.ok(F.prefixes.includes('dé') && F.prefixes.includes('') && F.liens.includes('de') && F.liens.includes(''));
  for (const d of ['med', 'tech']) {
    assert.ok(F.tournures[d].length >= 100, d);
    assert.equal(new Set(F.tournures[d]).size, F.tournures[d].length, 'doublon ' + d);
  }
  assert.ok(F.tournures.med.includes('sclérose en plaques') && F.tournures.tech.includes('clé à molette'));
});

test('formule : « Quand te déensclérosenplaqueras-tu ? »', () => {
  const r = para({ base: 'tournure', tournure: 'sclérose en plaques' });
  assert.equal(r.mot.t, 'déensclérosenplaquer');
  assert.equal(r.mot.p, 'deɑ̃skleʁozɑ̃plake');
  assert.deepEqual(dits(r), ["J'ai une sclérose en plaques.", 'Quand te déensclérosenplaqueras-tu ?',
    'Je me déensclérosenplaquerai quand toutes les scléroses en plaques se seront déensclérosenplaquées.']);
  assert.equal(r.verbe, 'plaquer');
  assert.equal(r.pre.t + r.verbe, r.inf);
  assert.equal(para({ base: 'tournure', tournure: 'sclérose en plaques', pre: 'dés' }).mot.t, 'désensclérosenplaquer');
  assert.equal(para({ base: 'tournure', tournure: 'sclérose en plaques', pre: 're' }).mot.t, 'réensclérosenplaquer');
  assert.equal(para({ base: 'tournure', tournure: 'sclérose en plaques', en: false }).mot.t, 'désclérosenplaquer');
  assert.equal(para({ base: 'tournure', tournure: 'sclérose en plaques', pre: '', en: false }).mot.t, 'sclérosenplaquer');
  // La casse, la ponctuation et les espaces en trop ne comptent pas ; une tournure vide en tire une de la liste.
  assert.equal(para({ base: 'tournure', tournure: '  Sclérose en  plaques ! ' }).mot.t, 'déensclérosenplaquer');
  assert.ok(V.FORMULE.tournures.tech.includes(para({ base: 'tournure', domaine: 'tech', tournure: ' ' }).termes.tournure));
});

test('formule : chaque pronom accorde les trois phrases, je et tu, nous et vous s\'échangent', () => {
  const t = { adjs: ['gros', 'gras', 'grand'], nom: 'grain', lien: 'de', comp: 'orge' };
  const vu = Object.fromEntries(V.FORMULE.pronoms.map(p => [p, dits(para({ ...t, pronom: p }))]));
  assert.deepEqual(vu.je, ["Je suis un gros gras grand grain d'orge.", 'Quand te dégrosgrasgrandgraindorgeras-tu ?',
    "Je me dégrosgrasgrandgraindorgerai quand tous les gros gras grands grains d'orge se seront dégrosgrasgrandgraindorgés."]);
  assert.deepEqual(vu.tu.slice(0, 2), ["Tu es un gros gras grand grain d'orge.", 'Quand me dégrosgrasgrandgraindorgerai-je ?']);
  assert.match(vu.tu[2], /^Tu te dégrosgrasgrandgraindorgeras quand /);
  assert.deepEqual(vu.elle.slice(0, 2), ["Elle est un gros gras grand grain d'orge.", 'Quand se dégrosgrasgrandgraindorgera-t-elle ?']);
  assert.match(vu.on[1], /-t-on \?$/);
  assert.deepEqual(vu.nous.slice(0, 2), ["Nous sommes de gros gras grands grains d'orge.", 'Quand vous dégrosgrasgrandgraindorgerez-vous ?']);
  assert.match(vu.nous[2], /^Nous nous dégrosgrasgrandgraindorgerons quand /);
  assert.deepEqual(vu.vous.slice(0, 2), ["Vous êtes de gros gras grands grains d'orge.", 'Quand nous dégrosgrasgrandgraindorgerons-nous ?']);
  assert.deepEqual(vu.ils.slice(0, 2), ["Ils sont de gros gras grands grains d'orge.", 'Quand se dégrosgrasgrandgraindorgeront-ils ?']);
  assert.match(vu.elles[2], /^Elles se dégrosgrasgrandgraindorgeront quand /);
  assert.equal(new Set(Object.values(vu).map(x => x.join('|'))).size, 9);
  // Un pronom inconnu revient à « je ».
  assert.deepEqual(dits(para({ ...t, pronom: 'zut' })), vu.je);
});

test('formule : chaque question a sa réponse', () => {
  const t = { adjs: [], nom: 'chat', comp: '' }, vu = new Set();
  for (const q of V.FORMULE.questions) {
    const r = para({ ...t, question: q }), [, d, e] = dits(r);
    assert.equal(r.termes.question, q);
    assert.ok(d.toLowerCase().startsWith(q ? q + ' te déchateras-tu' : 'te déchateras-tu'), d);
    assert.match(e, /^Je me déchaterai .*tous les chats .*déchatés\.$/, e);
    vu.add(e);
  }
  assert.equal(vu.size >= 8, true);
  assert.equal(dits(para({ ...t, question: "jusqu'à quand" }))[2], "Je me déchaterai jusqu'à ce que tous les chats se soient déchatés.");
  assert.equal(dits(para({ ...t, question: '' }))[2], 'Je me déchaterai si tous les chats se sont déchatés.');
  assert.equal(dits(para({ ...t, question: 'zut' }))[1], 'Quand te déchateras-tu ?');
});

test('formule : adjectifs, nom, lien, complément et verbe de la première phrase', () => {
  const t = { adjs: ['gros', 'gras', 'grand'], nom: 'grain', lien: 'de', comp: 'orge' };
  assert.equal(para(t).mot.p, 'degʁogʁagʁɑ̃gʁɛ̃dɔʁʒe');
  assert.equal(para({ ...t, comp: '' }).mot.t, 'dégrosgrasgrandgrainer');
  assert.equal(para({ ...t, adjs: [] }).mot.t, 'dégraindorger');
  assert.equal(para({ ...t, lien: 'sans' }).phrases[0].t, 'Je suis un gros gras grand grain sans orge.');
  assert.equal(para({ ...t, verbe: 'avoir' }).phrases[0].t, "J'ai un gros gras grand grain d'orge.");
  // Un adjectif du lexique s'accorde avec le nom ; le genre deviné se corrige.
  assert.equal(para({ adjs: ['gros'], nom: 'baleine', comp: '' }).phrases[0].t, 'Je suis une grosse baleine.');
  assert.equal(para({ adjs: [], nom: 'zorglub', comp: '', genre: 'f' }).phrases[0].t, 'Je suis une zorglub.');
  assert.match(para({ adjs: [], nom: 'zorglub', comp: '', genre: 'f' }).phrases[2].t, /toutes les zorglubs se seront dézorglubées\.$/);
  // « dé- » prend son s devant une voyelle.
  assert.equal(para({ adjs: [], nom: 'oreille', lien: 'de', comp: 'âne' }).mot.t, 'désoreilledâner');
  // Un tiret se soude comme une espace.
  assert.equal(para({ base: 'tournure', tournure: 'arc-en-ciel' }).mot.t, 'déenarcencieller');
});

for (const v of ['fr', 'qc']) test(`${v} : chaque tournure médicale ou technique donne un verbe et trois phrases`, () => {
  const inv = inventory(v), bad = [];
  for (const d of ['med', 'tech']) for (const tournure of V.FORMULE.tournures[d]) {
    const r = para({ base: 'tournure', tournure }, { v });
    if (!r) { bad.push('sans verbe : ' + tournure); continue; }
    if (r.termes.domaine !== d || r.termes.tournure !== tournure) bad.push('domaine ou texte : ' + tournure);
    if (!/^déen|^déem/.test(r.mot.t) || !/[ei]r$/.test(r.mot.t) || /[\s'-]/.test(r.mot.t)) bad.push('mot ' + r.mot.t);
    if (r.pre.t + r.verbe !== r.inf) bad.push('préfixe et verbe ' + r.inf);
    if (!/-tu \?$/.test(r.phrases[1].t) || !/^Je me /.test(r.phrases[2].t)) bad.push('phrases ' + r.phrases[1].t);
    for (const f of [r.mot, ...r.phrases]) for (const w of f.p.split(/[ ‿]/)) for (const p of V.toks(w)) if (!inv.has(p)) bad.push(`${p} dans ${f.t}`);
    if (/undefined|NaN|\bnull\b/.test(JSON.stringify(r))) bad.push('valeur vide ' + r.mot.t);
  }
  assert.deepEqual(bad, []);
});

test('formule : les sons visés choisissent la tournure tirée', () => {
  const r = para({ base: 'tournure', domaine: 'tech' }, { groups: [['k', 'l']], seed: 2 });
  const ph = V.toks(r.mot.p);
  assert.ok(ph.filter(p => p === 'k' || p === 'l').length >= 3, r.termes.tournure);
  assert.deepEqual(dits(para({ base: 'tournure', domaine: 'tech' }, { groups: [['k', 'l']], seed: 2 })), dits(r));
});

test('lexique : la médecine et la technique ont leurs racines', () => {
  for (const w of ['sclérose', 'infarctus', 'scalpel', 'stéthoscope', 'tibia', 'piston', 'soupape', 'transistor', 'boulon']) assert.ok(V.mot(w).connu, w);
  const noms = V.sem.champs.map(f => f.nom);
  assert.ok(noms.includes('médecine et anatomie') && noms.includes('mécanique et électricité'));
});
