// Mesure de la morphologie de site/engine.js contre deux références ouvertes, que ce dépôt n'embarque pas.
//   node tools/couverture.js --ipa <fr_FR.txt> --verbiste <dossier> [--echecs 20]
// --ipa : dictionnaire de prononciations ipa-dict (open-dict-data/ipa-dict, fichier data/fr_FR.txt, licence MIT),
//         une ligne par mot : « mot<TAB>/api/ » (variantes séparées par des virgules).
// --verbiste : dossier xml des données de Verbiste (licence GPL), qui contient verbs/verbs-fr.xml
//              et conjugations/conjugations-fr.xml (on les trouve par exemple dans le paquet Python verbecc).
// Rend : part des mots d'ipa-dict transcrits juste (exacte, puis souple : schwa, timbres e/ɛ, o/ɔ, ø/œ, a/ɑ, ɛ̃/œ̃ confondus),
// part des formes conjuguées justes par temps, part des formes dont l'API est juste, et des exemples d'échecs.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const V = require('../site/engine.js');

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const ipaFile = arg('--ipa'), vdir = arg('--verbiste'), nShow = +(arg('--echecs') || 20);
if (!ipaFile && !vdir) { console.error('usage : node tools/couverture.js --ipa <fr_FR.txt> --verbiste <dossier xml> [--echecs 20]'); process.exit(2); }

const norm = s => s.normalize('NFD').replace(/[ˈˌ.ːʼ]/g, '').replace(/ɡ/g, 'g');
const loose = s => norm(s).replace(/ij/g, 'j').replace(/ə/g, '').replace(/ɑ(?!̃)/g, 'a').replace(/ɔ(?!̃)/g, 'o')
  .replace(/ɛ(?!̃)/g, 'e').replace(/œ(?!̃)/g, 'ø').replace(/œ̃/g, 'ɛ̃');
const pct = (a, b) => (100 * a / Math.max(1, b)).toFixed(1) + ' %';
const sample = (a, n) => a.filter((_, i) => i % Math.max(1, Math.ceil(a.length / n)) === 0).slice(0, n);

const IPA = new Map();
if (ipaFile) {
  for (const l of fs.readFileSync(ipaFile, 'utf8').split('\n')) {
    const [w, p] = l.split('\t');
    if (w && p && !/[\s'’-]/.test(w)) IPA.set(w, p.split(',').map(x => x.trim().replace(/^\/|\/$/g, '')));
  }
  let ex = 0, lo = 0;
  const bad = [];
  for (const [w, refs] of IPA) {
    // Hors contexte, « plantent » peut être un nom ou un verbe : -ent se lit des deux façons.
    const gs = [V.M.g2p(w), ...(/ent$/.test(w) ? [V.M.g2p(w, { verb: 1, p6: 1 })] : [])];
    if (gs.some(g => refs.some(r => norm(r) === norm(g)))) ex++;
    if (gs.some(g => refs.some(r => loose(r) === loose(g)))) lo++; else bad.push(`${w} /${gs[0]}/ au lieu de /${refs[0]}/`);
  }
  console.log(`Graphie → API, ${IPA.size} mots d'ipa-dict : exacts ${pct(ex, IPA.size)}, justes à e muet et timbre près ${pct(lo, IPA.size)}`);
  for (const b of sample(bad, nShow)) console.log('  ' + b);
}

if (vdir) {
  const read = f => fs.readFileSync(path.join(vdir, f), 'utf8');
  const conj = read('conjugations/conjugations-fr.xml'), verbs = read('verbs/verbs-fr.xml');
  const SEC = { pres: ['Indicatif', 'présent'], impf: ['Indicatif', 'imparfait'], fut: ['Indicatif', 'futur-simple'], ps: ['Indicatif', 'passé-simple'],
    cond: ['Conditionnel', 'présent'], subjp: ['Subjonctif', 'présent'], subji: ['Subjonctif', 'imparfait'], imp: ['Imperatif', 'imperatif-présent'],
    ppr: ['Participe', 'participe-présent'], pp: ['Participe', 'participe-passé'] };
  const TPL = {};
  for (const m of conj.matchAll(/<template name="([^"]*)">([\s\S]*?)<\/template>/g)) {
    const t = {};
    for (const k in SEC) {
      const [a, b] = SEC[k], s = m[2].match(new RegExp(`<${a}>[\\s\\S]*?<${b}>([\\s\\S]*?)</${b}>`));
      t[k] = s ? [...s[1].matchAll(/<p>([\s\S]*?)<\/p>/g)].map(p => [...p[1].matchAll(/<i>([^<]*)<\/i>/g)].map(x => x[1])) : null;
    }
    TPL[m[1]] = t;
  }
  const list = [...verbs.matchAll(/<v><i>([^<]*)<\/i><t>([^<]*)<\/t>/g)].map(x => [x[1], x[2]]);
  let nv = 0, vok = 0, slots = 0, ok = 0, pn = 0, pe = 0, pl = 0;
  const byT = {}, bad = [], pbad = [];
  for (const [inf, tn] of list) {
    const tp = TPL[tn];
    if (!tp) continue;
    const rad = inf.slice(0, inf.length - tn.split(':')[1].length), T = V.M.simple(inf);
    nv++;
    let all = true;
    for (const k in SEC) {
      if (!tp[k]) continue;
      tp[k].forEach((vs, i) => {
        if (!vs.length) return;
        const want = vs.map(v => rad + v), got = T && T[k] ? T[k][i] : undefined;
        slots++; (byT[k] = byT[k] || [0, 0])[1]++;
        if (got && want.includes(got)) {
          ok++; byT[k][0]++;
          const r = IPA.get(got);
          if (r) {
            pn++;
            const g = V.M.api(got, k, i, T);
            if (r.some(x => norm(x) === norm(g))) pe++;
            if (r.some(x => loose(x) === loose(g))) pl++; else pbad.push(`${got} /${g}/ au lieu de /${r[0]}/`);
          }
        } else { all = false; bad.push(`${inf} (${k} ${i + 1}) : ${got || 'rien'} au lieu de ${want.join(' ou ')}`); }
      });
    }
    if (all) vok++;
  }
  console.log(`Conjugaison, ${nv} verbes de Verbiste : entièrement justes ${pct(vok, nv)} ; formes ${slots}, justes ${pct(ok, slots)}`);
  for (const k in byT) console.log(`  ${k} ${pct(byT[k][0], byT[k][1])}`);
  for (const b of sample(bad, nShow)) console.log('  ' + b);
  if (pn) {
    console.log(`API des formes justes présentes dans ipa-dict : ${pn}, exactes ${pct(pe, pn)}, justes à e muet et timbre près ${pct(pl, pn)}`);
    for (const b of sample(pbad, nShow)) console.log('  ' + b);
  }
}
