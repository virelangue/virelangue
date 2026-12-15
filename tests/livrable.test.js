'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { livrable } = require('../tools/livrable.js');
const { apercus } = require('../tools/apercus.js');
const { VERSION } = require('../site/engine.js');

const site = path.join(__dirname, '..', 'site');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'livrable-'));

test('livrable : la page de la PR, marquée de son numéro, de son commit et de son build', () => {
  const out = path.join(tmp(), 'l');
  const i = livrable(site, out, { pr: 12, sha: 'abcdef0123456789abcdef0123456789abcdef01', run: 345, url: 'https://github.com/o/r/pull/12' });
  assert.deepStrictEqual(i, { pr: 12, commit: 'abcdef0123456789abcdef0123456789abcdef01', build: 345, version: VERSION, url: 'https://github.com/o/r/pull/12' });
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(html, /<title>\[QA PR 12\] /);
  assert.match(html, /PR n° 12<\/a> · commit abcdef0 · build 345 · version /);
  assert.strictEqual(html.match(/id="qa"/g).length, 1);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(out, 'qa.json'), 'utf8')), i);
  for (const f of fs.readdirSync(site)) if (f !== 'index.html')
    assert.ok(fs.readFileSync(path.join(out, f)).equals(fs.readFileSync(path.join(site, f))), `${f} doit être identique à site/`);
  assert.strictEqual(fs.readFileSync(path.join(site, 'index.html'), 'utf8').includes('id="qa"'), false, 'site/ intact');
});

test('livrable : refuse un numéro, un commit ou une adresse douteux', () => {
  const out = path.join(tmp(), 'l');
  assert.throws(() => livrable(site, out, { pr: '1;x', sha: 'abcdef0', run: 1 }));
  assert.throws(() => livrable(site, out, { pr: 1, sha: 'zzz', run: 1 }));
  assert.throws(() => livrable(site, out, { pr: 1, sha: 'abcdef0', run: 1, url: 'javascript:alert(1)' }));
});

test('aperçus : page livrée à la racine, chaque PR sous pr/<numéro>/, liste des aperçus', () => {
  const d = tmp(), liv = path.join(d, 'livrables'), out = path.join(d, 'pages');
  livrable(site, path.join(liv, '7'), { pr: 7, sha: '1111111', run: 1 });
  livrable(site, path.join(liv, '9'), { pr: 9, sha: '2222222', run: 2 });
  fs.mkdirSync(path.join(liv, '8'));                       // artefact incomplet
  fs.mkdirSync(path.join(liv, 'x'));                       // nom qui n'est pas un numéro
  livrable(site, path.join(liv, '6'), { pr: 6, sha: '3333333', run: 3 });
  fs.symlinkSync('/etc/hostname', path.join(liv, '6', 'lien'));   // lien qui sort du livrable
  const l = apercus(site, liv, out);
  assert.deepStrictEqual(l.map(q => q.pr), [9, 7]);
  assert.ok(fs.readFileSync(path.join(out, 'index.html')).equals(fs.readFileSync(path.join(site, 'index.html'))));
  assert.match(fs.readFileSync(path.join(out, 'pr', '7', 'index.html'), 'utf8'), /PR n° 7 · commit 1111111 · build 1/);
  for (const n of ['6', '8', 'x']) assert.ok(!fs.existsSync(path.join(out, 'pr', n)), `pr/${n} ignoré`);
  const index = fs.readFileSync(path.join(out, 'pr', 'index.html'), 'utf8');
  assert.match(index, /href="9\/"[\s\S]*href="7\/"/);
  assert.doesNotMatch(index, /https?:/, 'aucune requête réseau');
});

test('aperçus : sans PR ouverte, la liste le dit', () => {
  const d = tmp(), out = path.join(d, 'pages');
  assert.deepStrictEqual(apercus(site, path.join(d, 'rien'), out), []);
  assert.match(fs.readFileSync(path.join(out, 'pr', 'index.html'), 'utf8'), /Aucun aperçu en cours/);
});
