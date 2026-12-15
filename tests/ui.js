// Test de l'interface dans jsdom : node tests/ui.js site/index.html
'use strict';
const fs = require('fs');
const { JSDOM } = require('jsdom');
const file = process.argv[2] || 'site/index.html';
const errors = [];
const dom = new JSDOM(fs.readFileSync(file, 'utf8'), {
  runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://exemple.test/',
  virtualConsole: new (require('jsdom').VirtualConsole)().on('jsdomError', e => errors.push(e.message)),
});
const w = dom.window, d = w.document, $ = s => d.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(50); } return false; };
const text = () => $('#tw').textContent.trim();
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('ÉCHEC', msg); } };
w.addEventListener('error', e => errors.push(e.message));
(async () => {
  check(await until(() => text().length > 0), 'aucune phrase au chargement');
  check($('#ipa').textContent.includes('/'), 'ligne API absente');
  let before = text();
  $('#go').click();
  check(await until(() => text() !== before), 'le bouton ne génère pas de nouvelle phrase');
  $('#var-qc').click(); $('#all').click();
  for (const [id, v] of [['props', 3], ['orn', 4], ['den', 8]]) {
    const e = $('#' + id); e.value = v;
    e.dispatchEvent(new w.Event('input', { bubbles: true }));
    e.dispatchEvent(new w.Event('change', { bubbles: true }));
  }
  before = text(); $('#go').click();
  check(await until(() => text() !== before && text().length > 100), 'génération longue en mode Québec');
  check(/\d+ mots/.test($('#meta').textContent), 'compte de mots absent: ' + $('#meta').textContent);
  const plus = d.querySelector('.num button[data-f="props"][data-d="1"]');
  for (let i = 0; i < 20; i++) plus.click();
  check(+$('#props').value >= 23, 'plafond sur les propositions: ' + $('#props').value);
  check(errors.length === 0, 'erreurs JS: ' + errors.join(' | '));
  if (fails) { console.error(fails, 'échec(s)'); process.exit(1); }
  console.log('interface : OK');
  process.exit(0);
})();
