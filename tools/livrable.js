#!/usr/bin/env node
// Livrable de QA d'une PR : copie de site/ marquée du numéro de PR, du commit et du numéro de build.
// node tools/livrable.js <site> <sortie> <pr> <commit> <build> [adresse de la PR]
// La page reste celle qui sera livrée, à un bandeau et au titre près ; qa.json décrit le livrable.
'use strict';
const fs = require('node:fs'), path = require('node:path');

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function livrable(src, out, { pr, sha, run, url }) {
  if (!/^\d+$/.test(String(pr))) throw new Error(`numéro de PR invalide : ${pr}`);
  if (!/^[0-9a-f]{7,40}$/.test(String(sha))) throw new Error(`commit invalide : ${sha}`);
  if (!/^\d+$/.test(String(run))) throw new Error(`numéro de build invalide : ${run}`);
  if (url && !/^https:\/\/[^\s"<>]+$/.test(url)) throw new Error(`adresse de PR invalide : ${url}`);
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(src, out, { recursive: true });
  const version = String(require(path.resolve(out, 'engine.js')).VERSION), court = String(sha).slice(0, 7);
  const f = path.join(out, 'index.html');
  let html = fs.readFileSync(f, 'utf8');
  if (!html.includes('<body>') || !html.includes('<title>')) throw new Error('index.html sans <body> ou <title>');
  const nom = url ? `<a href="${esc(url)}" style="color:inherit">PR n° ${pr}</a>` : `PR n° ${pr}`;
  const bandeau = `<p id="qa" style="margin:0;padding:6px 12px;background:#fff3c4;color:#3d2e00;font:14px/1.4 system-ui,sans-serif;text-align:center">`
    + `Aperçu de QA, pas encore livré : ${nom} · commit ${court} · build ${run} · version ${esc(version)}</p>`;
  html = html.replace('<title>', `<title>[QA PR ${pr}] `).replace('<body>', '<body>\n' + bandeau);
  fs.writeFileSync(f, html);
  const info = { pr: +pr, commit: String(sha), build: +run, version, ...(url ? { url } : {}) };
  fs.writeFileSync(path.join(out, 'qa.json'), JSON.stringify(info, null, 2) + '\n');
  return info;
}

if (require.main === module) {
  const [src, out, pr, sha, run, url] = process.argv.slice(2);
  if (!run) { console.error('usage : node tools/livrable.js <site> <sortie> <pr> <commit> <build> [adresse de la PR]'); process.exit(2); }
  const i = livrable(src, out, { pr, sha, run, url });
  console.log(`livrable de la PR ${i.pr} (commit ${i.commit.slice(0, 7)}, build ${i.build}, version ${i.version}) dans ${out}`);
}
module.exports = { livrable };
