# Portes ouvertes CESI Rouen

Site statique de démonstrations interactives pour la journée portes ouvertes du CESI Rouen.
Design inspiré de cesi.fr (jaune #FBE216, noir, lavande, titres condensés), polices libres Anton / Outfit / JetBrains Mono.

## Démonstrations

| # | Page | Contenu |
|---|------|---------|
| – | [Accueil](index.html) | Menu des démos et parcours conseillé |
| 01 | [Architectures logicielles](architectures_logicielles.html) | Bac+2 (front + API), Bac+5 (microservices, panne d'un service), client lourd (2-tiers, 3-tiers, mises à jour) |
| 02 | [Simulateur de commande](simulateur_commande_vin.html) | Boutique ↔ API ↔ fournisseur : requêtes, JSON, base de données, erreurs 409 |
| 03 | [Mobile & Docker](mobile_docker.html) | Appli Expo + API Node.js/Express (TypeScript) + Drizzle/SQLite pas à pas, JWT, conteneurs vs VM, docker compose |
| 04 | [CI/CD](cicd.html) | Pipeline complète interactive : lint, tests unitaires/intégration, Gitleaks, SAST, SCA, SonarQube, Docker, Trivy, SBOM, Cosign, GHCR, staging, Playwright E2E, ZAP, validation, prod, smoke tests, rollback |
| 05 | [Mise en ligne](mise_en_ligne.html) | Les 10 étapes pour publier un site sur un VPS (DNS, SSH, ufw, Docker, Nginx, HTTPS Let's Encrypt…) et le trajet d'une requête avec pannes |
| 06 | [Plan du campus](plan_campus.html) | Vue satellite / plan / schéma : cafétéria, food truck, resto U, Leclerc, parking limité |

## Structure

```
assets/css/po.css   design system commun
assets/js/po.js     navigation, moteur d'animation SVG (PO.Flow), terminaux animés
*.html              une page par démo
```

## Utilisation

Ouvrez `index.html` dans un navigateur, ou servez le dossier :

```bash
python3 -m http.server 8080
```

Puis ouvrez `http://localhost:8080`. Site publié sur GitHub Pages : <https://cocostee.github.io/portes-ouvertes/>

Les données, commandes et chiffres sont fictifs ou indicatifs (sauf mention contraire).
