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
