# Ajouter une démo

Compter une dizaine de minutes avant d'écrire le contenu de la démo elle-même.

## 1. Générer les fichiers

```bash
node tools/new-demo.mjs <slug> <id> "<Titre>" <Bac+N>
# exemple
node tools/new-demo.mjs design-patterns patterns "Design patterns" Bac+3
```

Le script crée, à partir de `templates/` :

| Fichier | Contenu |
|---|---|
| `pages/<slug>.html` | `<head>` standard, héros, une première section |
| `assets/css/pages/<slug>.css` | En-tête de fichier, prêt à recevoir les styles de la page |
| `assets/js/pages/<slug>.js` | IIFE avec `PO.shell('<id>')` et un premier bouton |

Sans Node, copier les trois fichiers de `templates/` à la main et remplacer les marqueurs `__SLUG__`, `__ID__`, `__TITRE__`, etc.

## 2. Déclarer la démo dans le registre

Dans `assets/js/data/pages.js`, insérer une ligne **à sa place dans le parcours** (du plus simple au plus avancé) :

```js
{id:'patterns', href:'pages/design-patterns.html', label:'Design patterns', lv:'Bac+3', theme:'Conception logicielle', i:'🧩',
  d:'Des solutions éprouvées à des problèmes récurrents', tags:['Observer','Factory'],
  pitch:'Voyez trois patrons de conception résoudre un vrai problème.'},
```

Il n'y a **aucun numéro à écrire ni à renuméroter** : il est déduit de la position dans le tableau. L'en-tête, le menu, les flèches, le pied de page, le héros de la page et la carte de l'accueil se mettent à jour tout seuls. Les niveaux doivent rester dans l'ordre croissant (`check.mjs` le vérifie).

## 3. Compléter la page

- Écrire l'accroche et l'introduction. Le numéro et la ligne « Démo NN · niveau · thème » du héros sont remplis automatiquement (`data-slot`).
- Réutiliser les composants existants avant d'en créer : `.card`, `.bar2`, `.btn`, `.tabs`, `.term`, `PO.type`, `PO.Flow`, `PO.lanePacket`… (voir [ARCHITECTURE.md](ARCHITECTURE.md#25-composants)).
- Mettre les animations derrière `await PO.sleep(ms)` : la vitesse et `prefers-reduced-motion` sont alors respectées sans effort.
- Injecter toute donnée variable avec `PO.esc()`.
- Ajouter `aria-live="polite"` sur les zones dont le texte change pendant une animation.

## 4. La carte sur l'accueil

Rien à copier : la grille de l'accueil est générée depuis le registre (titre, niveau, étiquettes, `pitch`). Pour lui donner un visuel, ajouter une entrée à `VISUALS` dans `assets/js/pages/home.js` et ses styles `.v-<id>` dans `assets/css/pages/home.css` ; sans visuel, la carte s'affiche quand même. Penser aussi au « Parcours conseillé » en bas de `index.html`.

## 5. Vérifier

```bash
node tools/check.mjs
```

Puis ouvrir la page en double-cliquant dessus (`file://`) et vérifier :

- aucune erreur dans la console ;
- l'affichage à 390 px de large (mode mobile des outils de développement) ;
- la navigation au clavier (Tab, Entrée, Échap dans le menu).

## 6. Committer

```bash
git checkout -b feat/demo-design-patterns
git add .
git commit -m "feat(patterns): ajoute la démo Design patterns (Bac+3)"
```

Voir [CONTRIBUTING.md](../CONTRIBUTING.md) pour les conventions.
