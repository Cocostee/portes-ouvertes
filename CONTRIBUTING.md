# Contribuer

## Règle d'or

Le site doit toujours fonctionner **en ouvrant `index.html`** depuis le disque. Pas de module ES, pas de `fetch` de fichiers locaux, pas d'étape de build. En cas de doute, lire [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Nommage

| Élément | Convention | Exemple |
|---|---|---|
| Fichiers et dossiers | kebab-case, sans accent | `cahier-des-charges.html` |
| `id` du registre / `data-page` | court, minuscules | `cdc` |
| Variables et fonctions JS | camelCase | `renderStep`, `isDone` |
| Composants JS | PascalCase sous `PO.ui` ou `PO` | `PO.ui.Header`, `PO.Flow` |
| Constantes de données JS | MAJUSCULES | `STEPS`, `OW` |
| Variables CSS | courtes, dans `base/tokens.css` | `--y`, `--line`, `--fd` |

Une page = trois fichiers portant le même slug : `pages/<slug>.html`, `assets/css/pages/<slug>.css`, `assets/js/pages/<slug>.js`.

## Style de code

- Indentation de 2 espaces, fin de ligne LF, UTF-8 (voir `.editorconfig`).
- JavaScript : `'use strict'`, `const` par défaut, fonctions fléchées pour les rappels, `async` / `await` pour les animations.
- Aucun `<style>` ni `<script>` inline dans le HTML ; aucun style de charte codé en dur dans un composant.
- Les textes affichés sont en français, avec la typographie française (espace avant `: ; ! ?`, guillemets « »).
- Toute donnée insérée via `innerHTML` passe par `PO.esc()`.

## Commits

Les messages suivent [Conventional Commits](https://www.conventionalcommits.org/fr/) :

```text
<type>(<portée>): <description à l'impératif>
```

| Type | Usage |
|---|---|
| `feat` | nouvelle démo ou nouvelle fonctionnalité |
| `fix` | correction de bug |
| `style` | apparence uniquement (CSS) |
| `refactor` | restructuration sans changement visible |
| `docs` | documentation |
| `chore` | outillage, CI, configuration |

Exemples : `feat(git): ajoute la résolution de conflit`, `fix(secu): corrige le débordement des cartes OWASP sur mobile`.

## Branches et revue

1. Créer une branche depuis `main` : `feat/…`, `fix/…`, `docs/…`.
2. Lancer `node tools/check.mjs` avant de pousser.
3. Ouvrir une pull request ; la CI doit être verte avant la fusion.
4. Joindre une capture d'écran pour tout changement visuel.
