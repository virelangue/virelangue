// Tests des catalogues : jeu livré, formants opposés, racines savantes, mots savants composés et décomposés,
// moteur rebâti sur des catalogues modifiés, validation. Ils chargent site/engine.js.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const V = require('../site/engine.js');

const pieces = d => d && d.parts.map(x => x.t).join(' + ');
const ids = a => a.map(x => x.id);

test('catalogues livrés : sept, sept sections de texte chacun, aucun avis', () => {
  const L = V.catalogues();
  assert.deepEqual(ids(L), ['fr_FR', 'fr_QC', 'med', 'meca', 'techno', 'ornitho', 'ortho']);
  assert.deepEqual(V.SECTIONS, ['lexique', 'locutions', 'prononciations', 'sons', 'formants', 'racines', 'tournures']);
  for (const c of L) for (const s of V.SECTIONS) assert.equal(typeof c[s], 'string', `${c.id}.${s}`);
  assert.deepEqual(V.rapport, []);
  assert.deepEqual(ids(V.CATALOGUES), ids(L));
  assert.deepEqual(V.CATALOGUES.find(c => c.id === 'med').champs, ['p', 'D', 'k']);
  assert.equal(V.CATALOGUES.find(c => c.id === 'fr_QC').variante, 'qc');
  // catalogues() rend des copies : les modifier ne touche pas le moteur livré.
  L[0].lexique = ''; L[2].racines = '';
  assert.ok(V.catalogues()[0].lexique.length > 1000);
  assert.ok(V.catalogues()[2].racines.includes('céphal = la tête'));
});

test('formants opposés : chaque terme a son complément', () => {
  const P = V.PIECES, R = ids(P.renforts), S = ids(P.suffixes), X = ids(P.prefixes);
  for (const [a, b] of [['mini', 'maxi'], ['hyper', 'hypo']]) assert.ok(R.includes(a) && R.includes(b), `${a} / ${b}`);
  for (const [a, b] of [['oscopie', 'oscope'], ['ographe', 'ographie'], ['ophobie', 'ophilie'], ['ophobe', 'ophile'], ['omètre', 'ométrie'],
    ['ologie', 'ologue'], ['omanie', 'omane'], ['ocratie', 'ocrate']]) assert.ok(S.includes(a) && S.includes(b), `${a} / ${b}`);
  assert.ok(X.includes('micro') && X.includes('macro'));
  // Renforts d'office, intensifs à la demande.
  assert.deepEqual(P.renforts.filter(r => r.office).map(r => r.id), ['archi', 'super', 'mini', 'maxi']);
  assert.deepEqual(P.renforts.filter(r => !r.office).map(r => r.id), ['hyper', 'hypo', 'ultra', 'méga']);
  const chat = V.mot('chat').derives.map(d => d.t);
  assert.ok(chat.includes('minichat') && chat.includes('maxichat'));
});

test('racines savantes : la tête donne céphalalgie, le cerveau encéphalite', () => {
  const R = V.PIECES.racines;
  assert.ok(R.length >= 200, `${R.length} racines`);
  assert.deepEqual(R.find(r => r.id === 'céphal'), { id: 'céphal', sens: 'la tête', nom: 'tête', cat: 'med' });
  const tete = V.mot('tête'), tous = [...tete.derives, ...tete.combos].map(d => d.t);
  for (const w of ['céphalalgie', 'céphalite', 'maxicéphalite']) assert.ok(tous.includes(w), w);
  const cerveau = V.mot('cerveau'), c = [...cerveau.derives, ...cerveau.combos].map(d => d.t);
  for (const w of ['encéphalite', 'maxiencéphalite']) assert.ok(c.includes(w), w);
  // Garde-fou : chaque catalogue de formants allonge la liste ; elle doit rester lisible dans l'onglet Mots.
  assert.ok(tete.combos.length < 1200, `${tete.combos.length} combinaisons pour tête`);
});

test('mot savant composé : pièces choisies, glose, prononciation, tirage reproductible', () => {
  const s = V.savant({ seed: 3, termes: { catalogue: 'med', renfort: 'maxi', racines: ['encéphal'], suffixe: 'ite' } });
  assert.equal(s.t, 'maxiencéphalite');
  assert.equal(s.p, 'maksjɑ̃sefalit');
  assert.equal(s.genre, 'f');
  assert.equal(s.sens, 'grande inflammation du cerveau');
  assert.deepEqual(s.parts.map(x => [x.t, x.role, x.cat]), [['maxi-', 'renfort', 'fr_FR'], ['encéphal-', 'racine', 'med'], ['-ite', 'suffixe', 'med']]);
  assert.equal(V.savant({ termes: { renfort: 'maxi', racines: ['céphal'], suffixe: 'algie' } }).t, 'maxicéphalalgie');
  assert.equal(V.savant({ termes: { renfort: '', racines: ['gastr', 'entér'], suffixe: 'ite' } }).sens, "inflammation de l'estomac et de l'intestin");
  assert.equal(V.savant({ termes: { renfort: '', racines: ['ailur'], suffixe: 'ophile' } }).sens, 'ami du chat');
  for (let seed = 1; seed <= 40; seed++) {
    const a = V.savant({ seed, groups: [['s', 'ʃ']] }), b = V.savant({ seed, groups: [['s', 'ʃ']] });
    assert.deepEqual(a, b, `germe ${seed}`);
    assert.ok(a.t && a.p && a.sens && a.parts.length >= 2, `germe ${seed}`);
    // Tout mot composé se laisse décomposer avec la même glose.
    assert.equal(V.decompose(a.t) && V.decompose(a.t).sens, a.sens, a.t);
    const m = V.savant({ seed, termes: { catalogue: 'meca' } });
    assert.ok(m.parts.filter(x => x.role !== 'renfort').every(x => x.cat === 'meca'), m.t);
  }
});

test('mot savant décomposé : avec ou sans accents, sur racines ou sur un mot du lexique', () => {
  const cas = {
    maxiencéphalite: 'maxi- + encéphal- + -ite', maxiencephalite: 'maxi- + encéphal- + -ite', cephalalgie: 'céphal- + -algie',
    gastroentérite: 'gastr- + entér- + -ite', maxichat: 'maxi- + chat', rotulite: 'rotule + -ite', pistonnomètre: 'piston + -omètre',
    hydravion: 'hydro- + avion', claustrophobie: 'claustr- + -ophobie', otite: 'ot- + -ite', hypertension: 'hyper- + tension',
    thermomètre: 'therm- + -omètre', microprocesseur: 'micro- + processeur', bibliothèque: 'bibli- + -othèque' };
  for (const [w, p] of Object.entries(cas)) assert.equal(pieces(V.decompose(w)), p, w);
  assert.equal(V.decompose('maxiencephalite').sens, 'grande inflammation du cerveau');
  assert.equal(V.decompose('maxicéphalalgie').sens, 'grande douleur de la tête');
  assert.equal(V.decompose('rotulite').sens, 'inflammation de la rotule');
  // Mots courants qui n'ont rien de savant : un accent écrit doit être celui de la pièce, et un mot du lexique
  // ne se coupe pas en mot + suffixe.
  for (const w of ['vérité', 'verite', 'charité', 'visite', 'faillite', 'termite', 'bisou', 'bière', 'écrire', 'robotique', 'macramé',
    'génome', 'petite', 'baleine', 'chat', 'tête', 'santé', 'biplan', 'téléphone', 'maison', '', 'a', 'xx yy']) assert.equal(V.decompose(w), null, w);
  assert.equal(pieces(V.mot('maxiencephalite').savant), 'maxi- + encéphal- + -ite');
  assert.equal(pieces(V.mot('otite').savant), 'ot- + -ite');
  // Écrit sans accents, le mot savant retrouve ceux de ses pièces : il est lu, prononcé et décliné avec.
  const sansAcc = { maxiencephalite: 'maxiencéphalite', cephalalgie: 'céphalalgie', gastroenterite: 'gastroentérite', electrocardiographie: 'électrocardiographie' };
  for (const [w, t] of Object.entries(sansAcc)) {
    assert.equal(V.decompose(w).t, t, w);
    const m = V.mot(w);
    assert.equal(m.t, t, w); assert.equal(m.ecrit, w); assert.equal(m.p, V.mot(t).p, w);
    assert.equal(m.derives[0].t, V.mot(t).derives[0].t, w);
  }
  assert.equal(V.mot('maxiencéphalite').ecrit, undefined);
  assert.equal(V.decompose('hydravion').t, 'hydravion');
  assert.equal(V.decompose('rotulite').t, 'rotulite');
  assert.equal(V.mot('verite').t, 'verite');
  assert.equal(V.mot('visite').savant, null);
  assert.equal(V.mot('chat').savant, null);
});

test('moteur rebâti : même jeu, même moteur ; un catalogue en moins, ses pièces en moins', () => {
  const L = JSON.parse(JSON.stringify(V.catalogues())), W = V.creer(L);
  assert.deepEqual(W.LEXN, V.LEXN);
  assert.deepEqual(W.rapport, []);
  for (const v of ['fr', 'qc']) for (let seed = 1; seed <= 6; seed++) {
    const o = { groups: [['s', 'ʃ']], seed, v };
    assert.equal(W.gen(o).text, V.gen(o).text, `${v} ${seed}`);
  }
  assert.deepEqual(W.mot('tête'), V.mot('tête'));
  assert.deepEqual(W.parasynthetique({ seed: 7 }).mot, V.parasynthetique({ seed: 7 }).mot);
  const sans = V.creer(L.filter(c => c.id !== 'med'));
  assert.deepEqual(ids(sans.CATALOGUES), ['fr_FR', 'fr_QC', 'meca', 'techno', 'ornitho', 'ortho']);
  assert.ok(sans.LEXN.fr < V.LEXN.fr);
  assert.equal(sans.PIECES.racines.some(r => r.cat === 'med'), false);
  assert.equal(sans.decompose('encéphalite'), null);
  assert.equal(sans.mot('toubib').connu, false);
  assert.ok(sans.gen({ groups: [['s', 'ʃ']], seed: 2 }).text.length > 10);
  // Le socle seul suffit ; sans lui, le jeu est trop pauvre et le moteur refuse de se bâtir.
  const socle = V.creer([L[0]]);
  assert.ok(socle.gen({ seed: 1 }).text.length > 10);
  assert.deepEqual(socle.FORMULE.tournures, {});
  assert.equal(socle.parasynthetique({ seed: 1, termes: { base: 'tournure' } }), null);
  assert.equal(socle.parasynthetique({ seed: 1 }).termes.base, 'mots');
  assert.throws(() => V.creer(L.slice(1)), /catalogues trop pauvres/);
  assert.throws(() => V.creer([]), /catalogues trop pauvres/);
});

test("catalogue ajouté : ses mots, ses formants d'office, ses racines et ses tournures entrent dans le jeu", () => {
  const cuisine = { id: 'cuisine', nom: 'Cuisine', note: '', variante: '', champs: 'U', verbe: 'être',
    lexique: 'U|cuisine|\nm gratin,soufflé,clafoutis\nf tarte,quiche,brioche\na croustillant,fondant\nt mijoter,dorer',
    locutions: 'tarte aux pommes', prononciations: '', sons: '',
    formants: '-ophage = mangeur, m, o\ngastro- = estomac', racines: 'tyr = le fromage', tournures: 'f tarte aux pommes' };
  const r = V.valider([...V.catalogues(), cuisine]);
  assert.equal(r.ok, true, JSON.stringify(r));
  const W = V.creer([...V.catalogues(), cuisine]);
  assert.equal(W.mot('soufflé').connu, true);
  assert.ok(W.LEXN.fr > V.LEXN.fr);
  // D'office : les formants du catalogue vont aux noms dont son champ est le champ principal (soufflé, mot nouveau),
  // pas aux autres (chat) ; à la demande, ils vont à tous.
  const tires = new Set(Object.values(W.derives('fr')).flat().map(d => d.t));
  assert.ok(tires.has('soufflétophage'), 'soufflétophage');
  assert.equal(tires.has('chatophage'), false);
  assert.ok(W.mot('chat').derives.some(d => d.t === 'chatophage'), 'chatophage à la demande');
  assert.ok(W.M.derive('chat', { cat: 'n', genre: 'm', savant: 'cuisine' }).some(d => d.t === 'chatophage'));
  assert.equal(W.M.derive('chat', { cat: 'n', genre: 'm', savant: 'med' }).some(d => d.t === 'chatophage'), false);
  assert.equal(pieces(W.decompose('tyrophage')), 'tyr- + -ophage');
  assert.equal(W.decompose('tyrophage').sens, 'mangeur du fromage');
  assert.equal(W.savant({ termes: { catalogue: 'cuisine', renfort: 'maxi', racines: ['tyr'], suffixe: 'ophage' } }).t, 'maxityrophage');
  assert.deepEqual(W.FORMULE.tournures.cuisine, ['tarte aux pommes']);
  const p = W.parasynthetique({ seed: 4, termes: { base: 'tournure', domaine: 'cuisine' } });
  assert.equal(p.termes.tournure, 'tarte aux pommes');
  assert.match(p.inf, /tartauxpomm/);
  // Le moteur livré n'a pas bougé.
  assert.equal(V.mot('soufflé').connu, false);
  assert.equal(V.decompose('tyrophage'), null);
  assert.equal(V.PIECES.suffixes.some(s => s.id === 'ophage'), false);
});

test("catalogue d'une variante : ses mots ne servent qu'au Québec", () => {
  const L = V.catalogues();
  L[1].lexique += '\nf zigonnette';
  const W = V.creer(L);
  assert.equal(W.LEXN.qc, V.LEXN.qc + 1);
  assert.equal(W.LEXN.fr, V.LEXN.fr);
});

test('validation : lignes fautives rapportées avec catalogue, section et ligne, sans arrêter le moteur', () => {
  const L = V.catalogues(), t = L.find(c => c.id === 'techno');
  t.racines += '\nglouton = le goinfre\nb@d = x\nsans signe égal';
  t.formants += '\n-zz\n?? = rien';
  const r = V.valider(L);
  // ok est faux dès qu'une ligne est fautive ; erreur n'est donnée que si le moteur ne peut pas se bâtir.
  assert.equal(r.ok, false);
  assert.equal(r.erreur, undefined);
  const graves = r.rapport.filter(x => x.grave);
  assert.equal(graves.length, 4, JSON.stringify(r.rapport));
  for (const x of r.rapport) { assert.equal(x.cat, 'techno'); assert.ok(['racines', 'formants'].includes(x.section)); assert.ok(x.ligne > 0 && x.msg); }
  const W = V.creer(L);
  assert.ok(W.PIECES.racines.some(x => x.id === 'glouton'));
  assert.equal(W.PIECES.racines.some(x => /@/.test(x.id)), false);
  assert.deepEqual(W.rapport, r.rapport);
});

test('validation : identifiants invalides, réservés ou pris, jeu trop pauvre', () => {
  const L = V.catalogues(), vide = id => ({ id, nom: id });
  for (const id of ['9x', 'a b', 'été', 'tech', 'fr_FR', 'x'.repeat(25)]) {
    const r = V.valider([...L, vide(id)]);
    assert.equal(r.ok, false, id);
    assert.equal(r.erreur, undefined, id);
    assert.ok(r.rapport.some(x => x.grave && /identifiant/.test(x.msg) && /ignoré/.test(x.msg)), id);
    assert.deepEqual(ids(V.creer([...L, vide(id)]).CATALOGUES), ids(L), id);
  }
  const r = V.valider(L.slice(1));
  assert.equal(r.ok, false);
  assert.match(r.erreur, /catalogues trop pauvres/);
  assert.match(V.valider('pas une liste').erreur, /catalogues trop pauvres/);
  assert.match(V.valider([null, 3, 'x']).erreur, /catalogues trop pauvres/);
});

test("ornithologie : espèces, cris, racines de familles, tournures accordées, h aspiré", () => {
  const c = V.CATALOGUES.find(x => x.id === 'ornitho');
  assert.deepEqual([c.champs, c.verbe, c.variante], [['o', 'f'], 'être', '']);
  assert.ok(V.sem.champs.some(f => f.c === 'f' && f.nom === 'ornithologie'));
  // Les espèces rejoignent le champ des oiseaux ; une prononciation hors règle suit le mot.
  for (const w of ['pygargue', 'tichodrome', 'macareux', 'moucherolle', 'sittelle']) assert.equal(V.sem.champsDe(w, 'fr')[0].c, 'o', w);
  assert.equal(V.mot('faisan').p, 'fəzɑ̃');
  assert.equal(V.mot('eider').p, 'edɛʁ');
  assert.equal(V.M.g2p('aulnes'), 'on');
  // Racines de familles et d'ordres : le nom de l'oiseau les reçoit avec les suffixes du catalogue.
  assert.equal(pieces(V.decompose('ornithorynque')), 'ornith- + -orynque');
  assert.equal(V.decompose('corvidé').sens, 'famille du corbeau');
  assert.equal(V.decompose('phalacrocoracidé').sens, 'famille du cormoran');
  assert.equal(V.decompose('strigiforme').sens, 'forme de la chouette');
  const d = V.M.derive('cormoran', { cat: 'n', genre: 'm', savant: ['ornitho'] }).map(x => x.t);
  for (const w of ['cormoranidé', 'phalacrocoracidé', 'phalacrocoraciforme', 'leucocormoran']) assert.ok(d.includes(w), w);
  assert.equal(V.M.derive('piston', { cat: 'n', genre: 'm', savant: ['ornitho'] }).some(x => x.t === 'pistonnidé'), true);
  assert.equal(V.M.derive('piston', { cat: 'n', genre: 'm', savant: ['meca'] }).some(x => x.t === 'pistonnidé'), false);
  // Les espèces à nom composé sont des tournures : les deux termes s'accordent.
  const p = V.parasynthetique({ seed: 1, termes: { base: 'tournure', domaine: 'ornitho', tournure: 'rouge-gorge familier' } });
  assert.equal(p.mot.t, 'déenrougegorgefamilier');
  assert.equal(p.phrases[0].t, 'Je suis un rouge-gorge familier.');
  assert.match(p.phrases[2].t, /tous les rouges-gorges familiers/);
  // Le nom garde sa prononciation hors règle ; le verbe qu'on en tire est relu par les règles.
  assert.match(V.parasynthetique({ seed: 1, termes: { base: 'tournure', tournure: 'pouillot fitis' } }).phrases[0].p, /pujo fitis$/);
  // h aspiré des oiseaux et de leurs cris.
  for (const w of ['hululer', 'hulotte', 'hobereau', 'hocco', 'huard', 'hoazin', 'harfang', 'héron', 'huppe']) assert.equal(V.M.hasp(w), true, w);
  for (const w of ['hirondelle', 'homme', 'huile', 'huître', 'humain', 'hôpital']) assert.equal(V.M.hasp(w), false, w);
  assert.equal(V.M.conjugue('hululer').modes[0].temps[0].formes[0].t, 'je hulule');
});

test("diction et orthophonie : exercice de prononciation, formants, racines, virelangues classiques", () => {
  const c = V.CATALOGUES.find(x => x.id === 'ortho');
  assert.deepEqual([c.champs, c.verbe, c.variante], [['U', 'q'], 'être', '']);
  // Le catalogue dit lui-même ce qu'il n'est pas.
  assert.match(c.note, /ni bilan ni conseil clinique/);
  assert.ok(V.sem.champs.some(f => f.c === 'U' && f.nom === 'parole et diction'));
  for (const w of ['glotte', 'luette', 'phonème', 'rhotacisme', 'orthophoniste']) assert.equal(V.sem.champsDe(w, 'fr')[0].c, 'U', w);
  assert.equal(pieces(V.decompose('orthophonie')), 'ortho- + phon- + -ie');
  assert.equal(pieces(V.decompose('dyslexie')), 'dys- + lex- + -ie');
  assert.equal(pieces(V.decompose('logopédie')), 'log- + -opédie');
  assert.equal(V.decompose('rhotacisme').sens, 'défaut de prononciation du son r');
  assert.equal(V.decompose('bradylalie').sens, 'usage du babil (lent)');
  // La parole a sa racine : logopédie, logorrhée.
  const d = V.M.derive('parole', { cat: 'n', genre: 'f', savant: ['ortho'] }).map(x => x.t);
  for (const w of ['logopédie', 'logorrhée', 'parolème']) assert.ok(d.includes(w), w);
  // Virelangues classiques en tournures.
  const T = V.FORMULE.tournures.ortho;
  for (const t of ["chaussette de l'archiduchesse", 'pruneau cru', "gros gras grand grain d'orge", 'chasseur sachant chasser', 'petit pot de beurre']) assert.ok(T.includes(t), t);
  const p = V.parasynthetique({ seed: 1, termes: { base: 'tournure', domaine: 'ortho', tournure: "chaussette de l'archiduchesse" } });
  assert.equal(p.phrases[0].t, "Je suis une chaussette de l'archiduchesse.");
  assert.match(p.phrases[2].t, /toutes les chaussettes de l'archiduchesse/);
  // Liaisons des locutions.
  const loc = V.catalogues().find(x => x.id === 'ortho').locutions.split('\n');
  for (const l of ['sans accroc=sɑ̃ z‿akʁo', 'mot à mot=mo t‿a mo', 'en articulant=ɑ̃ n‿aʁtikylɑ̃']) assert.ok(loc.includes(l), l);
});

test('jeux de sons : chacun porte son catalogue, sans doublon, et tous génèrent', () => {
  for (const v of ['fr', 'qc']) {
    const P = V.PRESETS[v];
    assert.equal(new Set(P.map(p => p.k)).size, P.length, 'doublon ' + v);
    for (const p of P) assert.ok(V.CATALOGUES.some(c => c.id === p.cat), p.k);
    // Rangés par catalogue, sans mélange : la page les groupe sous le nom du leur.
    const ordre = P.map(p => p.cat).filter((c, i, a) => c !== a[i - 1]);
    assert.deepEqual(ordre, v === 'qc' ? ['fr_QC', 'fr_FR', 'ornitho', 'ortho'] : ['fr_FR', 'ornitho', 'ortho']);
  }
  const n = id => V.PRESETS.fr.filter(p => p.cat === id).length;
  assert.deepEqual([n('fr_FR'), n('ornitho'), n('ortho')], [19, 20, 53]);
  const sans = V.creer(V.catalogues().filter(c => c.id !== 'ornitho' && c.id !== 'ortho'));
  assert.equal(sans.PRESETS.fr.length, 19);
  assert.equal(sans.sem.champs.length, V.sem.champs.length - 2);
  for (const k of ['k ʁ', 'z i n', 't ʁ', 'ɛ̃ œ̃']) {
    assert.ok(V.PRESETS.fr.some(p => p.k === k), k);
    const g = V.gen({ groups: [k.split(' ')], seed: 3, v: 'fr' });
    assert.ok(g.tokens.length >= 3 && g.text.length > 10, k);
  }
});
