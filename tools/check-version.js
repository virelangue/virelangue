// Contrôle semver d'une PR : node tools/check-version.js <ref de base>, par exemple origin/main.
// Si site/ change, la version de site/engine.js doit monter et son tag ne doit pas exister.
// Si site/ ne change pas, la version ne doit pas bouger.
'use strict';
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

const base = process.argv[2];
if (!base) { console.error('usage : node tools/check-version.js <ref de base>'); process.exit(2); }
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const parse = src => {
  const m = src.match(/const VERSION='(\d+)\.(\d+)\.(\d+)'/);
  if (!m) throw new Error("VERSION='x.y.z' introuvable dans site/engine.js");
  return m.slice(1).map(Number);
};
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const show = v => v.join('.');

const head = parse(fs.readFileSync('site/engine.js', 'utf8'));
let prev = null;
try { prev = parse(git('show', `${base}:site/engine.js`)); } catch { /* première version */ }
const changed = git('diff', '--name-only', `${base}...HEAD`, '--', 'site').trim();
const tagged = git('tag', '-l', `v${show(head)}`).trim() !== '';

if (!prev) {
  if (tagged) { console.error(`v${show(head)} existe déjà`); process.exit(1); }
  console.log(`première version : ${show(head)}`); process.exit(0);
}
if (changed) {
  if (cmp(head, prev) <= 0) { console.error(`site/ modifié : monte la version (base ${show(prev)}, ici ${show(head)}).\n${changed}`); process.exit(1); }
  if (tagged) { console.error(`v${show(head)} existe déjà : choisis une version plus haute.`); process.exit(1); }
  console.log(`livraison ${show(prev)} → ${show(head)}`);
} else {
  if (cmp(head, prev) !== 0) { console.error(`version changée (${show(prev)} → ${show(head)}) sans modification de site/.`); process.exit(1); }
  console.log(`site/ inchangé, version ${show(head)} conservée`);
}
