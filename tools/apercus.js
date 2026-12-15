#!/usr/bin/env node
// Site publié sur GitHub Pages : la page livrée à la racine, l'aperçu de chaque PR ouverte sous pr/<numéro>/.
// node tools/apercus.js <racine> <livrables> <sortie>
// <livrables> contient un dossier par PR, nommé par son numéro, tiré de l'artefact livrable-pr-<numéro>.
'use strict';
const fs = require('node:fs'), path = require('node:path');

// Seuls des fichiers et des dossiers sont publiés : un lien symbolique pourrait sortir du livrable.
const sain = d => fs.readdirSync(d, { withFileTypes: true }).every(e =>
  e.isDirectory() ? sain(path.join(d, e.name)) : e.isFile());

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function apercus(racine, livrables, out) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(racine, out, { recursive: true });
  const liste = [];
  const dirs = fs.existsSync(livrables) ? fs.readdirSync(livrables) : [];
  for (const n of dirs.filter(d => /^\d+$/.test(d)).sort((a, b) => b - a)) {
    const src = path.join(livrables, n);
    let qa;
    try { qa = JSON.parse(fs.readFileSync(path.join(src, 'qa.json'), 'utf8')); } catch { qa = null; }
    if (!qa || qa.pr !== +n || !fs.existsSync(path.join(src, 'index.html')) || !sain(src)) { console.warn(`PR ${n} : livrable incomplet, ignoré`); continue; }
    fs.cpSync(src, path.join(out, 'pr', n), { recursive: true });
    liste.push(qa);
  }
  const lignes = liste.map(q => `<li><a href="${+q.pr}/">PR n° ${+q.pr}</a> · commit ${esc(String(q.commit).slice(0, 7))} · build ${+q.build} · version ${esc(q.version)}</li>`);
  fs.mkdirSync(path.join(out, 'pr'), { recursive: true });
  fs.writeFileSync(path.join(out, 'pr', 'index.html'), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Aperçus de QA</title></head>
<body style="font:16px/1.5 system-ui,sans-serif;max-width:40em;margin:2em auto;padding:0 1em">
<h1>Aperçus de QA</h1>
<p>Une page par PR ouverte, construite par sa CI. <a href="../">Page livrée</a>.</p>
${lignes.length ? `<ul>\n${lignes.join('\n')}\n</ul>` : '<p>Aucun aperçu en cours.</p>'}
</body></html>
`);
  return liste;
}

if (require.main === module) {
  const [racine, livrables, out] = process.argv.slice(2);
  if (!out) { console.error('usage : node tools/apercus.js <racine> <livrables> <sortie>'); process.exit(2); }
  const l = apercus(racine, livrables, out);
  console.log(`${out} : page livrée + ${l.length} aperçu(s)${l.length ? ' : PR ' + l.map(q => q.pr).join(', ') : ''}`);
}
module.exports = { apercus };
