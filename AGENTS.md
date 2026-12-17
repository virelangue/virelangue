# Instructions du dépôt

Ces règles valent pour toute personne et tout agent qui modifie ce dépôt.

## Aucune dépendance, jamais

- N'ajoute jamais de dépendance : pas de package.json, pas de npm, pnpm, yarn, pip, CDN, police ou script distant, sous-module, ni outil de build.
- La page tourne avec le navigateur seul ; les tests et outils avec Node (22+) et sa bibliothèque standard seulement (`node:test`, `node:assert`, `node:http`, `fetch`, `WebSocket`).
- Le test d'interface pilote le Chrome déjà installé sur la machine par le protocole DevTools ; n'y ajoute aucune bibliothèque.
- Les seules actions GitHub permises sont celles du workflow, épinglées par hash de commit complet avec le tag en commentaire. Pour en mettre une à jour, change le hash et le commentaire ensemble.

## Un seul moteur

- `site/engine.js` est la seule copie du moteur (lexique, règles, génération). La page le charge par `<script src="engine.js">`, les tests par `require`.
- Ne recopie jamais de code du moteur dans `index.html`, dans les tests ou ailleurs. `tests/site.test.js` échoue si une copie apparaît.
- La page doit rester utilisable hors ligne : aucune requête réseau.
- Les données de vocabulaire (mots et champs de sens, locutions, prononciations hors règle, jeux de sons, formants, racines savantes, tournures) vivent dans les catalogues livrés (`LIVRES` dans `site/engine.js`), jamais dans le code du moteur ni dans la page. Un nouveau domaine est un nouveau catalogue ; le format est décrit dans le README et vérifié par `tests/catalogues.test.js`.
- Les modifications d'un utilisateur restent dans son navigateur (clé `vl2.cat`), sous forme d'écarts avec le jeu livré. Changer le format d'un catalogue ou de ces écarts au point de ne plus les relire est un changement MAJEUR.

## Permaliens

- L'adresse de la page porte tous les réglages, sauf les catalogues. Tout nouveau réglage gardé par la page reçoit sa ligne dans `MANIFESTE` (`site/engine.js`), avec `depuis` (la version qui l'apporte) et, s'il change le tirage, `abs` : la valeur qui redonne le tirage d'avant, prise quand un lien plus ancien n'a pas la clé. `tests/permalien.test.js` échoue tant que la ligne manque.
- Une clé du lien ne change jamais de sens et ne resert jamais. Renommer un réglage : la ligne garde l'ancienne clé dans `ex`. Renommer une valeur : `vx`. Retirer un réglage : sa clé passe dans `RETIRES`, et c'est un changement MAJEUR.
- Le format (`pl`) ne monte que si la façon d'écrire le lien change au point qu'un lecteur d'avant le relirait de travers. Ajouter, renommer ou retirer une clé ne le monte pas.
- Le lien ne transporte ni catalogue ni modification de catalogue, seulement leur empreinte.
- Rien de ce qui vient d'un lien n'est exécuté ni lancé sans borne : valeurs prises dans le domaine du moteur, textes bornés, et pas de composition lourde sans un geste.

## Versions et livraisons (semver)

- La version est `VERSION` dans `site/engine.js`, et nulle part ailleurs.
- Toute modification de `site/` monte la version ; une PR qui ne touche pas `site/` la laisse telle quelle. La CI le vérifie.
- MAJEUR : retrait d'un réglage ou d'une fonction, ou historique enregistré qui n'est plus relu.
- MINEUR : nouvelle fonction, nouveau réglage, mots ou règles ajoutés, génération modifiée (un même germe peut alors donner une autre phrase).
- CORRECTIF : correction sans autre changement visible.
- Une fusion sur `main` avec une nouvelle version déploie sur GitHub Pages (`.github/workflows/pages.yml`, après une CI verte sur `main`), puis crée le tag `vX.Y.Z` et la release. Ne crée pas de tag à la main.
- Chaque PR produit un livrable de QA (artefact `livrable-pr-<numéro>`) que `pages.yml` publie à `pr/<numéro>/` à côté de la page livrée. Chaque déploiement reconstruit tout le site : ne déploie pas Pages ailleurs que dans `pages.yml`, sinon les aperçus disparaissent.
- `pages.yml` tourne sur `main` avec des droits d'écriture : il ne doit jamais exécuter de code venant d'une PR, seulement servir ses fichiers.

## Travail

- `main` est protégée : passe par une branche et une PR.
- Avant de pousser : `node --test 'tests/*.test.js'` et, pour une PR, `node tools/check-version.js origin/main`.
