# Architecture

Ce document explique comment le site est construit et pourquoi. Il s'adresse à quiconque reprend le projet.

## 1. Contrainte principale : ouvrir `index.html` suffit

Le site est présenté sur des postes de salon, parfois sans réseau, par des personnes qui ne sont pas forcément développeurs. Il doit donc fonctionner **en double-cliquant sur `index.html`**, c'est-à-dire avec le protocole `file://`.

Cette contrainte élimine plusieurs options courantes :

| Option écartée | Raison |
|---|---|
| Modules ES (`<script type="module">`, `import`) | Bloqués par les navigateurs en `file://` (politique CORS sur l'origine `null`). |
| `fetch()` de fragments HTML ou de JSON | Même blocage en `file://`. |
| Bundler, framework, TypeScript | Imposent une étape de build et un artefact différent du code source. |

L'architecture retenue reproduit donc les bénéfices d'une application à composants (découpage, réutilisation, source unique de vérité) avec des **scripts classiques** et un **espace de noms global unique**.

## 2. JavaScript

### 2.1 Espace de noms `PO`

Tout le code partagé vit sous `window.PO`. Chaque fichier est une IIFE en mode strict qui ajoute ses membres à `PO` et n'expose rien d'autre :

```js
(function (PO) {
  'use strict';
  PO.monComposant = function () { /* … */ };
})(window.PO);
```

Les fichiers de page (`assets/js/pages/*.js`) suivent le même principe : leur code est enfermé dans une IIFE et ne pollue pas la portée globale.

### 2.2 Ordre de chargement

Toutes les balises sont dans le `<head>` avec l'attribut `defer`. Le navigateur télécharge les fichiers en parallèle mais **les exécute dans l'ordre du document**, une fois le HTML analysé. L'ordre fait donc office de graphe de dépendances :

| Couche | Fichiers | Dépend de |
|---|---|---|
| Noyau | `core/po.js`, `core/enhance.js` | — |
| Données | `data/pages.js` | noyau |
| Composants | `components/*.js` | noyau |
| Application | `app.js` | noyau, données, composants |
| Page | `pages/<slug>.js` | tout ce qui précède |

Les bibliothèques tierces propres à une page (sql.js, Leaflet) restent chargées dans le `<body>`, juste avant leur usage, comme auparavant.

### 2.3 Noyau (`core/po.js`)

| Membre | Rôle |
|---|---|
| `PO.$(sel, ctx)` / `PO.$$(sel, ctx)` | Raccourcis de `querySelector` / `querySelectorAll` (le second renvoie un tableau). |
| `PO.esc(str)` | Échappement HTML, à utiliser pour toute donnée injectée via `innerHTML`. |
| `PO.sleep(ms)` | Pause asynchrone qui tient compte de `PO.speed` et de `prefers-reduced-motion`. |
| `PO.svgEl(tag, attrs, parent)` | Création d'éléments SVG. |
| `PO.speed` | Multiplicateur de vitesse des animations (×0,5, ×1, ×2). |
| `PO.reduce` | `true` si l'utilisateur préfère réduire les animations. |
| `PO.root` / `PO.url(path)` | Racine du site relative à la page courante, et construction des liens. |

`core/enhance.js` regroupe les améliorations progressives appliquées à toutes les pages : défilement horizontal des schémas larges sur mobile (`PO.enhance.hscroll`) et apparition au défilement (`PO.enhance.reveal`).

### 2.4 Registre (`data/pages.js`)

`PO.PAGES` est un tableau gelé qui décrit chaque page : `id`, `href` (depuis la racine), `label`, `n` (numéro), `lv` (niveau), `i` (icône), `d` (description). C'est la **source unique de vérité** du parcours : l'en-tête, le méga-menu, les boutons précédent / suivant, le pied de page et `tools/check.mjs` le lisent. Réordonner le parcours se fait uniquement dans ce fichier.

### 2.5 Composants

| Composant | API | Rôle |
|---|---|---|
| Header | `PO.ui.Header.render({ current, prev, next, total })` → `HTMLElement` | Logo, fil du parcours, flèches précédent / suivant. |
| MegaMenu | `PO.ui.MegaMenu.mount(header, pages, activeId)` | Panneau de toutes les démos avec leur niveau ; `aria-expanded` synchronisé, fermeture par Échap, focus sur la page courante. |
| Footer | `PO.ui.Footer.render({ next })` → `HTMLElement` | Pied de page et lien vers la démo suivante. |
| SpeedControl | `PO.speedControl(el)` | Sélecteur de vitesse synchronisé sur toute la page. |
| Terminal | `await PO.type(out, lines, opt)` | Saisie animée de lignes de terminal. |
| Flow | `new PO.Flow(svg, def)` | Schémas de flux animés (nœuds, liaisons, paquets). |
| Packets | `PO.domPacket`, `PO.lanes`, `PO.drawLanes`, `PO.lanePacket` | Paquets animés entre éléments HTML, sur des voies requête / réponse. |

Les composants d'affichage sont des **fonctions pures** qui renvoient un élément DOM ; c'est `app.js` qui décide où les insérer.

### 2.6 Coquille (`app.js`)

Chaque script de page commence par `PO.shell('<id>')`, qui :

1. lit `data-root` sur `<body>` pour connaître la racine du site ;
2. calcule la navigation (`PO.navigation(id)`) depuis le registre ;
3. insère l'en-tête, monte le méga-menu et ajoute le pied de page ;
4. applique les améliorations progressives.

Le HTML d'une page ne contient donc que son contenu propre.

## 3. CSS

### 3.1 Organisation en couches

`assets/css/main.css` importe les partiels dans un ordre de spécificité croissante, inspiré d'ITCSS :

1. **base/** : jetons de design (`tokens.css` : couleurs CESI, typographies, rayons, ombres), reset, typographie ;
2. **layout/** : conteneur, en-tête, méga-menu, pied de page ;
3. **components/** : héros, boutons, cartes, onglets, terminal, code, flux, contrôles, paquets ;
4. **utilities/** : animations, `prefers-reduced-motion`.

Chaque page charge ensuite `assets/css/pages/<slug>.css`, qui ne contient que ce qui lui est propre. Les règles responsives sont écrites **à côté de la règle qu'elles modifient**, et non regroupées en fin de fichier.

`@import` en `file://` fonctionne dans tous les navigateurs actuels. Le coût en requêtes est négligeable pour un site servi en local ou par GitHub Pages (HTTP/2).

### 3.2 Conventions

- Les couleurs, polices et rayons passent par les variables de `tokens.css` (`var(--y)`, `var(--fd)`…) ; aucune couleur de charte n'est codée en dur dans un composant.
- Les classes utilitaires de boutons suivent un schéma `btn btn-<couleur> btn-<taille>`.
- Un état se note par une classe courte (`.on`, `.done`, `.cur`, `.hl`) ou un attribut ARIA (`aria-current`, `aria-expanded`).

## 4. HTML

Chaque page a un `<head>` identique à l'exception du titre, de la description et des deux fichiers propres à la page. Le `<body>` porte :

- `data-page` : l'`id` de la page dans le registre ;
- `data-root` : le chemin relatif vers la racine (`.` pour l'accueil, `..` pour `pages/`).

Les liens entre démos sont relatifs (`git.html` depuis `pages/`, `pages/git.html` depuis l'accueil), ce qui garantit le fonctionnement en `file://` comme sur GitHub Pages.

## 5. Qualité

`tools/check.mjs` (Node, sans dépendance) vérifie la cohérence registre ↔ fichiers, la présence des assets de chaque page, la résolution des liens et `@import`, l'absence de code inline et l'unicité des `id`. Il est lancé par la CI GitHub Actions avec un `node --check` de chaque fichier JavaScript.

Aucune démo ne dépend d'un serveur applicatif : les « API », bases de données et terminaux sont simulés dans le navigateur (sql.js exécute un vrai moteur SQLite en WebAssembly).

## 6. Évolutions possibles

- **Tests de bout en bout** avec Playwright (ouverture de chaque page en `file://`, absence d'erreur console, captures de référence).
- **Version hors ligne complète** : embarquer les polices, sql.js et Leaflet dans `assets/vendor/`.
- **Génération des cartes de l'accueil** depuis le registre, si le nombre de démos augmente fortement.
