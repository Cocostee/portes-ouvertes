# Portes ouvertes · CESI Rouen

Démos interactives présentées lors de la journée portes ouvertes du CESI Rouen pour faire découvrir le métier de développeur, **du Bac+1 au Bac+5** : analyse du besoin, conception, code, organisation, sécurité, mise en ligne et exploitation.

**En ligne :** <https://cocostee.github.io/portes-ouvertes/>

[![CI](https://github.com/cocostee/portes-ouvertes/actions/workflows/ci.yml/badge.svg)](https://github.com/cocostee/portes-ouvertes/actions/workflows/ci.yml)

---

## Démarrage

Aucune installation et aucune compilation : **ouvrez `index.html` dans un navigateur.**

Le site fonctionne directement depuis le disque (`file://`), ce qui est indispensable sur un poste de salon sans réseau fiable. Un serveur local reste possible :

```bash
node tools/serve.mjs          # http://localhost:8080
# ou
python3 -m http.server 8080
```

## Les démos

Le parcours va du plus accessible au plus avancé. L'ordre et les niveaux sont définis à un seul endroit, les numéros en sont déduits automatiquement : [`assets/js/data/pages.js`](assets/js/data/pages.js).

| N° | Démo | Niveau | Ce qu'on y fait |
|---:|---|---|---|
| 01 | [Bases du web](pages/bases-du-web.html) | Bac+1 | HTML, CSS et JS dans un mini éditeur avec défis, puis une fiche produit à rendre accessible |
| 02 | [Programmation](pages/programmation.html) | Bac+1 | Un robot à programmer par blocs, une trace d'exécution pas à pas et un mini-jeu |
| 03 | [Systèmes & réseaux](pages/systemes-reseaux.html) | Bac+1 | Mémoire et processeur, réseau local, NAT, DNS et paquets TCP |
| 04 | [Git](pages/git.html) | Bac+1 | Vraies commandes dans un terminal simulé, branches, conflit en équipe |
| 05 | [IA générative](pages/ia-generative.html) | Bac+1 | Prédiction du mot suivant, construction d'un bon prompt, bugs à repérer dans du code généré |
| 06 | [Cahier des charges](pages/cahier-des-charges.html) | Bac+1 | User stories, priorisation MoSCoW, maquette et recette |
| 07 | [Simulateur](pages/simulateur-commande.html) | Bac+2 | Une commande traverse le front, l'API et la base en direct |
| 08 | [Base de données](pages/base-de-donnees.html) | Bac+2 | Modélisation Merise et requêtes SQL exécutées dans le navigateur |
| 09 | [ORM](pages/orm.html) | Bac+2 | Le SQL généré par un ORM, CRUD, problème N+1 et migrations |
| 10 | [UML](pages/uml.html) | Bac+2 | Diagrammes de classes, de séquence et programmation objet |
| 11 | [Clean code](pages/clean-code.html) | Bac+2 | Refactorisation pas à pas sous tests, bibliothèques et documentation |
| 12 | [Tests](pages/tests.html) | Bac+2 | Vrais tests dans le navigateur, bugs injectés, TDD, couverture et pyramide |
| 13 | [Agilité](pages/agilite.html) | Bac+2 | Scrum, Kanban et sprint simulé |
| 14 | [Architectures](pages/architectures-logicielles.html) | Bac+3 | Front + API, microservices, client lourd |
| 15 | [Sécurité](pages/securite.html) | Bac+3 | Injection SQL, XSS, mots de passe et Top 10 OWASP |
| 16 | [Mise en ligne](pages/mise-en-ligne.html) | Bac+3 | Du serveur nu au cadenas HTTPS, étape par étape |
| 17 | [Mobile & Docker](pages/mobile-docker.html) | Bac+3 | Application mobile, API Node.js et conteneurs |
| 18 | [Cloud](pages/cloud.html) | Bac+4 | IaaS, PaaS, SaaS et acteurs du marché |
| 19 | [CI/CD](pages/cicd.html) | Bac+4 | Tests, analyse de sécurité et déploiement automatiques |
| 20 | [NoSQL](pages/nosql.html) | Bac+4 | Les mêmes données en relationnel, document, clé-valeur et graphe, quiz d'architecte, cache Redis |
| 21 | [Big Data](pages/big-data.html) | Bac+4 | MapReduce sur 200 000 ventes avec panne de machine, batch contre flux, clés de partitionnement |
| 22 | [Communication entre services](pages/communication-services.html) | Bac+4 | Synchrone contre messages via un broker, disjoncteur, idempotence |
| 23 | [Cartographie du SI](pages/cartographie-si.html) | Bac+4 | Carte du SI d'une PME, audit des 4 risques, feuille de route TIME sous budget |
| 24 | [Kubernetes](pages/kubernetes.html) | Bac+5 | Un cluster qui se répare et passe à l'échelle tout seul |
| 25 | [Observabilité](pages/observabilite.html) | Bac+5 | Tableau de bord en direct avec incidents et SLO, trace distribuée, logs structurés |
| 26 | [Pilotage de projets](pages/pilotage-projets.html) | Bac+5 | Portefeuille de projets sous budget, météo projet (SPI / CPI) et imprévus, quiz RGPD |
| 27 | [Plan du campus](pages/plan-campus.html) | — | Plan interactif du campus et adresses utiles |

### Mode présentation et filtres

Sur l'accueil, l'interrupteur **Mode présentation** n'affiche que les modules choisis, et les flèches ← → de l'en-tête les enchaînent dans l'ordre. La sélection par défaut est définie dans `PO.PRESENTATION_DEFAULT` (`assets/js/data/pages.js`) ; on la modifie depuis l'accueil avec **Choisir les modules**. Le choix est gardé dans le navigateur. Raccourcis : `index.html?presentation=1` pour l'activer, `?presentation=0` pour le couper.

Les démos se filtrent aussi par **niveau** (Bac+1 à Bac+5) et par **thème** (champ `cat` du registre, familles dans `PO.CATEGORIES`).

## Structure du dépôt

```text
.
├── index.html                  Page d'accueil (point d'entrée)
├── 404.html                    Redirige les anciennes adresses (v1) sur GitHub Pages
├── pages/                      Une page HTML par démo, nommée en kebab-case
├── assets/
│   ├── img/                    Images des démos
│   ├── css/
│   │   ├── main.css            Point d'entrée du design system (@import ordonnés)
│   │   ├── base/               Tokens (couleurs, typo, espacements), reset, typographie
│   │   ├── layout/             Conteneur, en-tête, méga-menu, pied de page
│   │   ├── components/         Boutons, cartes, onglets, terminal, flux, contrôles…
│   │   ├── utilities/          Animations et prefers-reduced-motion
│   │   └── pages/              Styles propres à chaque page (un fichier par page)
│   └── js/
│       ├── core/               Espace de noms PO, utilitaires, améliorations progressives
│       ├── data/pages.js       Registre des démos : source unique de vérité
│       ├── data/presentation.js  État du mode présentation
│       ├── components/         Header, MegaMenu, Footer, PageHero, DemoCard, DemoFilters, PresentationPanel, SpeedControl, Terminal, Flow, Packets
│       ├── app.js              Assemble la coquille commune (PO.shell)
│       └── pages/              Logique propre à chaque page (un fichier par page)
├── templates/                  Squelette HTML / CSS / JS d'une nouvelle démo
├── tools/
│   ├── check.mjs               Vérification statique (registre, liens, conventions)
│   ├── new-demo.mjs            Génère une nouvelle démo depuis templates/
│   └── serve.mjs               Serveur de développement facultatif
├── docs/
│   ├── ARCHITECTURE.md         Choix techniques et fonctionnement interne
│   └── AJOUTER-UNE-DEMO.md     Procédure pas à pas
└── .github/workflows/ci.yml    Intégration continue
```

## Principes

- **Zéro build, zéro dépendance d'exécution.** HTML, CSS et JavaScript standards, lisibles tels quels par un étudiant de première année.
- **Une page = trois fichiers** : `pages/<slug>.html`, `assets/css/pages/<slug>.css`, `assets/js/pages/<slug>.js`. Aucun code inline.
- **Composants partagés** : l'en-tête, le menu, le pied de page, l'en-tête de chaque démo, les cartes de l'accueil et les animations communes sont écrits une seule fois et générés depuis le registre.
- **Accessibilité** : navigation au clavier, `aria-live` sur les zones animées, respect de `prefers-reduced-motion`, contrastes conformes à la charte.
- **Robuste en salon** : tout fonctionne hors ligne, sauf les polices (repli sur les polices système) et les bibliothèques chargées depuis un CDN : sql.js (Base de données et Sécurité) et Leaflet avec son fond de carte (plan du campus).

Le détail est dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Qualité

```bash
npm run check        # ou : node tools/check.mjs
```

Le script vérifie que chaque démo du registre existe et porte le bon `data-page`, que chaque page charge ses propres styles et scripts, que tous les liens locaux et `@import` se résolvent, qu'il n'y a ni `<style>` ni `<script>` inline et que les `id` sont uniques. La CI le lance sur chaque push et chaque pull request, avec une vérification de syntaxe de tous les fichiers JavaScript.

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md) pour les conventions de nommage et de commit, et [docs/AJOUTER-UNE-DEMO.md](docs/AJOUTER-UNE-DEMO.md) pour ajouter une démo en quelques minutes.

---

Projet réalisé dans le cadre de la formation **MAALSI** au CESI Rouen.
