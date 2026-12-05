# Journal des modifications

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions selon [SemVer](https://semver.org/lang/fr/).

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
