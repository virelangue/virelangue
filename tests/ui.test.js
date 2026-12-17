// Test de l'interface dans le Chrome installé sur la machine, piloté par le protocole DevTools.
// Aucune dépendance : node:http sert site/, le WebSocket et fetch intégrés à Node (22+) parlent à Chrome.
// Sans Chrome, le test est sauté en local et échoue en CI. CHROME_PATH force le binaire.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn, execFileSync } = require('node:child_process');

const site = path.join(__dirname, '..', 'site');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const c of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try { return execFileSync('which', [c], { encoding: 'utf8' }).trim(); } catch {}
  }
  return null;
}

function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(site, rel);
    if (!file.startsWith(site + path.sep) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

// Chaque étape a sa limite de temps : un blocage devient un échec nommé, jamais une attente sans fin.
const within = (promise, ms, label) => {
  let timer;
  return Promise.race([promise, new Promise((_, j) => { timer = setTimeout(() => j(new Error(`délai dépassé (${ms} ms) : ${label}`)), ms); })])
    .finally(() => clearTimeout(timer));
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function launch(bin, log) {
  let dir, proc, ws = null;
  const start = () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-chrome-'));
    const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'];
    if (process.getuid && process.getuid() === 0) args.unshift('--no-sandbox');
    proc = spawn(bin, args, { stdio: 'ignore' });
  };
  start();
  // Chrome écrit encore dans son profil pendant qu'il s'arrête : attendre sa fin, puis réessayer le ménage.
  // Un dossier temporaire resté là ne doit ni masquer le résultat du scénario ni laisser le serveur ouvert.
  const close = async () => {
    try { ws && ws.close(); } catch {}
    if (proc.exitCode === null && proc.signalCode === null) {
      const gone = new Promise(r => proc.once('exit', r));
      proc.kill('SIGKILL');
      await within(gone, 5000, 'arrêt de Chrome').catch(() => {});
    }
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); }
    catch (e) { log(`profil temporaire non supprimé : ${e.code || e.message}`); }
  };
  try {
    // Vu en CI : Chrome muet au démarrage, sans s'arrêter, alors que le même code passait à la relance du job.
    // Passé 30 s, il est arrêté et relancé une fois sur un profil neuf. Le temps de démarrage est noté.
    const t0 = Date.now();
    let portFile;
    for (let essai = 1; ; essai++) {
      portFile = path.join(dir, 'DevToolsActivePort');
      for (let i = 0; i < 300 && !fs.existsSync(portFile); i++) {
        if (proc.exitCode !== null) throw new Error(`Chrome s'est arrêté (code ${proc.exitCode})`);
        await sleep(100);
      }
      if (fs.existsSync(portFile)) break;
      if (essai === 2) throw new Error('Chrome n’a pas ouvert son port DevTools en 30 s, relance comprise');
      log('Chrome muet après 30 s : arrêt et relance');
      await close();
      start();
    }
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
    log(`Chrome prêt sur le port ${port} en ${Date.now() - t0} ms`);
    let page = null;
    for (let i = 0; i < 50 && !page; i++) {
      const list = await within(fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json()), 5000, 'liste des onglets');
      page = list.find(p => p.type === 'page');
      if (!page) await sleep(100);
    }
    if (!page) throw new Error('aucun onglet dans Chrome');
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await within(new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('WebSocket DevTools en erreur')); }), 10000, 'connexion DevTools');
    log('DevTools connecté');
    let id = 0; const pending = new Map(), listeners = [];
    ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.j(new Error(m.error.message)) : p.r(m.result); }
      else listeners.forEach(f => f(m));
    };
    const send = (method, params = {}, ms = 10000) =>
      within(new Promise((r, j) => { pending.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params })); }), ms, method);
    return { send, on: f => listeners.push(f), close };
  } catch (e) {
    await close();
    throw e;
  }
}

// Exécuté dans la page ; renvoie la liste des échecs.
const scenario = async () => {
  const f = [], $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (p, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (p()) return true; await sleep(50); } return false; };
  const text = () => $('#tw').textContent.trim();
  if (!await until(() => text().length > 0)) f.push('aucune phrase au chargement');
  if (!$('#ipa').textContent.includes('/')) f.push('ligne API absente');
  if ($('#ver').textContent !== window.VL.VERSION) f.push('version non affichée');
  // Sans rien de gardé, l'adresse porte les valeurs de départ du manifeste des permaliens : ce qu'un lien ne dit pas
  // vaut alors ce que la page montre au départ. La voix dépend de l'appareil.
  {
    const P = window.VL.permalien, D = P.defauts(), L = P.lire(location.hash);
    const ecarts = P.MANIFESTE.filter(m => !m.c && m.k !== 'voix' && JSON.stringify(L.etat[m.k]) !== JSON.stringify(D[m.k])).map(m => m.k + '=' + JSON.stringify(L.etat[m.k]));
    if (!L.lien || L.avis.length || ecarts.length) f.push('valeurs de départ de la page et du manifeste différentes : ' + ecarts.join(', ') + ' ; ' + location.hash);
  }
  // Jeux de sons : tous offerts, groupés sous le nom de leur catalogue.
  if (document.querySelectorAll('#pre button').length !== window.VL.PRESETS.fr.length || document.querySelectorAll('#pre .pg').length !== 3 || $('#pre .pg').textContent !== window.VL.CATALOGUES.find(c => c.id === 'fr_FR').nom) f.push('jeux de sons non groupés par catalogue : ' + document.querySelectorAll('#pre .pg').length);
  let before = text(); $('#go').click();
  if (!await until(() => text() !== before)) f.push('Générer sans effet');
  $('#var-qc').click(); $('#all').click();
  for (const [id, v] of [['props', 3], ['orn', 4], ['den', 8]]) {
    const e = $('#' + id); e.value = v;
    e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
  }
  before = text(); $('#go').click();
  if (!await until(() => text() !== before && text().length > 100)) f.push('pas de phrase longue en mode Québec');
  {
    // Longueur et difficulté séparées : une puce de longueur ne touche ni la densité, ni l'articulation, ni la rigueur, et inversement.
    const puce = (id, n) => document.querySelectorAll(id + ' button')[n], val = id => $('#' + id).value;
    if (document.querySelectorAll('#lng button').length !== 5 || document.querySelectorAll('#lvl button').length !== 5) f.push('cinq puces de longueur et cinq de difficulté attendues');
    puce('#lng', 2).click();
    if (val('props') !== '2' || val('orn') !== '2' || val('den') !== '8') f.push('puce Moyenne : ' + [val('props'), val('orn'), val('den')].join(' '));
    puce('#lvl', 3).click();
    if (val('props') !== '2' || val('orn') !== '2' || val('den') !== '9' || val('art') !== '80' || val('rig') !== '80') f.push('puce Ridicule : ' + [val('props'), val('orn'), val('den'), val('art'), val('rig')].join(' '));
    if (puce('#lng', 2).getAttribute('aria-pressed') !== 'true' || puce('#lvl', 3).getAttribute('aria-pressed') !== 'true' || puce('#lvl', 0).getAttribute('aria-pressed') !== 'false') f.push('puces de longueur ou de difficulté non marquées');
    if (!await until(() => /\d+ passages? serrés? sur \d+ syllabes?/.test($('#meta').textContent))) f.push('passages serrés absents : ' + $('#meta').textContent);
    // Articulation bornée de 0 à 100, écarts fins par défaut, sons voisins proposés sous le tableau.
    { const e = $('#art'); e.value = 250; e.dispatchEvent(new Event('change', { bubbles: true })); }
    if (val('art') !== '100') f.push('articulation non plafonnée à 100 : ' + val('art'));
    if (!$('#ec-fins').checked || $('#ec-grands').checked) f.push('écarts fins non cochés au départ');
    $('#ec-grands').click();
    if (!$('#ec-grands').checked) f.push('grands trajets non cochés');
    $('#ec-fins').click();
    // Rigueur et figures de diction : quatre réglages de 0 à 100 %. La rigueur suit la puce de difficulté ; les paronymes sont à 100 % au départ.
    const regle = (id, v) => { const e = $('#' + id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
    if (document.querySelectorAll('#fig input[type=number]').length !== 4) f.push('rigueur et trois figures attendues en pourcentages');
    else {
      if (val('rig') !== '80') f.push('rigueur après la puce Ridicule : ' + val('rig'));
      if (val('par') !== '100' || val('ama') !== '0' || val('voy') !== '0') f.push('figures au départ : les paronymes à 100 % seuls attendus');
      regle('ama', 250); regle('voy', 60);
      if (val('ama') !== '100' || val('voy') !== '60') f.push('figure non réglée ou non plafonnée : ' + val('ama') + ' ' + val('voy'));
      if (!await until(() => /\d+ paronymes? · \d+ amas, \d+ jonctions? · \d+ voyelles? tournantes?/.test($('#meta').textContent))) f.push('comptes des figures absents : ' + $('#meta').textContent);
      regle('ama', 0); regle('voy', 0); regle('par', 0);
      if (!await until(() => /\d+ mots/.test($('#meta').textContent) && !/paronyme|amas|tournante/.test($('#meta').textContent))) f.push('figures à 0 % encore comptées : ' + $('#meta').textContent);
      regle('par', 100); regle('rig', 100);
      if (puce('#lvl', 3).getAttribute('aria-pressed') !== 'false') f.push('puce Ridicule encore marquée à 100 % de rigueur');
      if (!await until(() => /\d+ mots? pleins? sur \d+ tien(t|nent) un groupe/.test($('#meta').textContent))) f.push('tenue des groupes absente : ' + $('#meta').textContent);
      if (!/Tenue garantie à 100 % de rigueur : (\/.+\/|\d+ groupes?) (présent|ensemble|voisins|soudés)/.test($('#exg').textContent)) f.push('niveau garanti absent : ' + $('#exg').textContent);
      regle('rig', 80);
    }
    $('#none').click();
    if (!$('#voisb').hidden) f.push('sons voisins affichés sans son ciblé');
    $('#pre button').click();
    const cibles = () => document.querySelectorAll('#tgt b').length, nc = cibles();
    if ($('#voisb').hidden || !$('#vois button')) f.push('sons voisins absents');
    else { $('#vois button').click(); if (cibles() !== nc + 1) f.push('son voisin non ajouté à la cible : ' + cibles()); }
    $('#none').click(); $('#all').click();
    // La suite du scénario repart des réglages d'avant ce bloc, sur une phrase affichée.
    for (const [id, v] of [['props', 3], ['orn', 4], ['den', 8], ['art', 30], ['rig', 30]]) { const e = $('#' + id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }
    if (!await until(() => /\d+ mots/.test($('#meta').textContent))) f.push('pas de phrase après les réglages de difficulté : ' + $('#meta').textContent);
  }
  if (!/\d+ mots/.test($('#meta').textContent)) f.push('compte de mots absent : ' + $('#meta').textContent);
  if (!/germe \d+/.test($('#meta').textContent)) f.push('germe absent : ' + $('#meta').textContent);
  if ($('label[for=seed]').textContent !== 'Germe') f.push('étiquette Germe absente');
  if (/graine|canada|fr-CA/i.test(document.body.innerText)) f.push('graine, Canada ou fr-CA affiché');
  const bg = getComputedStyle($('#stage'));
  if (!/0, 61, 165|6, 48, 127/.test(bg.backgroundColor) || !/gradient/.test(bg.backgroundImage)) f.push('fond bleu du Québec absent : ' + bg.backgroundColor);
  if (bg.animationName !== 'none' || !/^0s/.test(bg.transitionDuration)) f.push('animation sur le fond');
  if (!/[\u032f]|ː/.test(window.VL.ALLV.qc.map(e => e.pq).join(' '))) f.push('ni allongement ni diphtongue en variante du Québec');
  // Sens, thème et enfilades : thème choisi ou tiré affiché avec la phrase, aucun thème à 0 % de sens, bornes tenues.
  const set = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
  const meta = () => $('#meta').textContent;
  if ($('#theme').options.length < 30) f.push('liste des thèmes trop courte : ' + $('#theme').options.length);
  set('#theme', 'M');
  if (!await until(() => /thème : mer/.test(meta()))) f.push('thème choisi non affiché : ' + meta());
  set('#theme', '');
  if (!await until(() => /thème tiré : \p{L}/u.test(meta()))) f.push('thème tiré non affiché : ' + meta());
  set('#sens', 0);
  if (!await until(() => /germe \d+/.test(meta()) && !/thème/.test(meta()))) f.push('thème affiché à 0 % de sens : ' + meta());
  set('#sens', 250); set('#enf', -5);
  if ($('#sens').value !== '100' || $('#enf').value !== '0') f.push('sens ou enfilades hors bornes : ' + $('#sens').value + ', ' + $('#enf').value);
  if (!await until(() => /thème tiré : /.test(meta()))) f.push('pas de phrase à 100 % de sens et 0 % d’enfilades : ' + meta());
  // Mots inventés : réglage borné de 0 à 100 %, et compte des dérivés affiché.
  const inv = d => document.querySelector(`.num button[data-f="inv"][data-d="${d}"]`);
  for (let i = 0; i < 15; i++) inv('10').click();
  if ($('#inv').value !== '100') f.push('mots inventés non plafonnés à 100 : ' + $('#inv').value);
  for (let i = 0; i < 15; i++) inv('-10').click();
  if ($('#inv').value !== '0') f.push('mots inventés non bornés à 0 : ' + $('#inv').value);
  // Le compte parcourt tout le lexique par tranches, en arrière-plan : il arrive après quelques secondes.
  if (!await until(() => +$('#nder').textContent > 50000, 45000)) f.push('compte des mots dérivés absent : ' + $('#nder').textContent);
  // Onglets : Virelangues ouvert au chargement, Mots et Parasynthétiques chacun dans le sien, l'adresse suit.
  const shown = id => !$(id).hidden && $(id).getClientRects().length > 0;
  if (!shown('#p-vir') || shown('#p-mots') || $('#t-vir').getAttribute('aria-selected') !== 'true') f.push('onglet Virelangues non ouvert au chargement');
  if ($('#p-vir').contains($('#mots')) || !$('#p-mots').contains($('#w')) || $('#p-mots').contains($('#pa')) || !$('#p-parasynthetiques').contains($('#pa')) || !$('#p-parasynthetiques').contains($('#fq'))) f.push('Mots ou parasynthétiques hors de leur onglet');
  if (document.querySelectorAll('#tabs [role=tab]').length !== 5 || shown('#p-parasynthetiques') || shown('#p-catalogues')) f.push('cinq onglets attendus, un seul ouvert');
  $('#t-mots').click();
  if (shown('#p-vir') || !shown('#p-mots') || !shown('#w') || shown('#stage')) f.push('onglet Mots non affiché');
  if (!location.hash.startsWith('#mots?pl=1&') || $('#t-mots').getAttribute('aria-selected') !== 'true') f.push('adresse ou état de l’onglet Mots : ' + location.hash);
  if (!/Québec/.test($('#mctx').textContent) || !/\//.test($('#mctx').textContent)) f.push('variante et sons absents de l’onglet Mots : ' + $('#mctx').textContent);
  // Les clics sur « Mots inventés » ont lancé une génération différée : on attend qu'elle soit affichée avant de comparer.
  do { before = text(); await sleep(250); } while (before !== text());
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true })); await sleep(300);
  if (text() !== before) f.push('raccourci G actif hors de l’onglet Virelangues');
  // Mots : un verbe inventé conjugué, un nom inventé dérivé.
  if (!await until(() => /libellulerai/.test($('#wo').textContent))) f.push('libelluler non conjugué au chargement');
  $('#w').value = 'libellule'; $('#wgo').click();
  if (!/libellulement/.test($('#wo').textContent)) f.push('libellulement absent : ' + $('#wo').textContent.slice(0, 200));
  // Sens : un mot du lexique montre ses champs et ses voisins, qui se déclinent d'un toucher.
  $('#w').value = 'baleine'; $('#wgo').click();
  if (!/Sens et mots voisins \(12\)/.test($('#wo').textContent) || !/Champs : mer/.test($('#wo').textContent)) f.push('sens de baleine absent : ' + $('#wo').textContent.slice(0, 200));
  const vz = $('#wo .cmb .chips button[data-w]');
  if (vz) { const w = vz.dataset.w; vz.click(); if ($('#w').value !== w || !/baleine\s*›/.test($('#wo .crumbs')?.textContent || '')) f.push('voisin non décliné : ' + w); } else f.push('aucun voisin à toucher');
  $('#w').value = 'se lever'; $('#wg').value = 'f'; $('#wg').dispatchEvent(new Event('change', { bubbles: true }));
  if (!/je me suis levée/.test($('#wo').textContent)) f.push('accord avec être absent');
  // Parasynthétiques : leur onglet tire un mot à l'ouverture, puis chaque terme de la formule s'ajuste.
  $('#t-parasynthetiques').click();
  if (!shown('#p-parasynthetiques') || shown('#p-mots') || shown('#p-vir') || !location.hash.startsWith('#parasynthetiques?pl=1&') || $('#t-parasynthetiques').getAttribute('aria-selected') !== 'true') f.push('onglet Parasynthétiques non affiché : ' + location.hash);
  if (!/Québec/.test($('#actx').textContent) || !/\//.test($('#actx').textContent)) f.push('variante et sons absents de l’onglet Parasynthétiques : ' + $('#actx').textContent);
  const dits = () => [...document.querySelectorAll('#pao li > p:first-child')].map(x => x.textContent);
  const tape = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
  if (dits().length !== 3 || !/-tu \?$/.test(dits()[1]) || !/^dé/.test($('#paw').textContent) || !$('#fn').value || !$('#fa').value || !$('#fc').value) f.push('parasynthétique absent à l’ouverture : ' + $('#pao').textContent.slice(0, 200));
  if ($('#fb').value !== 'mots' || !shown('#fn') || shown('#ft') || $('#fs').value !== 'je' || $('#fq').value !== 'quand' || $('#fp').value !== 'dé' || $('#fe').checked || $('#fv').value !== 'être') f.push('formule de départ inattendue');
  if ($('#fs').options.length !== 9 || $('#fq').options.length < 12 || $('#fp').options.length < 6 || $('#fl').options.length < 8) f.push('listes de la formule incomplètes');
  if ($('#ftm').options.length !== 6 || $('#ftm').value !== 'futur' || $('#fx').options.length < 40 || $('#fx').value !== '' || !shown('#fx') || !shown('#ftm')) f.push('temps ou champ de sens absents de la formule : ' + $('#ftm').value + ' / ' + $('#fx').value);
  // Même germe, même mot ; « Composer » garde le pronom et la question choisis.
  set('#pas', '5'); $('#par').click(); const pa5 = $('#paw').textContent;
  $('#pa').click(); set('#pas', '5'); $('#par').click();
  if ($('#paw').textContent !== pa5 || !/Germe 5/.test($('#pao').textContent)) f.push('germe non rejoué : ' + pa5 + ' / ' + $('#paw').textContent);
  set('#fs', 'nous'); set('#fq', 'pourquoi');
  if (!/^Nous sommes d(?:es? |')/.test(dits()[0]) || !/^Pourquoi vous .*-vous \?$/.test(dits()[1]) || !/^Nous nous .* parce que /.test(dits()[2]) || $('#paw').textContent !== pa5) f.push('pronom ou question sans effet : ' + dits().join(' | '));
  $('#pa').click();
  if (!/^Pourquoi vous .*-vous \?$/.test(dits()[1]) || $('#fs').value !== 'nous') f.push('pronom et question perdus au tirage suivant : ' + dits()[1]);
  // Le champ de sens : le tirage y prend ses mots, et le champ reste au tirage suivant.
  set('#fs', 'je'); set('#fq', 'quand');
  const medical = w => ['fr', 'qc'].some(v => (window.VL.sem.champsDe(w, v) || []).some(x => x.c === 'p'));
  set('#fx', 'p');
  if (!medical($('#fn').value) || !medical($('#fc').value) || !/-tu \?$/.test(dits()[1])) f.push('tirage hors du champ choisi : ' + $('#fa').value + ' ' + $('#fn').value + ' ' + $('#fc').value);
  $('#pa').click();
  if ($('#fx').value !== 'p' || !medical($('#fn').value) || JSON.parse(localStorage.getItem('vl2.s')).pa.champ !== 'p') f.push('champ de sens perdu au tirage suivant : ' + $('#fx').value + ' ' + $('#fn').value);
  set('#fx', '');
  // Les mots s'écrivent à la main : adjectifs accordés, nom, lien, complément.
  tape('#fa', 'gros gras grand'); tape('#fn', 'grain'); tape('#fc', 'orge');
  if ($('#paw').textContent !== 'dégrosgrasgrandgraindorger' || dits()[1] !== 'Quand te dégrosgrasgrandgraindorgeras-tu ?' || $('#fg').value !== 'm') f.push('termes écrits à la main sans effet : ' + $('#paw').textContent);
  tape('#fn', 'baleine'); tape('#fa', 'gros'); tape('#fc', '');
  if (dits()[0] !== 'Je suis une grosse baleine.' || $('#fg').value !== 'f' || $('#paw').textContent !== 'dégrossebaleiner') f.push('accord ou genre du nom écrit : ' + dits()[0]);
  // Tournures : une base par catalogue qui en a (médecine, mécanique, techno, ornithologie, diction), une tournure tirée, puis la sienne.
  if ([...$('#fb').options].map(o => o.value).join() !== 'mots,med,meca,techno,ornitho,ortho' || !/Médecine/.test($('#fb').options[1].textContent)) f.push('bases de tournures : ' + [...$('#fb').options].map(o => o.textContent).join());
  set('#fb', 'med');
  if (shown('#fn') || !shown('#ft') || !$('#ft').value || document.querySelectorAll('#ftl option').length < 100 || !$('#fe').checked || $('#fv').value !== 'avoir') f.push('tournure médicale non tirée : ' + $('#ft').value);
  tape('#ft', 'sclérose en plaques');
  if ($('#paw').textContent !== 'déensclérosenplaquer' || dits()[0] !== "J'ai une sclérose en plaques." || dits()[1] !== 'Quand te déensclérosenplaqueras-tu ?') f.push('sclérose en plaques : ' + dits().join(' | '));
  // Le temps de la question et de la réponse.
  set('#ftm', 'passé composé');
  if (dits()[1] !== "Quand t'es-tu déensclérosenplaqué ?" || !/^Je me suis déensclérosenplaqué quand /.test(dits()[2]) || $('#paw').textContent !== 'déensclérosenplaquer') f.push('passé composé : ' + dits().join(' | '));
  set('#ftm', 'passé simple');
  if (dits()[1] !== 'Quand te déensclérosenplaquas-tu ?' || shown('#fx') || JSON.parse(localStorage.getItem('vl2.s')).pa.temps !== 'passé simple') f.push('passé simple : ' + dits().join(' | '));
  set('#ftm', 'futur');
  if (dits()[1] !== 'Quand te déensclérosenplaqueras-tu ?') f.push('retour au futur : ' + dits()[1]);
  set('#fp', 'dés');
  if ($('#paw').textContent !== 'désensclérosenplaquer') f.push('préfixe dés- sans effet : ' + $('#paw').textContent);
  $('#fe').checked = false; $('#fe').dispatchEvent(new Event('change', { bubbles: true })); set('#fp', 're');
  if ($('#paw').textContent !== 'resclérosenplaquer') f.push('préfixe re- sans en- : ' + $('#paw').textContent);
  set('#fb', 'meca');
  if (!$('#ft').value || $('#ft').value === 'sclérose en plaques' || !$('#fe').checked || !/^réen|^réem/.test($('#paw').textContent)) f.push('tournure technique non tirée : ' + $('#ft').value + ' ; ' + $('#paw').textContent);
  // La conjugaison s'ouvre sous le mot et suit les changements.
  $('#pac').click();
  if (!/Subjonctif/.test($('#pacj').textContent) || !$('#pacj').textContent.includes($('#paw').textContent)) f.push('conjugaison du parasynthétique absente');
  const spa = JSON.parse(localStorage.getItem('vl2.s')).pa;
  if (!spa || spa.base !== 'meca' || spa.pre !== 're' || spa.pronom !== 'je') f.push('formule non gardée : ' + JSON.stringify(spa));
  if (/undefined|NaN|\bnull\b/.test($('#parasynthetiques').textContent)) f.push('valeur vide dans Parasynthétiques');
  if ($('#parasynthetiques').scrollWidth > document.documentElement.clientWidth + 1) f.push('onglet Parasynthétiques plus large que la page');
  $('#fz').click();
  if ($('#fb').value !== 'mots' || !shown('#fn') || $('#fp').value !== 'dé' || !/^dé/.test($('#paw').textContent) || $('#ftm').value !== 'futur' || $('#fx').value !== '' || Object.keys(JSON.parse(localStorage.getItem('vl2.s')).pa).length) f.push('retour à la formule de départ : ' + $('#paw').textContent);
  $('#t-mots').click();
  // Combinaisons de combinaisons : re- sur dé-, et un mot tiré se décline à son tour, avec son fil.
  $('#w').value = 'douaner'; $('#wgo').click();
  if (!/Combinaisons de combinaisons \(\d+\)/.test($('#wo').textContent) || !$('#wo button[data-w="redédouaner"]')) f.push('redédouaner absent des combinaisons : ' + $('#wo').textContent.slice(0, 200));
  $('#wo button[data-w="dédouaner"]').click();
  if ($('#w').value !== 'dédouaner' || !/je dédouanerai/.test($('#wo').textContent) || !/douaner\s*›\s*dédouaner/.test($('#wo .crumbs')?.textContent || '')) f.push('dédouaner non décliné depuis douaner');
  $('#wo button[data-w="dédouanoir"]').click();
  if (!/nom masculin/.test($('#wo').textContent) || /Indicatif/.test($('#wo').textContent)) f.push('dédouanoir pris pour un verbe');
  $('#wo .crumbs button').click();
  if ($('#w').value !== 'douaner' || $('#wo .crumbs')) f.push('retour à douaner par le fil');
  // Mots savants : un mot écrit sans accents est décomposé et glosé ; le composeur fixe renfort, racine et suffixe.
  $('#w').value = 'maxiencephalite'; $('#wgo').click();
  if (!/maxi- \+ encéphal- \+ -ite · « grande inflammation du cerveau »/.test($('#wsv')?.textContent || '')) f.push('maxiencéphalite non décomposé : ' + $('#wo').textContent.slice(0, 200));
  $('#w').value = 'baleine'; $('#wgo').click();
  if ($('#wsv')) f.push('baleine prise pour un mot savant');
  if ($('#sx').options.length < 80 || $('#ss').options.length < 25 || $('#sr').options.length < 10 || $('#sc').options.length !== 7) f.push('listes du mot savant : ' + [$('#sc'), $('#sr'), $('#sx'), $('#ss')].map(e => e.options.length).join());
  set('#sr', 'maxi'); set('#sx', 'céphal'); set('#ss', 'algie'); $('#sgo').click();
  if ($('#w').value !== 'maxicéphalalgie' || !/« grande douleur de la tête »/.test($('#wsv')?.textContent || '') || !/nom féminin/.test($('#wo').textContent)) f.push('mot savant composé : ' + $('#w').value + ' ; ' + $('#wo').textContent.slice(0, 200));
  set('#sr', '?'); set('#sx', ''); set('#ss', ''); set('#sc', 'meca'); const sav1 = $('#w').value; $('#sgo').click();
  if ($('#w').value === sav1 || !$('#wsv') || [...$('#sx').options].some(o => o.value === 'céphal')) f.push('mot savant tiré dans un catalogue : ' + $('#w').value);
  set('#sc', '');
  if (/undefined|NaN|\bnull\b/.test($('#mots').textContent)) f.push('valeur vide dans Mots');
  if ($('#mots').scrollWidth > document.documentElement.clientWidth + 1) f.push('onglet Mots plus large que la page');
  $('#mset').click();
  if (!shown('#p-vir') || shown('#p-mots') || !location.hash.startsWith('#vir?pl=1&')) f.push('retour à l’onglet Virelangues : ' + location.hash);
  // Poèmes : troisième onglet ; syllabes comptées, rimes jugées, propositions qui tombent juste, texte gardé.
  $('#t-poemes').click();
  if (shown('#p-vir') || shown('#p-mots') || !shown('#p-poemes') || !shown('#pt')) f.push('onglet Poèmes non affiché');
  if (!location.hash.startsWith('#poemes?pl=1&') || $('#t-poemes').getAttribute('aria-selected') !== 'true') f.push('adresse ou état de l’onglet Poèmes : ' + location.hash);
  if (!/Québec/.test($('#pctx').textContent)) f.push('variante absente de l’onglet Poèmes : ' + $('#pctx').textContent);
  const ecris = s => { const a = $('#pt'); a.value = s; a.dispatchEvent(new Event('input', { bubbles: true })); };
  const etat = () => $('#pst').textContent, lignes = () => [...document.querySelectorAll('#pl li')].map(li => li.textContent);
  const quatrain = 'Heureux qui, comme Ulysse, a fait un beau voyage,\nOu comme cestuy-là qui conquit la toison,\nEt puis est retourné, plein d\'usage et raison,\nVivre entre ses parents le reste de son âge !\n';
  if ($('#pf').options.length < 10 || $('#pth').options.length < 30) f.push('formes ou thèmes absents : ' + $('#pf').options.length + ', ' + $('#pth').options.length);
  set('#pf', 'sonnet');
  if ($('#pm').value !== '12' || !shown('#pmb') || shown('#psb')) f.push('réglages du sonnet : mètre ' + $('#pm').value);
  ecris(quatrain);
  if (!await until(() => /Vers 5 sur 14/.test(etat()) && /rime A, avec « voyage »/.test(etat()))) f.push('état du sonnet : ' + etat());
  let li = lignes();
  if (li.length !== 4 || !li.every(t => /12 sur 12 syllabes/.test(t) && /césure à l’hémistiche/.test(t) && !/À revoir/.test(t)) || !/rime B, (suffisante|riche)/.test(li[2]) || !/rime A/.test(li[3])) f.push('vers par vers : ' + li.join(' | '));
  ecris(quatrain + 'Quand reverrai-je, hélas, de mon petit ');
  if (!await until(() => /10 sur 12 syllabes, il en reste 2/.test(etat()))) f.push('compte du vers en cours : ' + etat());
  const fin = $('#psf button[data-t]');
  if (!fin || !shown('#psf')) f.push('aucune fin de vers proposée');
  else {
    fin.click(); li = lignes();
    if (li.length !== 5 || !/12 sur 12 syllabes/.test(li[4]) || !/rime A/.test(li[4]) || /ne rime pas|même mot|À revoir/.test(li[4])) f.push('fin de vers fausse : ' + li[4]);
    if (!/Vers 6 sur 14/.test(etat()) || !/rime B, avec « toison »/.test(etat()) || !$('#pt').value.endsWith('\n')) f.push('après la fin de vers : ' + etat());
  }
  $('#pv').click();
  const pv = $('#pvo button[data-v]');
  if (!pv) f.push('aucun vers entier proposé : ' + $('#pvo').textContent);
  else {
    pv.click(); li = lignes();
    if (li.length !== 6 || !/12 sur 12 syllabes/.test(li[5]) || !/rime B/.test(li[5]) || /ne rime pas|même mot|À revoir/.test(li[5])) f.push('vers entier faux : ' + li[5]);
    if ($('#pvo').textContent !== '' || !/Vers 7 sur 14/.test(etat())) f.push('après le vers entier : ' + etat());
  }
  // Mots choisis : une racine du lexique revient dans les propositions ; un mot inconnu est signalé, puis enlevé.
  $('#pw').value = 'baleine xyzzy'; $('#pwa').click();
  if (document.querySelectorAll('#pwc button').length !== 2 || !/hors lexique/.test($('#pwc').textContent)) f.push('mots choisis : ' + $('#pwc').textContent);
  if (![...document.querySelectorAll('#pss button')].some(b => /baleine/.test(b.dataset.t))) f.push('baleine absente des propositions : ' + $('#pss').textContent.slice(0, 200));
  $('#pwc button[data-i="1"]').click();
  if (document.querySelectorAll('#pwc button').length !== 1 || /hors lexique/.test($('#pwc').textContent)) f.push('mot choisi non enlevé : ' + $('#pwc').textContent);
  const avant = $('#pss').textContent; $('#pr').click();
  if ($('#pss').textContent === avant) f.push('Autres suggestions sans effet');
  // Morphèmes, mots et parasynthétiques, en complément du lexique : réglages présents, famille choisie, mot inventé ajouté au vers.
  if ($('#pin').value !== '20' || document.querySelectorAll('#pmo button[data-m]').length < 25) f.push('réglages des mots inventés absents : ' + $('#pin').value);
  set('#pf', 'libre'); $('#pmo button[data-m="esque"]').click(); set('#pin', '100'); ecris('la baleine est ');
  const esques = () => [...document.querySelectorAll('#pss button')].filter(b => /esque\*$/.test(b.textContent));
  if ($('#pmo button[data-m="esque"]').getAttribute('aria-pressed') !== 'true' || !await until(() => esques().length > 4)) f.push('aucun mot en -esque proposé : ' + $('#pss').textContent.slice(0, 200));
  else { esques()[0].click(); if (!/esque$/.test($('#pt').value) || !/syllabes/.test(etat())) f.push('mot inventé non ajouté : ' + $('#pt').value + ' ; ' + etat()); }
  $('#pmo button[data-m="esque"]').click(); set('#pin', '20');
  if ($('#pmo button[aria-pressed="true"]') || JSON.parse(localStorage.getItem('vl2.s')).pin !== 20) f.push('réglages des mots inventés non gardés');
  // Formants savants : rangés à part ; choisi, -ectomie sert à tous les noms.
  if (document.querySelectorAll('#pmv button[data-m]').length !== 97 || document.querySelectorAll('#pmv .pg').length !== 6 || !$('#pmv button[data-m="ophilie"]') || $('#pmo button[data-m="ectomie"]') || !shown('#pmv')) f.push('formants savants absents ou mal rangés');
  $('#pmv button[data-m="ectomie"]').click(); set('#pin', '100'); ecris('les marins voient une ');
  const ectomies = () => [...document.querySelectorAll('#pss button')].filter(b => /ectomie\*$/.test(b.textContent));
  if ($('#pmv button[data-m="ectomie"]').getAttribute('aria-pressed') !== 'true' || !await until(() => ectomies().length > 4)) f.push('aucun mot en -ectomie proposé : ' + $('#pss').textContent.slice(0, 200));
  $('#pmv button[data-m="ectomie"]').click(); set('#pin', '20');
  if ($('#pmv button[aria-pressed="true"]') || JSON.parse(localStorage.getItem('vl2.s')).pmo.length) f.push('formant savant non retiré');
  // Un parasynthétique composé sur place, puis un mot inventé et un parasynthétique placés depuis leurs onglets.
  $('#ppa').click();
  if (document.querySelectorAll('#pwc button').length !== 2 || !/parasynthétique/.test($('#pwc').textContent)) f.push('parasynthétique non composé : ' + $('#pwc').textContent);
  $('#t-mots').click(); $('#w').value = 'redédouaner'; $('#wgo').click();
  if (!$('#wp')) f.push('bouton Placer dans un poème absent');
  else { $('#wp').click(); $('#wp').click(); }
  $('#t-parasynthetiques').click(); set('#fb', 'med'); tape('#ft', 'sclérose en plaques'); $('#pap').click(); $('#pap').click();
  $('#t-poemes').click();
  if (document.querySelectorAll('#pwc button').length !== 4 || !/redédouaner\s*verbe hors lexique/.test($('#pwc').textContent) || ($('#pwc').textContent.match(/parasynthétique/g) || []).length !== 2 || !/déensclérosenplaquer/.test($('#pwc').textContent)) f.push('mots des onglets Mots et Parasynthétiques non placés : ' + $('#pwc').textContent);
  ecris('le marin ');
  // Après un nom, un verbe est proposé seul ou derrière « qui » : les deux comptent.
  const nus = () => [...document.querySelectorAll('#pss button, #psf button')].map(b => (b.dataset.t || '').replace(/^qui /, ''));
  // Un mot placé occupe une proposition par liste, sous une de ses formes (redédouane, redédouanable).
  // Le préfixe figé d'un parasynthétique ne se retrouve que dans ses formes conjuguées.
  // Les propositions ne se rafraîchissent qu'après un délai : celles du texte précédent (« voient une ») peuvent
  // déjà porter « redédouanation », mais jamais le verbe. Les deux sont donc attendus ensemble, sur la liste du nouveau texte.
  const pmt = JSON.parse(localStorage.getItem('vl2.s')).pw[1].pre.t;
  if (!await until(() => nus().some(t => t.startsWith('redédouan')) && nus().some(t => t.startsWith(pmt)))) {
    if (!nus().some(t => t.startsWith('redédouan'))) f.push('redédouaner absent des propositions : ' + $('#pss').textContent.slice(0, 300));
    if (!nus().some(t => t.startsWith(pmt))) f.push('parasynthétique absent des propositions : ' + pmt + ' ; ' + $('#pss').textContent.slice(0, 300));
  }
  for (let i = 3; i > 0; i--) $(`#pwc button[data-i="${i}"]`).click();
  if (document.querySelectorAll('#pwc button').length !== 1 || /hors lexique|parasynthétique/.test($('#pwc').textContent)) f.push('mots placés non enlevés : ' + $('#pwc').textContent);
  // Haïku : compte oral, mètre masqué, vers trop long signalé en toutes lettres.
  set('#pf', 'haiku'); ecris('la neige tombe sur la ville\n');
  if (!await until(() => /Vers 2 sur 3/.test(etat()))) f.push('état du haïku : ' + etat());
  li = lignes();
  if (shown('#pmb') || !/À revoir/.test(li[0]) || !/6 sur 5 syllabes, 1 de trop/.test(li[0]) || !/Oral/.test($('#pch').textContent)) f.push('haïku : ' + li[0] + ' ; ' + $('#pch').textContent);
  set('#pf', 'mesure');
  if (!shown('#psb') || !shown('#pms') || shown('#pmb')) f.push('réglages de la forme sur mesure absents');
  let garde = ''; try { garde = JSON.parse(localStorage.getItem('vl2.s')).pt; } catch {}
  if (!/neige/.test(garde)) f.push('poème non gardé : ' + garde);
  $('#pe').click();
  if ($('#pt').value !== '' || $('#pe').textContent !== 'Rétablir' || lignes().length) f.push('Effacer sans effet');
  $('#pe').click();
  if (!/neige/.test($('#pt').value) || $('#pe').textContent !== 'Effacer') f.push('Rétablir sans effet');
  if (/undefined|NaN|\bnull\b/.test($('#poemes').textContent)) f.push('valeur vide dans Poèmes');
  if ($('#poemes').scrollWidth > document.documentElement.clientWidth + 1) f.push('onglet Poèmes plus large que la page');
  do { before = text(); await sleep(250); } while (before !== text());
  $('#pt').focus(); $('#pt').dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true })); await sleep(300);
  if (text() !== before) f.push('raccourci G actif dans l’onglet Poèmes');
  $('#pset').click();
  if (!shown('#p-vir') || shown('#p-poemes') || !location.hash.startsWith('#vir?pl=1&')) f.push('retour des Poèmes à l’onglet Virelangues : ' + location.hash);
  const plus = document.querySelector('.num button[data-f="props"][data-d="1"]');
  for (let i = 0; i < 20; i++) plus.click();
  if (+$('#props').value < 23) f.push('plafond sur les propositions : ' + $('#props').value);
  for (let i = 0; i < 20; i++) document.querySelector('.num button[data-f="props"][data-d="-1"]').click();
  // Catalogues : sept livrés ; une racine ajoutée, une ligne fausse signalée, un catalogue désactivé, un autre créé,
  // un jeu trop pauvre refusé, puis le retour aux catalogues livrés.
  $('#t-catalogues').click();
  const cat = () => { try { return JSON.parse(localStorage.getItem('vl2.cat')); } catch { return undefined; } };
  const rap = () => $('#crp').textContent, puce = id => [...document.querySelectorAll('#cl button')].find(b => b.textContent.includes(id + ' ·'));
  const applique = async quoi => { $('#crp').textContent = ''; $('#cok').click(); if (!await until(() => /Appliqué|Non appliqué/.test(rap()))) f.push('vérification sans réponse : ' + quoi); };
  if (!shown('#p-catalogues') || shown('#p-vir') || !location.hash.startsWith('#catalogues?pl=1&')) f.push('onglet Catalogues non affiché : ' + location.hash);
  if (document.querySelectorAll('#cl button').length !== 7 || !/catalogues livrés, sans modification/.test($('#cst').textContent) || cat() !== null) f.push('catalogues de départ : ' + $('#cst').textContent);
  if ($('#cid').value !== 'fr_FR' || !$('#cid').disabled || $('#csec').options.length !== 7 || $('#ce').value.length < 50000 || !$('#cab').disabled || !$('#cex').disabled) f.push('catalogue fr_FR mal affiché');
  puce('techno').click(); set('#csec', 'racines');
  if ($('#cid').value !== 'techno' || !/crypt = /.test($('#ce').value) || !/céphal = la tête/.test($('#csh').textContent) || !$('#csz').disabled) f.push('racines de techno : ' + $('#ce').value.slice(0, 80));
  tape('#ce', $('#ce').value + '\nglouton = le goinfre\nb@d = x');
  if (!/non appliqués/.test($('#cst').textContent) || $('#cab').disabled || cat() !== null) f.push('brouillon non signalé : ' + $('#cst').textContent);
  await applique('racine ajoutée');
  if (!/Appliqué/.test(rap()) || !/racine illisible : b@d = x/.test(rap()) || !/techno · Racines savantes, ligne \d+ · entrée écartée/.test(rap())) f.push('rapport de la vérification : ' + rap().slice(0, 300));
  if (!/glouton = le goinfre/.test(cat()?.mod?.techno?.racines || '') || Object.keys(cat().mod).join() !== 'techno' || Object.keys(cat().mod.techno).join() !== 'racines') f.push('écarts gardés : ' + JSON.stringify(cat()).slice(0, 200));
  if (!/1 modifié\(s\), 0 ajouté\(s\), 0 désactivé\(s\)/.test($('#cst').textContent) || !/modifié/.test(puce('techno').textContent) || ![...$('#sx').options].some(o => o.value === 'glouton')) f.push('racine ajoutée sans effet : ' + $('#cst').textContent);
  if (!await until(() => text().length > 0)) f.push('aucune phrase après la reconstruction');
  // Un catalogue désactivé retire ses tournures et ses formants ; un catalogue ajouté apporte les siens.
  puce('med').click(); $('#con').click();
  $('#cnew').click(); tape('#cid', 'cuisine'); tape('#cnm', 'Cuisine'); set('#csec', 'formants'); tape('#ce', '-ophage = mangeur, m\ngastro- = estomac');
  set('#csec', 'tournures'); tape('#ce', 'f tarte aux pommes\nm pot au feu');
  await applique('catalogue ajouté');
  if (!/Appliqué/.test(rap()) || cat().off.join() !== 'med' || cat().plus.length !== 1 || cat().plus[0].id !== 'cuisine') f.push('catalogue ajouté ou désactivé : ' + rap().slice(0, 200));
  if ([...$('#fb').options].map(o => o.value).join() !== 'mots,meca,techno,ornitho,ortho,cuisine' || $('#pmv button[data-m="ite"]') || !$('#pmv button[data-m="ophage"]') || !/inactif/.test(puce('med').textContent) || !/ajouté/.test(puce('cuisine').textContent)) f.push('listes après les catalogues : ' + [...$('#fb').options].map(o => o.value).join());
  $('#t-parasynthetiques').click(); set('#fb', 'cuisine'); tape('#ft', 'tarte aux pommes');
  if ($('#paw').textContent !== 'déentartauxpommer' || !/^Je suis une tarte aux pommes\.$/.test(dits()[0])) f.push('tournure du catalogue ajouté : ' + $('#paw').textContent + ' ; ' + dits()[0]);
  $('#fz').click(); $('#t-catalogues').click();
  // Sans le socle, le jeu est trop pauvre : rien n'est appliqué ni gardé, et l'annulation rend le brouillon.
  const garde2 = localStorage.getItem('vl2.cat'); puce('fr_FR').click(); $('#con').click();
  await applique('jeu trop pauvre');
  if (!/Non appliqué/.test(rap()) || !/trop pauvres/.test(rap()) || localStorage.getItem('vl2.cat') !== garde2 || window.VL.LEXN.fr < 8000) f.push('jeu trop pauvre accepté : ' + rap().slice(0, 200));
  $('#cab').click();
  if (!/ · actif/.test(puce('fr_FR').textContent) || !$('#cab').disabled || !/1 désactivé/.test($('#cst').textContent)) f.push('annulation du brouillon : ' + $('#cst').textContent);
  // Tout remettre comme livré : un second appui, puis plus aucun écart gardé.
  $('#call').click();
  if (!/Confirmer/.test($('#call').textContent) || localStorage.getItem('vl2.cat') !== garde2) f.push('retour au livré sans confirmation');
  $('#call').click();
  if (cat() !== null || document.querySelectorAll('#cl button').length !== 7 || !/sans modification/.test($('#cst').textContent) || [...$('#fb').options].map(o => o.value).join() !== 'mots,med,meca,techno,ornitho,ortho' || !$('#pmv button[data-m="ite"]') || $('#pmv button[data-m="ophage"]') || [...$('#sx').options].some(o => o.value === 'glouton')) f.push('retour aux catalogues livrés : ' + $('#cst').textContent);
  if (/undefined|NaN|\bnull\b/.test($('#catalogues').textContent)) f.push('valeur vide dans Catalogues');
  if ($('#catalogues').scrollWidth > document.documentElement.clientWidth + 1) f.push('onglet Catalogues plus large que la page');
  if (!await until(() => text().length > 0)) f.push('aucune phrase après le retour aux catalogues livrés');
  return f;
};

// Au rechargement : les écarts gardés sont repris ; un jeu gardé qui ne se construit plus laisse les catalogues livrés.
const scenarioGarde = async () => {
  const f = [], $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (p, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (p()) return true; await sleep(50); } return false; };
  if (!await until(() => $('#tw').textContent.trim().length > 0)) f.push('aucune phrase avec des catalogues gardés');
  const bases = [...$('#fb').options].map(o => o.value).join(), casse = JSON.parse(localStorage.getItem('vl2.cat')).off.includes('fr_FR');
  $('#t-catalogues').click();
  if (casse) {
    if (bases !== 'mots,med,meca,techno,ornitho,ortho' || !/ne se construisent plus/.test($('#cst').textContent) || !/trop pauvres/.test($('#cst').textContent) || !/inactif/.test($('#cl button').textContent)) f.push('jeu gardé cassé : ' + bases + ' ; ' + $('#cst').textContent);
  } else if (bases !== 'mots,meca,techno,ornitho,ortho' || ![...$('#sx').options].some(o => o.value === 'glouton') || !/1 modifié\(s\), 0 ajouté\(s\), 1 désactivé\(s\)/.test($('#cst').textContent) || $('#nlex').textContent === String(window.VL.LEXN.fr)) f.push('écarts gardés non repris : ' + bases + ' ; ' + $('#cst').textContent);
  return f;
};

// Permaliens. La page vient d'être ouverte, stockage vide, sur un lien d'une « autre version » : un réglage inconnu,
// une valeur absente ici, un réglage que le lien ne dit pas. Puis favoris, liens ouverts dans la page, tirage lourd.
const scenarioLien = async d => {
  const f = [], $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (p, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (p()) return true; await sleep(50); } return false; };
  const shown = id => !$(id).hidden && $(id).getClientRects().length > 0;
  const P = window.VL.permalien, text = () => $('#tw').textContent.trim(), avis = () => $('#avl').textContent;
  const garde = () => { try { return JSON.parse(localStorage.getItem('vl2.s')); } catch { return {}; } };
  const ouvre = h => { location.hash = h; };
  // À l'ouverture : le compatible est appliqué, la phrase du lien recomposée, trois réserves affichées.
  if (!await until(() => text() === d.phrase)) f.push('phrase du lien non recomposée : ' + text());
  if ($('#seed').value !== '4242' || $('#props').value !== '2' || $('#orn').value !== '2' || $('#den').value !== '5' || garde().props !== 2) f.push('réglages du lien non appliqués : ' + $('#props').value + ' ' + $('#orn').value + ' ' + $('#den').value);
  if (!shown('#avis') || document.querySelectorAll('#avl li').length !== 3 || !/3 réserves/.test($('#avt').textContent)) f.push('réserves du lien : ' + $('#avt').textContent + ' ; ' + avis());
  if (!/Réglage inconnu de cette version \([\d.]+\) : artic/.test(avis()) || !/version plus récente \(9\.0\.0\)/.test(avis())) f.push('réglage inconnu non signalé : ' + avis());
  if (!/« Thème » : « § » ne s'applique pas/.test(avis()) || $('#theme').value !== '') f.push('valeur absente ici non signalée : ' + avis());
  if (!/ne dit rien d(e |')un réglage de cette page \(Enfilades\)/.test(avis()) || $('#enf').value !== '25') f.push('réglage absent du lien non signalé : ' + avis());
  if (/pas celle du lien/.test(avis())) f.push('empreinte jugée différente à tort');
  if (shown('#avr')) f.push('retour offert alors qu’aucun réglage n’était gardé');
  // L'adresse est récrite dans la forme de cette version, et le champ du lien la suit.
  if (!await until(() => location.hash.includes('&germe=4242&') && location.hash.endsWith('&sig=' + d.sig))) f.push('adresse non récrite : ' + location.hash);
  if (!location.hash.startsWith('#vir?pl=1&app=' + window.VL.VERSION + '&cat=0&') || /artic/.test(location.hash) || !/&enf=25&/.test(location.hash) || !$('#lu').value.endsWith(location.hash) || !/^\d+ caractères/.test($('#lln').textContent)) f.push('lien affiché : ' + $('#lu').value + ' ; ' + $('#lln').textContent);
  const L0 = P.lire(location.hash);
  if (L0.avis.length || P.MANIFESTE.some(m => !m.c && !(m.k in L0.etat))) f.push('le lien de la page ne se relit pas sans réserve : ' + L0.avis.map(a => a.msg).join(' | '));
  // Rouvrir le même lien dans la page ne change aucun réglage : mêmes réserves, même adresse, pas de retour offert.
  const h0 = location.hash; ouvre(d.lien);
  if (!await until(() => location.hash === h0 && text() === d.phrase && shown('#avis'))) f.push('lien rouvert, adresse différente : ' + h0 + ' puis ' + location.hash);
  if (shown('#avr') || document.querySelectorAll('#avl li').length !== 3) f.push('lien rouvert sans changement, mais retour offert ou réserves différentes : ' + avis());
  $('#avx').click();
  if (shown('#avis')) f.push('avis non fermé');
  // Favoris : gardé une fois, pas deux, et listé.
  $('#lfa').click(); $('#lfa').click();
  let fav = []; try { fav = JSON.parse(localStorage.getItem('vl2.fav')); } catch {}
  if (fav.length !== 1 || fav[0].l !== location.hash || fav[0].t !== d.phrase || document.querySelectorAll('#fav button.f').length !== 1 || !$('#fav button.f').textContent.startsWith(d.phrase.slice(0, 40))) f.push('favori non gardé : ' + localStorage.getItem('vl2.fav'));
  // L'adresse suit un nouveau tirage, puis l'onglet et sa composition.
  $('#go').click();
  if (!await until(() => $('#seed').value !== '4242' && location.hash.includes('&germe=' + $('#seed').value + '&'))) f.push('adresse en retard sur le tirage : ' + location.hash);
  $('#t-mots').click();
  if (!location.hash.startsWith('#mots?pl=1&') || !location.hash.includes('&mot=libelluler&') || /germe=/.test(location.hash) || !location.hash.endsWith('&sig=0')) f.push('lien de l’onglet Mots : ' + location.hash);
  // Lien de poème ouvert par-dessus un brouillon : le texte du lien, le brouillon derrière « Rétablir », le retour aux réglages.
  $('#t-poemes').click();
  const pt = $('#pt'); pt.value = 'Mon brouillon'; pt.dispatchEvent(new Event('input', { bubbles: true }));
  ouvre(d.poeme);
  if (!await until(() => pt.value === 'Un vers du lien,\nun autre.' && $('#pf').value === 'haiku')) f.push('poème du lien non ouvert : ' + pt.value + ' ; ' + $('#pf').value);
  if ($('#pe').textContent !== 'Rétablir' || !/remplace ton brouillon/.test(avis()) || !shown('#avr') || !shown('#p-poemes') || garde().pf !== 'haiku') f.push('brouillon non protégé : ' + $('#pe').textContent + ' ; ' + avis());
  $('#avr').click();
  if (!await until(() => pt.value === 'Mon brouillon' && $('#pf').value === 'libre') || shown('#avis') || garde().pt !== 'Mon brouillon') f.push('retour à mes réglages : ' + pt.value + ' ; ' + $('#pf').value);
  // Parasynthétique : le germe et les termes du lien redonnent le même mot.
  ouvre(d.para);
  if (!await until(() => shown('#p-parasynthetiques') && $('#paw') && $('#paw').textContent === d.paraMot) || $('#pas').value !== '77' || $('#fs').value !== 'nous' || garde().pa.pronom !== 'nous') f.push('parasynthétique du lien : ' + ($('#paw') || {}).textContent + ' ; germe ' + $('#pas').value);
  if (/parasynthétique composé ici n'est pas/.test(avis()) && shown('#avis')) f.push('empreinte du parasynthétique jugée différente à tort');
  if (!await until(() => location.hash.startsWith('#parasynthetiques?pl=1&') && location.hash.includes('&pgerme=77&') && location.hash.includes('&ppron=nous&'))) f.push('lien du parasynthétique : ' + location.hash);
  // Tirage lourd : réglages appliqués, rien de composé, un avis ; un geste le lance.
  ouvre(d.lourd);
  if (!await until(() => /Tirage lourd/.test($('#meta').textContent)) || text() !== '…' || $('#props').value !== '400' || !/Tirage lourd \(400 propositions/.test(avis()) || $('#seed').value !== '9') f.push('tirage lourd lancé ou non signalé : ' + $('#meta').textContent);
  // Le favori rouvre sa composition ; la phrase est bien celle qui a été gardée.
  $('#fav button.f').click();
  if (!await until(() => text() === d.phrase) || $('#props').value !== '2' || !shown('#p-vir')) f.push('favori non rouvert : ' + text());
  if (/pas celle du lien/.test(avis()) && shown('#avis')) f.push('favori : empreinte jugée différente à tort');
  // Empreinte qui ne correspond pas : la page dit que la phrase n'est pas celle du lien.
  ouvre(d.faux);
  if (!await until(() => shown('#avis') && /La phrase composée ici n'est pas celle du lien, écrit par la version 0\.9\.0/.test(avis()))) f.push('écart d’empreinte non signalé : ' + avis());
  $('#fav button[data-x]').click();
  if (document.querySelectorAll('#fav button.f').length || localStorage.getItem('vl2.fav') !== '[]') f.push('favori non retiré');
  // Tout réglage gardé par la page est au manifeste, et le lien les porte tous.
  const racines = new Set(P.MANIFESTE.filter(m => m.e).map(m => m.e.split('.')[0]));
  const hors = Object.keys(garde()).filter(k => !racines.has(k));
  if (hors.length) f.push('réglages gardés hors du manifeste des permaliens : ' + hors.join(', '));
  if (/graine|canada|fr-CA/i.test(document.body.innerText)) f.push('graine, Canada ou fr-CA affiché');
  return f;
};

test('interface dans Chrome', { timeout: 170000 }, async t => {
  const bin = findChrome();
  if (!bin) {
    if (process.env.CI) assert.fail('Chrome introuvable en CI');
    return t.skip('Chrome introuvable (CHROME_PATH pour le préciser)');
  }
  const log = m => t.diagnostic(m);
  const server = await serve();
  let chrome = null;
  try {
    chrome = await launch(bin, log);
    const errors = [];
    chrome.on(m => {
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
      // Chrome demande /favicon.ico de lui-même ; la page n'en a pas, ce 404 n'est pas une erreur de la page.
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/\/favicon\.ico$/.test(m.params.entry.url || ''))
        errors.push(`${m.params.entry.text}${m.params.entry.url ? ' : ' + m.params.entry.url : ''}`);
    });
    await chrome.send('Runtime.enable'); await chrome.send('Log.enable'); await chrome.send('Page.enable');
    const loaded = new Promise(r => chrome.on(m => m.method === 'Page.loadEventFired' && r()));
    await chrome.send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
    await within(loaded, 20000, 'chargement de la page');
    log('page chargée');
    const res = await chrome.send('Runtime.evaluate', { expression: `(${scenario})()`, awaitPromise: true, returnByValue: true }, 120000);
    log('scénario terminé');
    if (res.exceptionDetails) assert.fail(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    assert.deepEqual(res.result.value, []);
    assert.deepEqual(errors, []);
    // Permaliens : stockage vidé, page rouverte sur un lien fabriqué par le moteur puis retouché à la main.
    {
      const V = require('../site/engine.js'), P = V.permalien, e = { ...P.defauts(), props: 2, orn: 2, den: 5 };
      const g = { groups: [['s', 'ʃ']], props: 2, orn: 2, den: 5, art: e.art, ecarts: e.ecarts, rigueur: e.rig, paronymes: e.paro, amas: e.amas, voyelles: e.voy, inv: 20, sens: 60, theme: '', enf: 25, v: 'fr' };
      const phrase = V.gen({ ...g, seed: 4242 }).text, sig = P.empreinte(phrase);
      const lien = P.ecrire({ ...e, germe: 4242 }, { onglet: 'vir', sig }).replace(/app=[^&]+/, 'app=9.0.0').replace('&enf=25', '').replace('&theme=', '&theme=%C2%A7&artic=30');
      const para = V.parasynthetique({ groups: [['s', 'ʃ']], seed: 77, v: 'fr', termes: { base: 'mots', pronom: 'nous' } }), t = para.termes;
      const d = { phrase, sig, lien, paraMot: para.mot.t,
        poeme: P.ecrire({ ...P.defauts(), forme: 'haiku', texte: 'Un vers du lien,\nun autre.' }, { onglet: 'poemes' }),
        para: P.ecrire({ ...P.defauts(), ppron: 'nous', pgerme: 77, tadjs: t.adjs, tnom: t.nom, tcomp: t.comp, tgenre: t.genre }, { onglet: 'parasynthetiques', sig: P.empreinte(para.mot.t + '\n' + para.phrases.map(x => x.t).join('\n')) }),
        lourd: P.ecrire({ ...P.defauts(), props: 400, orn: 5, germe: 9 }, { onglet: 'vir' }),
        faux: P.ecrire({ ...e, germe: 4243 }, { onglet: 'vir', sig: 'zzzzzzz' }).replace(/app=[^&]+/, 'app=0.9.0') };
      // La page quitte d'abord l'écran : sinon, entre le vidage et le rechargement, elle peut encore ouvrir le lien
      // elle-même et regarder ses réglages, et l'ouverture ne se ferait plus « sans rien de gardé ».
      const va = async (chemin, quoi) => {
        const charge = new Promise(r => chrome.on(m => m.method === 'Page.loadEventFired' && r()));
        await chrome.send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${chemin}` });
        await within(charge, 20000, quoi);
      };
      await va('engine.js', 'sortie de la page');
      await chrome.send('Runtime.evaluate', { expression: 'localStorage.clear()' });
      await va(lien, 'ouverture de la page sur un lien');
      const r3 = await chrome.send('Runtime.evaluate', { expression: `(${scenarioLien})(${JSON.stringify(d)})`, awaitPromise: true, returnByValue: true }, 60000);
      if (r3.exceptionDetails) assert.fail(r3.exceptionDetails.exception?.description || r3.exceptionDetails.text);
      assert.deepEqual(r3.result.value, []);
      assert.deepEqual(errors, []);
      log('permaliens vérifiés');
    }
    for (const garde of [{ v: 1, off: ['med'], mod: { techno: { racines: 'glouton = le goinfre' } }, plus: [] }, { v: 1, off: ['fr_FR'], mod: {}, plus: [] }]) {
      await chrome.send('Runtime.evaluate', { expression: `localStorage.setItem('vl2.cat', ${JSON.stringify(JSON.stringify(garde))})` });
      const recharge = new Promise(r => chrome.on(m => m.method === 'Page.loadEventFired' && r()));
      await chrome.send('Page.reload');
      await within(recharge, 20000, 'rechargement de la page');
      const r2 = await chrome.send('Runtime.evaluate', { expression: `(${scenarioGarde})()`, awaitPromise: true, returnByValue: true }, 30000);
      if (r2.exceptionDetails) assert.fail(r2.exceptionDetails.exception?.description || r2.exceptionDetails.text);
      assert.deepEqual(r2.result.value, []);
      assert.deepEqual(errors, []);
    }
    log('catalogues gardés repris');
  } finally {
    server.closeAllConnections();
    server.close();
    if (chrome) await chrome.close();
  }
});
