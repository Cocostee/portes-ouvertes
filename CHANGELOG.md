# Journal des modifications

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions selon [SemVer](https://semver.org/lang/fr/).

## [2.2.0] · 2026-12

### Ajouts

- Bac+4 et Bac+5 complétés, d'après le programme du Mastère CESI Architecte logiciel (MAALSI) :
  - **NoSQL** : les mêmes données en relationnel, document, clé-valeur et graphe avec requêtes exécutées, quiz « quel modèle pour quel besoin », cache Redis avec durée de vie.
  - **Big Data** : MapReduce sur 200 000 ventes réparties sur 1 à 8 machines (avec panne simulée), batch contre flux en temps réel, clés de partitionnement.
  - **Communication entre services** : appels synchrones contre messages via un broker avec pannes de services, disjoncteur (circuit breaker), idempotence d'un paiement livré deux fois.
  - **Cartographie du SI** : carte des applications et des flux d'une PME (vues domaine, santé, coût), audit des 4 risques, feuille de route TIME sous budget.
  - **Observabilité** : tableau de bord en direct avec incidents et alertes sur SLO, trace distribuée en cascade, logs structurés filtrables par identifiant de trace.
  - **Pilotage de projets** : portefeuille de 8 projets dans 500 k€, météo d'un projet (SPI, CPI) avec imprévus à arbitrer, quiz RGPD sur un fichier newsletter.
- Vignettes animées de l'accueil pour ces six démos, et « Parcours conseillé » complété.

## [2.1.0] · 2026-12

### Ajouts

- Bac+2 complet, d'après le programme CESI Développeur informatique / Bachelor Concepteur Développeur d'Applications :
  - **Programmation** : robot à programmer par blocs (séquence, boucles, conditions) avec le JavaScript généré, trace d'exécution pas à pas, mini-jeu avec boucle de jeu et collisions.
  - **Systèmes & réseaux** : mémoire et processeur, réseau local et NAT, résolution DNS, paquets TCP perdus et réordonnés.
  - **IA générative** : prédiction du mot suivant et température, construction d'un prompt, bugs à repérer dans du code généré.
  - **ORM** : SQL généré en direct, CRUD, problème N+1, migrations.
  - **Clean code** : refactorisation en 5 étapes, vérifiée par de vrais tests, bibliothèque contre code maison, commentaires utiles ou inutiles.
  - **Tests** : lanceur de tests réel, injection de bugs (tests de mutation), cycle TDD, couverture de lignes et de branches, pyramide des tests.
  - **Bases du web** : nouvelle partie Accessibilité (lecteur d'écran, clavier, contraste, simulateur de vision).
- Composants `PageHero` et `DemoCard`.
- **Mode présentation** : un interrupteur sur l'accueil n'affiche que les modules choisis (par défaut : Simulateur, Architectures, Mobile & Docker, CI/CD et Campus). Les flèches ← → et le menu n'enchaînent alors que ces modules. Sélection modifiable, gardée dans le navigateur, activable aussi par `index.html?presentation=1`.
- **Filtres** de l'accueil par niveau (Bac+1 à Bac+5) et par thème, avec compteurs.
- Composants `DemoFilters` et `PresentationPanel`, état `PO.presentation` (`assets/js/data/presentation.js`).

### Modifications

- Les numéros des démos sont calculés depuis le registre : plus aucune renumérotation à la main.
- La grille de l'accueil et l'en-tête de chaque démo sont générés depuis le registre.
- « Parcours conseillé » de l'accueil complété avec les nouvelles démos.
- `tools/check.mjs` vérifie l'ordre des niveaux, le thème de chaque démo et la présence des emplacements du héros.

### Corrections

- Mobile & Docker : icônes réseau, Wi-Fi et batterie du téléphone dessinées en CSS (les caractères s'affichaient mal sur Mac).

## [2.0.0] · 2026-12

### Architecture

- Réorganisation complète du dépôt : pages dans `pages/`, styles et scripts dans `assets/`, un fichier par page.
- Design system CSS découpé en couches (`base`, `layout`, `components`, `utilities`) avec un point d'entrée `main.css`.
- Composants JavaScript partagés (`Header`, `MegaMenu`, `Footer`, `SpeedControl`, `Terminal`, `Flow`, `Packets`) sous l'espace de noms `PO`.
- Registre des démos `assets/js/data/pages.js` : source unique de l'ordre, des numéros et des niveaux.
- Plus aucun code inline dans le HTML ; le site fonctionne toujours en ouvrant `index.html`.

### Ajouts

- Démo 01 **Bases du web** : éditeur HTML / CSS / JS en direct, défis, arbre DOM, modèle de boîte.
- Démo 02 **Git** : terminal simulé, graphe de commits, missions guidées, travail en équipe et conflit.
- Démo 03 **Cahier des charges** : user stories, MoSCoW, maquette fil de fer et recette.
- Sécurité : un cas réel de 2026 pour chaque catégorie du Top 10 OWASP.
- Parcours trié du plus simple au plus avancé, avec niveau Bac+1 à Bac+5 sur chaque démo.
- Outillage : `tools/check.mjs`, `tools/new-demo.mjs`, `tools/serve.mjs`, gabarits dans `templates/`.
- Intégration continue GitHub Actions.
- Documentation : `docs/ARCHITECTURE.md`, `docs/AJOUTER-UNE-DEMO.md`, `CONTRIBUTING.md`.

### Modifications

- Agilité : les flèches du cycle Scrum se tracent le long du schéma.
- Les adresses des pages changent : `simulateur_commande_vin.html` devient `pages/simulateur-commande.html`, etc. Une page `404.html` redirige automatiquement les anciennes adresses sur GitHub Pages.

## [1.0.0]

- Première version : accueil, architectures logicielles, simulateur de commande, mobile & Docker, plan du campus.
