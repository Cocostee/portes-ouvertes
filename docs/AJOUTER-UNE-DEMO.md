# Ajouter une démo

Compter une dizaine de minutes avant d'écrire le contenu de la démo elle-même.

## 1. Générer les fichiers

```bash
node tools/new-demo.mjs <slug> <id> "<Titre>" <Bac+N>
# exemple
node tools/new-demo.mjs tests-unitaires tests "Tests unitaires" Bac+2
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
{id:'tests', href:'pages/tests-unitaires.html', label:'Tests unitaires', n:'06', lv:'Bac+2', i:'🧪', d:'Écrire un test, le voir échouer, puis passer'},
```

Puis renuméroter le champ `n` des démos suivantes. L'en-tête, le menu, les flèches précédent / suivant et le pied de page se mettent à jour tout seuls.

## 3. Compléter la page

- Remplacer les marqueurs `__…__` restants dans le HTML (numéro, accroche, introduction).
- Réutiliser les composants existants avant d'en créer : `.card`, `.bar2`, `.btn`, `.tabs`, `.term`, `PO.type`, `PO.Flow`, `PO.lanePacket`… (voir [ARCHITECTURE.md](ARCHITECTURE.md#25-composants)).
- Mettre les animations derrière `await PO.sleep(ms)` : la vitesse et `prefers-reduced-motion` sont alors respectées sans effort.
- Injecter toute donnée variable avec `PO.esc()`.
- Ajouter `aria-live="polite"` sur les zones dont le texte change pendant une animation.

## 4. Ajouter la carte sur l'accueil

Dans `index.html`, ajouter la carte dans la grille des démos en copiant une carte voisine du même niveau, et mettre à jour le texte d'introduction si le nombre de démos change.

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
git checkout -b feat/demo-tests-unitaires
git add .
git commit -m "feat(tests): ajoute la démo Tests unitaires (Bac+2)"
```

Voir [CONTRIBUTING.md](../CONTRIBUTING.md) pour les conventions.
