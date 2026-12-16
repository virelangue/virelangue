# Virelangues phonétiques

Générateur de virelangues français aléatoires, construits à partir de la transcription phonétique (API) de chaque mot.

**Application :** https://virelangue.github.io/virelangue/

## Ce que fait la page

- Quatre onglets : Virelangues (la phrase, les sons, les réglages), Mots (adresse `#mots`), Parasynthétiques (adresse `#parasynthetiques`), Poèmes (adresse `#poemes`). Les raccourcis clavier ne jouent que dans le premier.
- Choix d'une ou plusieurs paires de sons proches (s/ʃ, z/ʒ, t/t͡s…), ou d'une cible composée dans un tableau de phonèmes.
- Variante de France ou du Québec : mots d'ici, affrication de t/d devant i, y, u (t͡s, d͡z), voyelles i, y, u relâchées en syllabe fermée, nasales et â québécois, allongement et diphtongaison en syllabe finale fermée (père [paɛ̯ʁ], fête [faɛ̯t], rose [ʁoʊ̯z]).
- Langue de la voix de lecture affichée et cherchée en fr-QC pour le Québec.
- Difficulté sans plafond : nombre de propositions, ornements et densité ouverts.
- Mots inventés, de 0 à 100 % (20 % par défaut) : part des noms, adjectifs, verbes et adverbes tirés des règles de dérivation (« archiglaçon », « chuchoteuse », « enchater ») plutôt que des racines. Près d'un tiers de ces mots empilent deux procédés (« redédouaner », « enchatement », « chatonner »). À 0 %, rien que des mots courants.
- Sens, de 0 à 100 % (60 % par défaut) : les mots de la phrase se choisissent aussi par le sens. Un thème (la mer, la cuisine, la fête… ; tiré avec le germe, choisi dans la liste, ou aucun) et les mots déjà posés attirent les suivants, d'après la micro base vectorielle embarquée. À 0 %, seuls les sons comptent.
- Enfilades, de 0 à 100 % (25 % par défaut) : part des chaînes de « de » et de « et » (« le chat de la sorcière de… », « a, b et c », « et, mais, puis »). Le reste va aux relatives (« qui… »), aux comparaisons (« plus… que », « comme »), aux infinitives (« pour », « sans », « avant de »), aux gérondifs (« en chantant ») et aux subordonnées (« quand », « pendant que », « parce que »). 100 % redonne les phrases d'avant.
- Phrases accordées : singulier ou pluriel (« les cerises des blaireaux »), verbe au présent, à l'imparfait, au futur ou au passé composé, accordé au sujet.
- Ligne API surlignée, score, germe reproductible, lecture à voix haute (synthèse du navigateur), chrono d'une minute, historique local.
- Raccourcis : Entrée ou G génère, C copie, L lit, Espace lance le chrono.
- Parasynthétiques : un parasynthétique est un mot formé en ajoutant d'un seul coup un préfixe et un suffixe à une base (dé-rat-iser, em-barqu-er). Ici la base est un groupe de mots soudés : des adjectifs et des noms chargés en sons ciblés, agglutinés, verbalisés et conjugués, à la manière de « Quand te dégrosgrasgrandgraindorgeras-tu ? Je me dégrosgrasgrandgraindorgerai quand tous les gros gras grands grains d'orge se seront dégrosgrasgrandgraindorgés. » Même germe, mêmes sons, même variante, même formule : même parasynthétique.
- Formule des parasynthétiques : le germe tire les mots, puis chaque terme s'ajuste dans l'onglet. Base en mots du lexique (adjectifs, nom, genre, lien « de, à, en, sans, sur, pour, contre » ou aucun, complément) ou en tournure, médicale (« sclérose en plaques », « infarctus du myocarde ») ou technique (« clé à molette », « court-circuit »), prise dans les listes embarquées ou écrite à la main. Préfixe dé-, dés-, re-, sur-, pré- ou aucun, avec ou sans « en-…-er » (« Quand te déensclérosenplaqueras-tu ? »). Neuf pronoms : la question inverse le sujet (je et tu, nous et vous s'échangent). Douze questions (quand, comment, pourquoi, où, combien de fois, à quelle heure, quel jour, jusqu'à quand, dans combien de temps, avec qui, pour qui, ou sans mot interrogatif), chacune avec sa réponse. Verbe de la première phrase : être ou avoir. La base choisie, le pronom, la question, le préfixe et le lien restent d'un tirage à l'autre et d'une visite à l'autre.
- Mots : n'importe quel mot, existant ou inventé. Un verbe est conjugué à tous les modes et temps (indicatif, subjonctif, conditionnel avec ses deux passés, impératif, infinitif, participe, gérondif), avec avoir ou être, accord et pronominaux (« je me suis libellulée »). Un nom ou un adjectif donne pluriel, féminin, adverbe (libellulement), verbe (libelluler), et d'autres dérivés. Chaque forme a sa transcription API. Un mot tiré se décline à son tour d'un toucher, avec le fil du chemin (douaner › dédouaner › dédouanoir). Un mot du lexique montre aussi ses champs de sens et ses plus proches voisins dans la base vectorielle.
- Combinaisons de combinaisons : les dérivés des dérivés, deux procédés empilés et jamais deux fois le même (re- sur dé- : « redédouaner » ; dé- sur re- : « déredouaner » ; « dédouanement », « indouanable », « douanabilité »). Nouveaux procédés : pré-, sur-, mini-, in-…-able, -oir, -ier, -issime, -âtre.
- Poèmes : un vers par ligne, en forme libre ou sous contrainte (haïku, tanka, distique, quatrains à rimes croisées, embrassées ou plates, alexandrins, tercets, sonnet, forme sur mesure avec ses syllabes et son schéma de rimes), avec un mètre au choix de 4 à 12 syllabes. La page compte les syllabes de chaque vers (compte classique du e muet, ou compte oral), juge les rimes, repère la césure des alexandrins et dit ce qui reste à écrire. Elle propose la suite à mesure : des mots pour finir le vers sur la mesure et la rime, des groupes pour continuer, des mots-outils, ou des vers entiers. Les propositions suivent le thème, les mots ou racines choisis et ce qui est déjà écrit. Morphèmes, mots et parasynthétiques s'y emploient en complément du lexique : « Mots inventés (%) » dose les mots tirés des racines du contexte (pieuvre, pieuvresque, repêcher), marqués d'un astérisque ; les morphèmes se choisissent un à un (re-, dé-, -esque, -age…) et deux préfixes choisis s'empilent ; un mot hors lexique, tapé ou placé depuis l'onglet Mots, s'accorde et se conjugue (redédouaner, il redédouane) ; un parasynthétique, composé sur place avec les mots du contexte ou venu de l'onglet Parasynthétiques, se conjugue comme un verbe. Le texte reste dans le navigateur.

## Technique

- `site/index.html` : la page et son interface.
- `site/engine.js` : le moteur (lexique, morphologie, règles de variante, génération), seule copie, chargée par la page et par les tests.
- Lexique par racines, sans formes ni transcriptions : noms au singulier, adjectifs au masculin, verbes à l'infinitif, adverbes et locutions (8 695 racines en France, 8 834 au Québec). Féminins, pluriels, conjugaisons, adverbes en -ment et API viennent des règles ; environ 2 % des racines portent une prononciation que les règles ne trouvent pas (sushi, doigt, parfum…). Les règles de dérivation en tirent environ 100 200 mots de plus (101 500 au Québec), sans hiatus ni son hors de l'inventaire, calculés racine par racine à la demande ; les dérivés de ces dérivés aussi. La page compte ces mots par tranches, en arrière-plan, et garde le total d'une visite à l'autre.
- Le lexique est rangé par champs de sens (`CH` dans `site/engine.js`) : 49 champs, chacun avec ses liens vers les champs voisins et leur force, puis ses racines par catégorie. Une racine peut porter des champs secondaires (`baleine:Ga` : mer, plus taille et animaux). Les mots ajoutés ont été vérifiés un à un contre ipa-dict au moment de l'écriture : ceux que les règles prononcent, accordent ou conjuguent mal ont été écartés ou notés avec leur API. Les 533 racines de médecine, d'anatomie, de mécanique et d'électricité de la version 1.8 font exception : leur transcription a été relue à la main, sans ipa-dict.
- Micro base vectorielle embarquée (`V.sem`) : chaque racine est un vecteur sur les 49 axes des champs (1 sur son champ, 0,6 sur ses champs secondaires), diffusé vers les champs liés puis normé ; un mot dérivé garde le vecteur de sa racine. La proximité est le cosinus. La base tient en un tableau de 8 300 lignes de 49 nombres, bâti au chargement à partir du lexique, et la recherche des voisins est un simple parcours (`V.sem.voisins`, `V.sem.sim`, `V.sem.vec` pour un mot, un champ ou un texte libre). Rien n'est appris sur corpus : pas de fichier de plongements, donc pas de poids ni de licence en plus, mais deux mots d'un même champ sont aussi proches l'un que l'autre.
- Génération : chaque mot plein est tiré selon ses sons, sa proximité avec le contexte (thème et mots déjà posés) et un frein aux répétitions, du mot comme de sa racine. Un même germe redonne la même phrase, thème tiré compris, quel que soit ce qui a été généré avant.
- Poèmes (`V.poeme`) : chaque mot du texte est lu par le lexique, par une courte liste de mots-outils ou par les règles graphie → API, puis mesuré. Compte classique : le e muet compte devant une consonne, s'élide devant une voyelle ou un h muet, tombe en fin de vers ; les -es et les -ent muets des verbes comptent sans s'élider. Compte oral (haïku, tanka) : les voyelles prononcées. La rime est la fin du vers à partir de sa dernière voyelle prononcée, sur la prononciation de France dans les deux variantes ; elle est dite suffisante ou riche selon les sons partagés, et un mot ne rime ni avec lui-même ni avec une de ses formes. Les suggestions lisent l'état grammatical de la fin du vers (après un déterminant, un nom, un verbe, une préposition…), accordent genre, nombre et élision, puis classent les candidats par proximité de sens avec le thème, les mots choisis et le texte, d'après la base vectorielle. Les vers entiers remplissent des gabarits de grammaire ; le dernier mot est pris parmi ceux qui tombent juste sur la mesure et la rime, et un vers qui ouvre une rime la prend assez fournie pour les vers qui lui répondront. Même texte, mêmes réglages : mêmes propositions.
- Mots inventés des poèmes : ce sont les dérivés du générateur de virelangues (mêmes règles, mêmes mots écartés), rangés avec la ligne vectorielle de leur racine. Options de `suggere` et de `vers` : `inventes` (0 à 100, part des racines du contexte qui proposent aussi un mot inventé ; près d'un tiers de ces mots en donne un second, combinaison de combinaisons), `morphemes` (identifiants de `V.poeme.MORPHEMES` ; vide : tous sauf archi-, super-, mini-), `mots` (graphies, ou `{t, cat, genre}` pour un mot de l'onglet Mots, ou `{t, pre, base}` pour un parasynthétique). `V.poeme.parasynthetique(o)` compose un parasynthétique court avec les noms et adjectifs les plus proches du contexte ; `V.poeme.nature(mot, v)` dit si un mot choisi est au lexique, sa catégorie, et si c'est un parasynthétique. À la lecture, un mot inconnu est ramené à une racine en ôtant préfixes, suffixe et terminaison, puis retrouvé parmi les mots que les règles tirent de cette racine : il reçoit alors sa catégorie, son -ent muet et sa racine pour la rime. Cette reconnaissance ne dépend que du mot, donc un poème se relit pareil après rechargement.
- Limites des poèmes : synérèse partout (« lion » vaut une syllabe, « violon » deux), un e après voyelle n'est jamais compté (« la vie passe »), l'hiatus et l'alternance des rimes féminines et masculines ne sont pas vérifiés, la césure n'est cherchée que dans l'alexandrin, les formes à vers répétés (triolet, pantoum, villanelle) manquent. Les vers proposés sont justes pour la mesure et la rime, grammaticaux, proches du thème ; leur sens reste à juger, la page n'embarque aucun modèle de langue. Un mot inventé que les règles ne ramènent à aucune racine est lu comme il s'écrit et classé par ce qui le précède (nom après un déterminant, verbe après un sujet) ; un parasynthétique n'est compté selon sa prononciation agglutinée que tant qu'il figure parmi les mots choisis ; un verbe en -er tiré d'un nom s'écrit parfois comme ce nom (« il cordage »).
- Aucune dépendance et aucun appel réseau : la page s'ouvre aussi depuis le disque.
- Morphologie dans `site/engine.js`, sans liste de formes : transcription graphie → API par règles ; conjugaison par temps primitifs, avec une centaine de modèles du 3e groupe et d'irréguliers désignés par leur fin d'infinitif (le plus long l'emporte) et les règles d'orthographe du 1er groupe (appelle, achète, cède, mangeons, plaçons, envoie) ; temps composés, accords et pronoms bâtis par-dessus ; règles de pluriel, de féminin et de dérivation (-ment, -er, -eux, -age, -eur, -able…).
- `tools/couverture.js` mesure cette morphologie contre deux références ouvertes que le dépôt n'embarque pas : le dictionnaire de prononciations ipa-dict (`data/fr_FR.txt`, licence MIT) et les données de conjugaison de Verbiste (`verbs-fr.xml`, `conjugations-fr.xml`, licence GPL).

  ```sh
  node tools/couverture.js --ipa fr_FR.txt --verbiste <dossier xml de Verbiste>
  ```

  Mesures de la version 1.2.0 :
  - graphie → API : 241 190 mots d'ipa-dict, 76 % exacts au caractère près, 95 % justes à e muet et timbre près (e/ɛ, o/ɔ, ø/œ, a/ɑ, ɛ̃/œ̃) ;
  - conjugaison : 7 011 verbes de Verbiste, 99,3 % justes à toutes les formes simples, 99,9 % des 349 608 formes ;
  - API des formes conjuguées présentes dans ipa-dict : 243 310 formes, 74 % exactes, 96 % justes à e muet et timbre près.

## Tests

```sh
node --test 'tests/*.test.js'
```

Node 22 ou plus, rien à installer. `tests/ui.test.js` pilote le Chrome de la machine (CHROME_PATH pour le préciser) ; sans Chrome, il est sauté en local.

## Versions

Semver, dans `VERSION` de `site/engine.js`. Toute modification de `site/` monte la version. Une fusion sur `main` avec une nouvelle version déploie la page, puis crée le tag `vX.Y.Z` et la release. Règles complètes dans [AGENTS.md](AGENTS.md).

## QA d'une PR

La CI de chaque PR construit un livrable de QA : la page telle qu'elle serait livrée, avec un bandeau qui donne le numéro de la PR, le commit, le numéro de build et la version (aussi dans `qa.json`). Il est téléchargeable dans les artefacts du build (`livrable-pr-<numéro>`, gardé 30 jours).

Une fois la CI verte, `.github/workflows/pages.yml` le publie sur GitHub Pages à `pr/<numéro>/`, sous l'adresse de la page livrée, et met sur la PR un statut « Aperçu QA » qui y mène. `pr/` liste les aperçus en cours. Le passage suivant après la fermeture de la PR retire son aperçu. Les PR venant d'un fork n'ont pas d'aperçu publié.

Les aperçus partagent l'origine de la page livrée, donc son stockage local (historique enregistré).

Reconstruire à la main : `node tools/livrable.js site _livrable <pr> <commit> <build>`, puis `node tools/apercus.js site <dossier des livrables> _pages`.

## Limites

- Allongement et diphtongaison : un seul registre (familier courant, ɛː → [aɛ̯]), appliqué à chaque mot comme en fin de groupe ; la longueur de /ɛ/ hors /ʁ v z ʒ/ est devinée par l'orthographe (ê, ai, ei), avec des exceptions (prête, extrême). Les variantes [aɪ̯], [ɛɪ̯] ou soutenues ne sont pas proposées. Détail des règles en tête de `qcw` dans `site/engine.js`.
- Pas de moé/toé.
- Mots et parasynthétiques : un mot inventé se lit comme un mot français de même orthographe ; les mots d'emprunt (shooter), les noms propres et les fins muettes rares (humérus, Talmud) sont souvent mal transcrits. Échecs de conjugaison restants : verbes défectifs ou rares (choir, seoir, gésir, bruire, frire, sourdre, poindre, paître), variantes anciennes (faillir en faux, asseoir en assoi-). Le genre d'un nom inventé est deviné par sa fin. Les dérivés sont des mots possibles, pas forcément des mots du dictionnaire (chatesque). Les métamots ne font pas de liaison à l'intérieur du mot agglutiné.
- Racines peu nombreuses : à très haute densité et à 0 % de mots inventés, des mots reviennent.
- Un mot dérivé peut tomber sur un mot rare qui existe ; sa forme est juste, son sens est au hasard. Verbes à la 3e personne seulement.
- Les réglages extrêmes (20/25/40 et plus) prennent quelques secondes par phrase.

## Licence

Apache 2.0, voir [LICENSE](LICENSE).
