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

- `site/index.html` : la page et son interface.
- `site/engine.js` : le moteur (lexique API, règles de variante, génération), seule copie, chargée par la page et par les tests.
- Aucune dépendance et aucun appel réseau : la page s'ouvre aussi depuis le disque.

## Tests

```sh
node --test 'tests/*.test.js'
```

Node 22 ou plus, rien à installer. `tests/ui.test.js` pilote le Chrome de la machine (CHROME_PATH pour le préciser) ; sans Chrome, il est sauté en local.

## Versions

Semver, dans `VERSION` de `site/engine.js`. Toute modification de `site/` monte la version. Une fusion sur `main` avec une nouvelle version déploie la page, puis crée le tag `vX.Y.Z` et la release. Règles complètes dans [AGENTS.md](AGENTS.md).

## Limites

- Pas d'allongement ni de diphtongaison québécoise (père → [paɛ̯ʁ]), pas de moé/toé.
- Lexique d'environ 900 entrées : à très haute densité, des mots reviennent.
- Les réglages extrêmes (20/25/40 et plus) prennent quelques secondes par phrase.

## Licence

Apache 2.0, voir [LICENSE](LICENSE).
