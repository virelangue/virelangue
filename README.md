# Virelangues phonétiques

Générateur de virelangues français aléatoires, construits à partir de la transcription phonétique (API) de chaque mot.

**Application :** https://virelangue.github.io/virelangue/

## Ce que fait la page

- Choix d'une ou plusieurs paires de sons proches (s/ʃ, z/ʒ, t/t͡s…), ou d'une cible composée dans un tableau de phonèmes.
- Variante de France ou du Québec : mots d'ici, affrication de t/d devant i, y, u (t͡s, d͡z), voyelles i, y, u relâchées en syllabe fermée, nasales et â québécois.
- Difficulté sans plafond : nombre de propositions, ornements et densité ouverts.
- Ligne API surlignée, score, graine reproductible, lecture à voix haute (synthèse du navigateur), chrono d'une minute, historique local.
- Raccourcis : Entrée ou G génère, C copie, L lit, Espace lance le chrono.

## Technique

Un seul fichier, `site/index.html`, sans dépendance ni appel réseau : lexique, moteur et interface sont embarqués. Il s'ouvre aussi tel quel depuis le disque.

Seul le dossier `site/` est publié. Chaque push sur `main` lance les tests, puis déploie sur GitHub Pages s'ils passent.

## Tests

```sh
npm ci
npm test
```

- `tests/engine.js` (sans dépendance) : inventaire phonétique de chaque variante, génération sur tous les préréglages et niveaux, toutes les paires ensemble, graine reproductible, transcriptions québécoises de référence, aucune référence réseau.
- `tests/ui.js` (jsdom) : phrase au chargement, bouton Générer, mode Québec avec toutes les paires, absence de plafond, aucune erreur JavaScript.

## Limites

- Pas d'allongement ni de diphtongaison québécoise (père → [paɛ̯ʁ]), pas de moé/toé.
- Lexique d'environ 900 entrées : à très haute densité, des mots reviennent.
- Les réglages extrêmes (20/25/40 et plus) prennent quelques secondes par phrase.

## Licence

Apache 2.0, voir [LICENSE](LICENSE).
