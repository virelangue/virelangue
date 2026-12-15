// La page reste autonome et ne contient pas de seconde copie du moteur.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const site = path.join(__dirname, '..', 'site');
const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');

test('la page charge engine.js une seule fois et n’embarque pas de copie du moteur', () => {
  assert.equal((html.match(/<script\s+src="engine\.js"><\/script>/g) || []).length, 1);
  assert.ok(!/window\.VL\s*=|function grp\(|const PRESETS\b/.test(html), 'copie du moteur dans index.html');
});

test('fond sans animation ni transition', () => {
  assert.ok(!/@keyframes|\banimation\s*:|\btransition\s*:/i.test(html), 'animation ou transition dans index.html');
});

test('Québec partout : aucune mention du pays fédéral, germe et non graine', () => {
  const root = path.join(__dirname, '..');
  const files = [...fs.readdirSync(site).map(f => path.join(site, f)), path.join(root, 'README.md'), path.join(root, 'AGENTS.md')];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    assert.ok(!/canad/i.test(src), `${f} : mention du Canada`);
    assert.ok(!/\bgraines?\b/i.test(src), `${f} : « graine » au lieu de « germe »`);
  }
  // Seule exception : la fonction tag de la page lit l'étiquette de langue donnée par le système et la présente en fr-QC.
  const tags = fs.readdirSync(site).flatMap(f => fs.readFileSync(path.join(site, f), 'utf8').match(/\bCA\b/g) || []);
  assert.equal(tags.length, 1, 'étiquette système lue ailleurs que dans tag');
  assert.match(html, /const tag=l=>String\(l\)\.replace\(\/\^fr\[-_\]CA\\b\/i,'fr-QC'\)/);
});

test('aucune ressource ni requête réseau', () => {
  const patterns = [
    /<script[^>]+src=["'](?!engine\.js["'])/i, /<link\b[^>]*href=/i, /<(?:img|iframe|audio|video|source)\b[^>]*src=["'](?:https?:)?\/\//i,
    /@import/i, /url\(\s*["']?(?:https?:)?\/\//i, /\bfetch\s*\(/, /XMLHttpRequest/, /\bWebSocket\b/, /sendBeacon/, /\bimport\s*\(/,
  ];
  for (const f of fs.readdirSync(site)) {
    const src = fs.readFileSync(path.join(site, f), 'utf8');
    for (const p of patterns) assert.ok(!p.test(src), `${f} : ${p}`);
  }
});
