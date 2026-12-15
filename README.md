# Virelangues phonétiques

Générateur de virelangues français aléatoires, construits à partir de la transcription phonétique (API) de chaque mot.

**Application :** https://virelangue.github.io/virelangue/

## Ce que fait la page

- Choix d'une ou plusieurs paires de sons proches (s/ʃ, z/ʒ, t/t͡s…), ou d'une cible composée dans un tableau de phonèmes.
- Variante de France ou du Québec : mots d'ici, affrication de t/d devant i, y, u (t͡s, d͡z), voyelles i, y, u relâchées en syllabe fermée, nasales et â québécois, allongement et diphtongaison en syllabe finale fermée (père [paɛ̯ʁ], fête [faɛ̯t], rose [ʁoʊ̯z]).
- Langue de la voix de lecture affichée et cherchée en fr-QC pour le Québec.
- Difficulté sans plafond : nombre de propositions, ornements et densité ouverts.
- Ligne API surlignée, score, germe reproductible, lecture à voix haute (synthèse du navigateur), chrono d'une minute, historique local.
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

- Allongement et diphtongaison : un seul registre (familier courant, ɛː → [aɛ̯]), appliqué à chaque mot comme en fin de groupe ; la longueur de /ɛ/ hors /ʁ v z ʒ/ est devinée par l'orthographe (ê, ai, ei), avec des exceptions (prête, extrême). Les variantes [aɪ̯], [ɛɪ̯] ou soutenues ne sont pas proposées. Détail des règles en tête de `qcw` dans `site/engine.js`.
- Pas de moé/toé.
- Lexique d'environ 900 entrées : à très haute densité, des mots reviennent.
- Les réglages extrêmes (20/25/40 et plus) prennent quelques secondes par phrase.

## Licence

Apache 2.0, voir [LICENSE](LICENSE).
