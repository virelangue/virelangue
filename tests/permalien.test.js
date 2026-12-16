// Tests des permaliens : format du lien, manifeste des réglages, compatibilité jugée dans les deux sens, et garde-fous
// qui obligent un nouveau réglage de la page à entrer au manifeste. Ils chargent site/engine.js et lisent site/index.html.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const V = require('../site/engine.js');

const P = V.permalien;
const html = fs.readFileSync(path.join(__dirname, '..', 'site', 'index.html'), 'utf8');
const codes = L => L.avis.map(a => a.code);
const cle = k => P.MANIFESTE.find(m => m.k === k);

test('lien de départ : fragment d’adresse, format, version, catalogues, toutes les clés de réglage, caractères sûrs', () => {
  const l = P.ecrire(P.defauts(), { onglet: 'vir', sig: 'abc1234' });
  assert.match(l, /^#vir\?pl=1&app=\d+\.\d+\.\d+&cat=0&var=fr&/);
  assert.match(l, /&sig=abc1234$/);
  assert.match(l, /^#[A-Za-z0-9_\-.,~%+=&?]+$/, 'caractère hors de la liste sûre');
  for (const m of P.MANIFESTE) assert.equal(new RegExp(`[?&]${m.k}=`).test(l), !m.c, `clé ${m.k}`);
  const L = P.lire(l);
  assert.deepEqual(L.avis, []);
  assert.deepEqual(L.etat, P.defauts());
  assert.deepEqual([L.lien, L.onglet, L.format, L.app, L.cat, L.sig], [true, 'vir', 1, V.VERSION, '0', 'abc1234']);
});

test('un simple nom d’onglet n’est pas un lien', () => {
  for (const [f, o] of [['', 'vir'], ['#', 'vir'], ['#mots', 'mots'], ['poemes', 'poemes'], ['#inconnu', 'vir']]) {
    const L = P.lire(f);
    assert.deepEqual([L.lien, L.onglet, L.avis.length], [false, o, 0], f);
  }
});

test('manifeste : clés uniques et stables, chaque ligne complète, domaines fournis par le moteur', () => {
  const ks = P.MANIFESTE.map(m => m.k);
  assert.equal(new Set(ks).size, ks.length);
  for (const m of P.MANIFESTE) {
    assert.match(m.k, /^[a-z]{2,8}$/, m.k);
    assert.ok(!['pl', 'app', 'cat', 'sig'].includes(m.k), `${m.k} : clé réservée`);
    assert.ok(P.ONGLETS.includes(m.o) && m.nom && ['ent', 'choix', 'texte', 'sons', 'jeux', 'liste', 'mots'].includes(m.t), m.k);
    assert.ok(m.c || 'd' in m, `${m.k} : un réglage a une valeur de départ`);
    if (m.t === 'choix') for (const v of ['fr', 'qc']) {
      const D = P.domaine(m.k, v);
      assert.ok(Array.isArray(D) && D.length > 0, `${m.k} : domaine vide`);
      if (!m.c) assert.ok(D.includes(m.d), `${m.k} : valeur de départ hors domaine`);
    }
  }
  // La liste des clés de la version 1.13.0, première à porter des permaliens : une clé peut s'ajouter, jamais changer de sens ni disparaître sans passer par RETIRES.
  const v1 = 'var jeux sons props orn den art ecarts rig paro amas voy inv sens enf theme voix debit germe sujet scat sren srac ssuf mot mcat mgenre pbase pchamp ppre pen plien ppron pverbe pquest ptemps pgerme tadjs tnom tcomp ttour tgenre forme metre compte ptheme places pinv morph syll rimes texte'.split(' ');
  const connues = new Set([...ks, ...P.MANIFESTE.flatMap(m => m.ex || []), ...P.RETIRES.map(r => r.k)]);
  for (const k of v1) assert.ok(connues.has(k), `clé ${k} de la 1.13.0 disparue sans trace`);
});

test('aller-retour de chaque valeur de chaque domaine, dans les deux variantes', () => {
  for (const v of ['fr', 'qc']) for (const m of P.MANIFESTE) {
    if (m.t !== 'choix' || m.k === 'var') continue;
    for (const x of P.domaine(m.k, v)) {
      const L = P.lire(P.ecrire({ ...P.defauts(), var: v, [m.k]: x }, { onglet: m.o }));
      assert.deepEqual(L.avis, [], `${m.k}=${x} (${v})`);
      assert.equal(m.c ? L.compo[m.k] : L.etat[m.k], x, `${m.k}=${x} (${v})`);
    }
  }
});

test('aller-retour des sons et des jeux de sons, signes diacritiques compris', () => {
  for (const v of ['fr', 'qc']) {
    const sons = [...V.INV[v].c, ...V.INV[v].v].map(x => x[0]), jeux = V.PRESETS[v].map(p => p.k);
    const L = P.lire(P.ecrire({ ...P.defauts(), var: v, sons, jeux }, { onglet: 'vir' }));
    assert.deepEqual(L.avis, [], v);
    assert.deepEqual(L.etat.sons, sons, v);
    assert.deepEqual(L.etat.jeux, jeux, v);
  }
});

test('aller-retour d’un état chargé : nombres, textes à ponctuation, mots à placer, composition de l’onglet', () => {
  const places = ['chat', 'où ça ?', { t: 'archiglaçon', cat: 'n', genre: 'm' }, { t: 'déensclérosenplaquer', pre: { t: 'dé', p: 'de' }, base: 'ensclérosenplaquer' }];
  const e = { ...P.defauts(), props: 8, orn: 10, den: 15, inv: 0, sens: 100, enf: 75, voix: 'Amélie (Enhanced) — fr, 2.0 & co', debit: '1.3',
    forme: 'mesure', metre: 8, compte: 'oral', places, pinv: 40, morph: V.poeme.MORPHEMES.slice(0, 30).map(m => m.id), syll: '8 8 6', rimes: 'AAB CCB' };
  const texte = 'Les chaussettes de l’archiduchesse,\nsont-elles sèches ? « Archi-sèches ! »\n\n100 % ~ a.b,c & d=e + f #g\tfin';
  let L = P.lire(P.ecrire({ ...e, texte }, { onglet: 'poemes' }));
  assert.deepEqual(L.avis, []);
  assert.deepEqual(L.etat, e);
  assert.deepEqual(L.compo, { texte });
  assert.equal(L.onglet, 'poemes');
  L = P.lire(P.ecrire({ ...e, germe: 123456 }, { onglet: 'vir', sig: P.empreinte('une phrase') }));
  assert.deepEqual([L.compo, L.sig, L.avis], [{ germe: 123456 }, P.empreinte('une phrase'), []]);
  const para = { pgerme: 77, tadjs: ['grand', 'sec'], tnom: 'sclérose', tcomp: '', tgenre: 'f' };
  L = P.lire(P.ecrire({ ...e, pbase: 'mots', ppre: '', plien: 'en', pquest: 'à quelle heure', pen: '0', ...para }, { onglet: 'parasynthetiques' }));
  assert.deepEqual([L.compo, L.avis], [para, []]);
  assert.deepEqual([L.etat.ppre, L.etat.plien, L.etat.pquest, L.etat.pen], ['', 'en', 'à quelle heure', '0']);
  const lm = P.ecrire({ ...e, mot: 'maxiencéphalite', mcat: 'n', mgenre: 'f' }, { onglet: 'mots' });
  L = P.lire(lm);
  assert.deepEqual([L.compo, L.avis, L.sig], [{ mot: 'maxiencéphalite', mcat: 'n', mgenre: 'f' }, [], null]);
  assert.match(lm, /&sig=0$/, 'un lien finit toujours sur une lettre ou un chiffre');
});

test('la composition n’est écrite que pour son onglet', () => {
  const l = P.ecrire({ ...P.defauts(), germe: 5, texte: 'un brouillon', mot: 'chat', pgerme: 9 }, { onglet: 'vir' });
  assert.match(l, /&germe=5/);
  assert.ok(!/texte=|[?&]mot=|pgerme=/.test(l), l);
  const L = P.lire(l.replace('&germe=5', '&germe=5&texte=intrus'));
  assert.deepEqual(codes(L), ['valeur']);
  assert.deepEqual(L.compo, { germe: 5 });
});

test('le lien avec l’App : réglage inconnu signalé et ignoré, le reste appliqué', () => {
  const L = P.lire(P.ecrire({ ...P.defauts(), props: 4 }, { onglet: 'vir' }).replace('&props=4', '&props=4&artic=30&trajets=1').replace(/app=[^&]+/, 'app=9%2E0%2E0'));
  assert.deepEqual(codes(L), ['inconnu']);
  assert.deepEqual(L.avis[0].cles, ['artic', 'trajets']);
  assert.match(L.avis[0].msg, /artic et trajets/);
  assert.match(L.avis[0].msg, /version plus récente \(9\.0\.0\)/);
  assert.equal(L.etat.props, 4);
  assert.equal(L.app, '9.0.0');
});

test('le lien avec l’App : valeur hors domaine, illisible ou hors bornes', () => {
  const l = P.ecrire(P.defauts(), { onglet: 'vir' });
  let L = P.lire(l.replace('theme=', 'theme=%C2%A7').replace('props=1', 'props=beaucoup').replace('inv=20', 'inv=250').replace('den=3', 'den=0'));
  assert.deepEqual(codes(L).sort(), ['partiel', 'partiel', 'valeur', 'valeur']);
  assert.deepEqual([L.etat.theme, L.etat.props, L.etat.inv, L.etat.den], ['', 1, 100, 1]);
  // Variante inconnue : France, et les sons du lien sont jugés dans cette variante.
  L = P.lire(l.replace('var=fr', 'var=be').replace('sons=', 'sons=s.%CA%83.zz').replace('jeux=s.%CA%83', 'jeux=s.%CA%83,q.q'));
  assert.deepEqual([L.etat.var, L.etat.sons, L.etat.jeux], ['fr', ['s', 'ʃ'], ['s ʃ']]);
  assert.deepEqual(codes(L).sort(), ['partiel', 'partiel', 'valeur']);
  // Un son du Québec dans un lien de France : écarté avec un avis ; dans un lien du Québec, gardé.
  const dz = V.INV.qc.c.map(x => x[0]).find(p => !V.INV.fr.c.some(y => y[0] === p));
  assert.ok(dz, 'un son propre au Québec');
  assert.deepEqual(P.lire(P.ecrire({ ...P.defauts(), sons: [dz] }, {})).etat.sons, []);
  assert.deepEqual(P.lire(P.ecrire({ ...P.defauts(), var: 'qc', jeux: [], sons: [dz] }, {})).etat.sons, [dz]);
  // Pourcentage mal formé et morceaux vides : un avis, pas d'exception.
  L = P.lire('#vir?pl=1&voix=%E0%A4%A&&=x&props=2');
  assert.ok(codes(L).includes('valeur') && codes(L).includes('illisible'));
  assert.equal(L.etat.props, 2);
  // Clé répétée : la première valeur compte.
  L = P.lire('#vir?pl=1&props=2&props=7');
  assert.equal(L.etat.props, 2);
  assert.ok(codes(L).includes('double'));
});

test('l’App avec le lien : réglage que le lien ne connaît pas, valeur neutre et avis', () => {
  const l = P.ecrire({ ...P.defauts(), orn: 4 }, { onglet: 'vir' }).replace(/&enf=\d+/, '').replace(/&pinv=\d+/, '');
  const L = P.lire(l);
  assert.deepEqual(codes(L), ['absent']);
  assert.deepEqual(L.avis[0].cles, ['enf', 'pinv']);
  assert.deepEqual([L.etat.enf, L.etat.pinv, L.etat.orn], [cle('enf').d, cle('pinv').d, 4]);
});

test('une version d’après : réglage ajouté (valeur neutre), renommé (ancienne clé relue), valeur renommée, réglage retiré', () => {
  const vieux = P.ecrire({ ...P.defauts(), sens: 80, pbase: 'meca' }, { onglet: 'vir' });
  const M2 = P.MANIFESTE.filter(m => m.k !== 'enf').map(m => m.k === 'sens' ? { ...m, k: 'semant', ex: ['sens'] } : m.k === 'pbase' ? { ...m, vx: { meca: 'techno' } } : m)
    .concat([{ k: 'tempo', o: 'vir', nom: 'Tempo', t: 'ent', min: 0, max: 100, d: 50, abs: 0, depuis: '1.14.0', e: 'tempo' }]);
  const P2 = P.avec({ manifeste: M2, retires: [{ k: 'enf', en: '2.0.0', nom: 'Enfilades' }], version: '2.0.0' });
  const L = P2.lire(vieux);
  assert.deepEqual(codes(L).sort(), ['absent', 'retire']);
  assert.match(L.avis.find(a => a.code === 'retire').msg, /« Enfilades » a été retiré à la version 2\.0\.0/);
  assert.match(L.avis.find(a => a.code === 'absent').msg, /Tempo/);
  assert.equal(L.etat.tempo, 0, 'valeur neutre qui rend l’ancien tirage, et non la valeur de départ');
  assert.equal(L.etat.semant, 80);
  assert.equal(L.etat.pbase, 'techno');
  assert.ok(!('enf' in L.etat) && !('sens' in L.etat));
  // Dans l'autre sens : le lien de la version d'après, relu par celle-ci.
  const R = P.lire(P2.ecrire({ ...P2.defauts(), tempo: 70, semant: 30 }, { onglet: 'vir' }));
  assert.deepEqual(codes(R).sort(), ['absent', 'inconnu']);
  assert.deepEqual(R.avis.find(a => a.code === 'inconnu').cles, ['semant', 'tempo']);
  assert.deepEqual(R.avis.find(a => a.code === 'absent').cles, ['sens', 'enf']);
  assert.equal(R.etat.props, 1);
  // Un manifeste incohérent ne se construit pas.
  assert.throws(() => P.avec({ manifeste: [...P.MANIFESTE, { ...cle('props') }] }), /clé en double/);
  assert.throws(() => P.avec({ retires: [{ k: 'props' }] }), /retirée encore au manifeste/);
});

test('format de permalien d’une autre génération : relu au mieux, avec un avis', () => {
  const L = P.lire(P.ecrire({ ...P.defauts(), props: 3 }, {}).replace('pl=1', 'pl=2'));
  assert.deepEqual(codes(L), ['format']);
  assert.equal(L.etat.props, 3);
});

test('catalogues : le lien n’en porte que l’empreinte, et un écart est signalé', () => {
  assert.equal(P.cat, '0');
  const C = V.catalogues();
  const W = V.creer(C.filter(c => c.id !== 'med'));
  assert.notEqual(W.permalien.cat, '0');
  assert.equal(V.creer(C).permalien.cat, '0', 'les catalogues livrés rebâtis gardent l’empreinte 0');
  const l = W.permalien.ecrire({ ...W.permalien.defauts(), pbase: 'ornitho' }, { onglet: 'parasynthetiques' });
  assert.deepEqual(codes(W.permalien.lire(l)), []);
  assert.deepEqual(codes(P.lire(l)), ['catalogues']);
  // Dans l'autre sens, une base de tournures absente des catalogues actifs retombe sur les mots du lexique.
  const L = W.permalien.lire(P.ecrire({ ...P.defauts(), pbase: 'med' }, { onglet: 'parasynthetiques' }));
  assert.deepEqual(codes(L).sort(), ['catalogues', 'valeur']);
  assert.equal(L.etat.pbase, 'mots');
});

test('entrées hostiles : longueurs bornées, listes bornées, rien d’exécuté ni d’exception', () => {
  const long = 'a'.repeat(50000);
  let L = P.lire(`#poemes?pl=1&texte=${long}&voix=${long}&places=${Array.from({ length: 40 }, (_, i) => 'm' + i).join(',')}&morph=${long}&germe=7`);
  assert.equal(L.compo.texte.length, cle('texte').lmax);
  assert.equal(L.etat.voix.length, cle('voix').lmax);
  assert.equal(L.etat.places.length, 12);
  assert.deepEqual(L.etat.morph, []);
  assert.ok(!('germe' in L.compo));
  L = P.lire('#vir?pl=1&props=99999999999999999999&orn=-3&germe=0&places=a~b~c~d~e~f,~~,x~zz~m&__proto__=1&constructor=2&app=<script>&cat=%00');
  assert.deepEqual([L.etat.props, L.etat.orn, L.compo.germe, L.etat.places, L.app], [1, 0, 1, [], null]);
  assert.equal(Object.getPrototypeOf(L.etat), Object.prototype);
  for (const f of ['#vir?', '#?', '#vir?&&&', '#vir?=', '#%?%', '#vir?pl=%', '#vir?pl', '#' + '?'.repeat(999)]) assert.doesNotThrow(() => P.lire(f), f);
});

test('empreinte : courte, stable, sensible au texte', () => {
  assert.match(P.empreinte('Six chats sachant chasser'), /^[0-9a-z]{7}$/);
  assert.equal(P.empreinte('abc'), P.empreinte('abc'));
  assert.notEqual(P.empreinte('abc'), P.empreinte('abd'));
  assert.equal(P.empreinte(''), '0ztntfp');
});

test('même germe et mêmes réglages relus du lien : même phrase, même empreinte', () => {
  const e = { ...P.defauts(), jeux: ['s ʃ'], props: 2, orn: 2, den: 5 }, g = { groups: [['s', 'ʃ']], props: 2, orn: 2, den: 5, inv: 20, sens: 60, theme: '', enf: 25, v: 'fr', seed: 4242 };
  const a = V.gen(g), L = P.lire(P.ecrire({ ...e, germe: 4242 }, { onglet: 'vir', sig: P.empreinte(a.text) })), E = L.etat;
  const b = V.gen({ groups: E.jeux.map(k => k.split(' ')), props: E.props, orn: E.orn, den: E.den, inv: E.inv, sens: E.sens, theme: E.theme, enf: E.enf, v: E.var, seed: L.compo.germe });
  assert.equal(P.empreinte(b.text), L.sig);
});

// Garde-fous pour les changements à venir de la page.
test('tout réglage gardé par la page est au manifeste', () => {
  const lit = html.match(/const st=\{([^\n]*?)\};\n/);
  assert.ok(lit, 'état de départ de la page introuvable');
  const cles = [...lit[1].matchAll(/(?:^|,)([a-z]+):/g)].map(m => m[1]).concat(['pa']);
  const racines = new Set(P.MANIFESTE.filter(m => m.e).map(m => m.e.split('.')[0]));
  for (const k of cles) assert.ok(racines.has(k),
    `le réglage « ${k} » de la page n'est pas au manifeste des permaliens : ajoute sa ligne à MANIFESTE dans site/engine.js, par exemple {k:'${k}',o:'vir',nom:'…',t:'ent',min:0,max:100,d:…,abs:…,depuis:'${V.VERSION}',e:'${k}'}`);
  assert.ok(cles.length >= 20, 'état de départ mal lu');
});

test('toute clé du manifeste sans chemin est liée à la main dans la page, à l’écriture et à la lecture', () => {
  for (const m of P.MANIFESTE) {
    if (m.e && !m.c) continue;
    assert.match(html, new RegExp(`\\be\\.${m.k}\\b`), `${m.k} : absent de lienEtat`);
    assert.ok(new RegExp(`\\b[EC]\\.${m.k}\\b`).test(html) || new RegExp(`'${m.k}'`).test(html), `${m.k} : absent de lienOuvre`);
  }
});

test('un nouveau réglage porte sa version d’arrivée, et depuis ne dépasse pas la version du moteur', () => {
  const n = v => v.split('.').map(Number).reduce((a, x) => a * 1000 + x, 0);
  for (const m of P.MANIFESTE) if (m.depuis) assert.ok(/^\d+\.\d+\.\d+$/.test(m.depuis) && n(m.depuis) <= n(V.VERSION), m.k);
});
