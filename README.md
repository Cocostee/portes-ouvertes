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

Le parcours va du plus accessible au plus avancé. L'ordre, les numéros et les niveaux sont définis à un seul endroit : [`assets/js/data/pages.js`](assets/js/data/pages.js).

| N° | Démo | Niveau | Ce qu'on y fait |
|---:|---|---|---|
| 01 | [Bases du web](pages/bases-du-web.html) | Bac+1 | HTML, CSS et JS dans un mini éditeur avec défis |
| 02 | [Git](pages/git.html) | Bac+1 | Vraies commandes dans un terminal simulé, branches, conflit en équipe |
| 03 | [Cahier des charges](pages/cahier-des-charges.html) | Bac+1 | User stories, priorisation MoSCoW, maquette et recette |
| 04 | [Simulateur de commande](pages/simulateur-commande.html) | Bac+2 | Une commande traverse le front, l'API et la base en direct |
| 05 | [Base de données](pages/base-de-donnees.html) | Bac+2 | Modélisation Merise et requêtes SQL exécutées dans le navigateur |
| 06 | [UML](pages/uml.html) | Bac+2 | Diagrammes de classes, de séquence et programmation objet |
| 07 | [Agilité](pages/agilite.html) | Bac+2 | Scrum, Kanban et sprint simulé |
| 08 | [Architectures logicielles](pages/architectures-logicielles.html) | Bac+3 | Front + API, microservices, client lourd |
| 09 | [Sécurité](pages/securite.html) | Bac+3 | Injection SQL, XSS, mots de passe et Top 10 OWASP |
| 10 | [Mise en ligne](pages/mise-en-ligne.html) | Bac+3 | Du serveur nu au cadenas HTTPS, étape par étape |
| 11 | [Mobile & Docker](pages/mobile-docker.html) | Bac+3 | Application mobile, API Node.js et conteneurs |
| 12 | [Cloud](pages/cloud.html) | Bac+4 | IaaS, PaaS, SaaS et acteurs du marché |
| 13 | [CI/CD](pages/cicd.html) | Bac+4 | Tests, analyse de sécurité et déploiement automatiques |
| 14 | [Kubernetes](pages/kubernetes.html) | Bac+5 | Un cluster qui se répare et passe à l'échelle tout seul |
| 15 | [Plan du campus](pages/plan-campus.html) | — | Plan interactif du campus et adresses utiles |

## Structure du dépôt

```text
.
├── index.html                  Page d'accueil (point d'entrée)
├── 404.html                    Redirige les anciennes adresses (v1) sur GitHub Pages
├── pages/                      Une page HTML par démo, nommée en kebab-case
├── assets/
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
│       ├── components/         Header, MegaMenu, Footer, SpeedControl, Terminal, Flow, Packets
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
- **Composants partagés** : l'en-tête, le menu, le pied de page et les animations communes sont écrits une seule fois et générés depuis le registre.
- **Accessibilité** : navigation au clavier, `aria-live` sur les zones animées, respect de `prefers-reduced-motion`, contrastes conformes à la charte.
- **Robuste en salon** : tout fonctionne hors ligne, sauf les polices (repli sur les polices système) et les bibliothèques chargées depuis un CDN : sql.js (démos 05 et 09) et Leaflet avec son fond de carte (plan du campus).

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
