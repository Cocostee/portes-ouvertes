/**
 * Page : Démo 13 · CI/CD
 * Tests, sécurité et déploiement automatiques
 */
(function () {
  'use strict';

PO.shell('cicd');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$, esc} = PO;

/* ---------------- Définition des étapes ---------------- */
const STAGES = [
  {n:'Déclencheur', jobs:['push']},
  {n:'Qualité', jobs:['install','lint','types']},
  {n:'Tests', jobs:['unit','integ']},
  {n:'Sécurité du code', jobs:['secrets','sast','sca']},
  {n:'Analyse', jobs:['sonar']},
  {n:'Build', jobs:['build','docker']},
  {n:'Sécurité de l\'image', jobs:['trivy','sbom','sign']},
  {n:'Publication', jobs:['push_img']},
  {n:'Préproduction', jobs:['staging','e2e','dast']},
  {n:'Validation', jobs:['approval']},
  {n:'Production', jobs:['prod','smoke','rollback']},
];
const J = {
 push:{ic:'⤴️', nm:'git push', sub:'main', d:.4, tool:'Git · GitHub', what:'Le développeur envoie son code sur GitHub. GitHub Actions détecte l\'événement et démarre la pipeline sur un serveur temporaire (runner).', why:'Rien n\'est fait « à la main » : chaque modification suit exactement le même chemin.', fail:'–',
   yaml:'on:\n  push:\n    branches: [main]\n  pull_request:', log:['Événement: push sur refs/heads/main','Runner ubuntu-24.04 alloué','Checkout du commit a3f9c21']},
 install:{ic:'📥', nm:'Install', sub:'npm ci', d:1.1, tool:'npm ci · cache', what:'Installe les dépendances exactement comme décrites dans package-lock.json, avec un cache pour aller plus vite.', why:'Même versions partout : « ça marche sur ma machine » n\'existe plus.', fail:'Lockfile désynchronisé ou paquet introuvable.',
   yaml:'- uses: actions/setup-node@v4\n  with: { node-version: 22, cache: npm }\n- run: npm ci', log:['Cache npm restauré (412 Mo)','added 1 184 packages in 9s']},
 lint:{ic:'🧹', nm:'Lint', sub:'ESLint · Prettier', d:.9, tool:'ESLint · Prettier', what:'Vérifie le style et repère les erreurs classiques (variable inutilisée, == au lieu de ===…).', why:'Un code homogène est plus facile à relire et à maintenir à plusieurs.', fail:'Une règle ESLint en erreur.',
   yaml:'- run: npm run lint', log:['eslint . --max-warnings 0','✔ 0 problème']},
 types:{ic:'🔤', nm:'Typecheck', sub:'tsc --noEmit', d:.9, tool:'TypeScript', what:'Vérifie les types : on ne passe pas un texte là où on attend un nombre.', why:'Toute une famille de bugs détectée avant même d\'exécuter le code.', fail:'Erreur de type.',
   yaml:'- run: npx tsc --noEmit', log:['tsc --noEmit','✔ aucune erreur de type']},
 unit:{ic:'🧪', nm:'Tests unitaires', sub:'Vitest · couverture', d:1.6, tool:'Vitest (ou Jest, PHPUnit)', what:'Teste chaque fonction isolément : calcul du total du panier, TVA, validation d\'un e-mail…', why:'Rapides (quelques secondes) : c\'est le premier filet de sécurité.', fail:'Un test échoue ou la couverture descend sous le seuil.',
   yaml:'- run: npm run test -- --coverage\n- uses: actions/upload-artifact@v4\n  with: { name: coverage, path: coverage/ }', log:['✓ panier.test.ts (14 tests)','✓ tva.test.ts (6 tests)','✓ auth.test.ts (9 tests)','Tests: 212 passed · couverture 86,4 %']},
 integ:{ic:'🔗', nm:'Tests d\'intégration', sub:'API + PostgreSQL', d:1.8, tool:'Vitest · Supertest · conteneur PostgreSQL', what:'Démarre une vraie base de données dans un conteneur et teste l\'API de bout en bout : POST /commandes enregistre bien en base.', why:'Vérifie que les morceaux fonctionnent ENSEMBLE, pas seulement séparément.', fail:'Une route renvoie une erreur ou une requête SQL casse.',
   yaml:'services:\n  postgres:\n    image: postgres:17\n    env: { POSTGRES_PASSWORD: test }\n    ports: ["5432:5432"]\nsteps:\n  - run: npm run test:integration', log:['Service postgres:17 démarré (healthy)','Migrations appliquées','✓ POST /commandes → 201','✓ GET /commandes/:id → 200','48 passed']},
 secrets:{ic:'🔑', nm:'Secrets', sub:'Gitleaks', d:.8, tool:'Gitleaks', what:'Fouille le code et l\'historique Git à la recherche de mots de passe, clés d\'API, jetons oubliés.', why:'Une clé publiée sur GitHub est trouvée par des robots en quelques minutes.', fail:'Un secret est détecté.',
   yaml:'- uses: gitleaks/gitleaks-action@v2   # épingler sur un SHA\n  env:\n    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}', log:['scanning 1 commit','no leaks found']},
 sast:{ic:'🔍', nm:'SAST', sub:'Semgrep · CodeQL', d:1.4, tool:'Semgrep · CodeQL', what:'Analyse statique de sécurité : lit le code pour repérer injections SQL, XSS, désérialisation dangereuse…', why:'Les failles du top 10 OWASP sont repérées avant la mise en ligne.', fail:'Une vulnérabilité de gravité haute est trouvée.',
   yaml:'- uses: github/codeql-action/init@v3\n  with: { languages: javascript-typescript }\n- uses: github/codeql-action/analyze@v3', log:['Semgrep: 1 214 règles · 0 bloquante','CodeQL: analyse terminée · 0 alerte haute']},
 sca:{ic:'📚', nm:'Dépendances', sub:'SCA · npm audit / Trivy fs', d:1.1, tool:'npm audit · Trivy fs · Dependabot', what:'Vérifie que les 1 184 bibliothèques utilisées n\'ont pas de vulnérabilités connues (CVE).', why:'90 % du code d\'une appli vient de bibliothèques écrites par d\'autres.', fail:'Une dépendance a une CVE haute ou critique corrigeable.',
   yaml:'- run: npm audit --audit-level=high\n- run: trivy fs --scanners vuln --severity HIGH,CRITICAL --exit-code 1 .', log:['npm audit: 0 vulnérabilité haute','trivy fs: 0 HIGH, 0 CRITICAL']},
 sonar:{ic:'📊', nm:'SonarQube', sub:'Quality Gate', d:1.5, tool:'SonarQube / SonarCloud', what:'Mesure la qualité : bugs, « code smells », duplications, couverture de tests, failles. Le « Quality Gate » décide si le code est acceptable.', why:'Empêche la dette technique de s\'accumuler, commit après commit.', fail:'Le Quality Gate est rouge (ex : couverture du nouveau code < 80 %).',
   yaml:'- uses: SonarSource/sonarqube-scan-action@v5\n  env:\n    SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}\n- uses: SonarSource/sonarqube-quality-gate-action@v1\n  timeout-minutes: 5', log:['Analyse de 342 fichiers','Couverture nouveau code : 86,4 %','Duplication : 1,2 %','Quality Gate: PASSED ✔']},
 build:{ic:'🏗️', nm:'Build appli', sub:'npm run build', d:1.2, tool:'Vite · tsc', what:'Compile et optimise l\'application (minification, découpage) pour la production.', why:'Le code exécuté en production n\'est pas celui qu\'on écrit : il est optimisé.', fail:'Erreur de compilation.',
   yaml:'- run: npm run build', log:['vite v6 building for production…','✓ 284 modules transformed','dist/ 412 kB (gzip 131 kB)']},
 docker:{ic:'🐳', nm:'Image Docker', sub:'buildx · multi-stage', d:1.7, tool:'Docker Buildx', what:'Construit l\'image Docker : une étape pour compiler, une étape finale légère qui ne contient que le nécessaire.', why:'La même image ira en préproduction ET en production : on teste exactement ce qu\'on livre.', fail:'Le Dockerfile ne se construit pas.',
   yaml:'- uses: docker/setup-buildx-action@v3\n- uses: docker/build-push-action@v6\n  with:\n    context: .\n    load: true\n    tags: ghcr.io/cesi/boutique:${{ github.sha }}\n    cache-from: type=gha\n    cache-to: type=gha,mode=max', log:['[build 1/2] FROM node:22-alpine AS build','[runtime 2/2] FROM gcr.io/distroless/nodejs22','=> exporting image sha256:9c1e…','Image: 148 Mo']},
 trivy:{ic:'🛡️', nm:'Scan Trivy', sub:'image · CRITICAL,HIGH', d:1.4, tool:'Trivy (Aqua Security)', what:'Scanne l\'image : paquets du système, bibliothèques, mauvaises configurations, secrets. Bloque si une faille critique ou haute est corrigeable.', why:'L\'image de base (Linux) peut contenir des failles même si notre code est parfait.', fail:'Une CVE CRITICAL ou HIGH avec un correctif disponible.',
   yaml:'- uses: aquasecurity/trivy-action@<SHA complet>  # jamais un tag !\n  with:\n    image-ref: ghcr.io/cesi/boutique:${{ github.sha }}\n    severity: CRITICAL,HIGH\n    ignore-unfixed: true\n    exit-code: 1', log:['Detected OS: debian 12.8','Total: 0 (HIGH: 0, CRITICAL: 0)']},
 sbom:{ic:'🧾', nm:'SBOM', sub:'CycloneDX', d:.8, tool:'Trivy · Syft', what:'Produit la « liste des ingrédients » de l\'image : chaque bibliothèque et sa version.', why:'Le jour où une nouvelle faille sort, on sait en une seconde quelles applis sont touchées.', fail:'–',
   yaml:'- run: trivy image --format cyclonedx -o sbom.json ghcr.io/cesi/boutique:${{ github.sha }}', log:['SBOM CycloneDX généré : 1 203 composants']},
 sign:{ic:'✍️', nm:'Signature', sub:'Cosign · OIDC', d:.8, tool:'Sigstore Cosign', what:'Signe l\'image numériquement, sans clé stockée (jeton OIDC temporaire de GitHub).', why:'Le serveur de production peut vérifier que l\'image vient bien de NOTRE pipeline.', fail:'–',
   yaml:'permissions:\n  id-token: write   # OIDC, pas de secret\n  packages: write\n- run: cosign sign --yes ghcr.io/cesi/boutique@${{ steps.build.outputs.digest }}', log:['Jeton OIDC obtenu','tlog entry created (Rekor)','✔ image signée']},
 push_img:{ic:'📦', nm:'Push registre', sub:'ghcr.io', d:1, tool:'GitHub Container Registry', what:'Envoie l\'image validée dans le registre, étiquetée avec le SHA du commit.', why:'Chaque version déployée est traçable jusqu\'au commit exact.', fail:'Registre inaccessible.',
   yaml:'- uses: docker/login-action@v3\n  with: { registry: ghcr.io, username: ${{ github.actor }}, password: ${{ secrets.GITHUB_TOKEN }} }\n- run: docker push ghcr.io/cesi/boutique:${{ github.sha }}', log:['pushing ghcr.io/cesi/boutique:a3f9c21','digest: sha256:9c1e4b… size: 2412']},
 staging:{ic:'🧪', nm:'Déploiement préprod', sub:'staging', d:1.3, tool:'SSH · docker compose / Kubernetes', what:'Installe la nouvelle image sur un serveur de préproduction identique à la production.', why:'On teste dans des conditions réelles, sans risque pour les vrais clients.', fail:'Le service ne démarre pas (healthcheck).',
   yaml:'environment: staging\nsteps:\n  - run: ssh deploy@staging "docker compose pull && docker compose up -d"', log:['Pull de l\'image sur staging','Container boutique Started','healthcheck /health → 200']},
 e2e:{ic:'🎭', nm:'Tests E2E', sub:'Playwright', d:2, tool:'Playwright', what:'Un robot ouvre un vrai navigateur (Chrome, Firefox, Safari) et joue un parcours client : ajouter au panier, payer, voir la confirmation.', why:'Teste l\'appli comme un utilisateur, de bout en bout.', fail:'Un parcours échoue (bouton introuvable, page en erreur…).',
   yaml:'- run: npx playwright install --with-deps\n- run: npx playwright test\n  env: { BASE_URL: https://staging.boutique.example }', log:['Running 18 tests using 3 workers','✓ [chromium] commande complète (4.1s)','✓ [firefox] connexion (2.3s)','✓ [webkit] panier (3.0s)','18 passed']},
 dast:{ic:'🕷️', nm:'DAST', sub:'OWASP ZAP', d:1.5, tool:'OWASP ZAP', what:'Attaque (gentiment) l\'appli en marche : en-têtes de sécurité, cookies, injections.', why:'Certaines failles n\'existent que quand l\'appli tourne.', fail:'Alerte de risque élevé.',
   yaml:'- uses: zaproxy/action-baseline@v0.14.0\n  with: { target: https://staging.boutique.example }', log:['ZAP baseline scan…','PASS: 64 · WARN: 2 · FAIL: 0']},
 approval:{ic:'🙋', nm:'Validation', sub:'chef de projet', d:0, tool:'GitHub Environments (reviewers)', what:'Pause : une personne habilitée valide la mise en production.', why:'On garde un humain dans la boucle pour décider QUAND livrer (pas un vendredi à 18h !).', fail:'Refus de la mise en production.',
   yaml:'deploy-prod:\n  needs: [e2e, dast]\n  environment:\n    name: production   # reviewers obligatoires\n    url: https://boutique.example', log:['En attente d\'une validation sur l\'environnement « production »']},
 prod:{ic:'🚀', nm:'Déploiement prod', sub:'progressif', d:1.6, tool:'Rolling update / blue-green', what:'Remplace les serveurs un par un (ou bascule d\'un environnement « bleu » à « vert ») : aucune coupure pour les clients.', why:'Zéro interruption de service, et une version précédente toujours prête.', fail:'Les nouveaux conteneurs ne démarrent pas.',
   yaml:'- run: cosign verify ghcr.io/cesi/boutique@$DIGEST ...\n- run: kubectl set image deploy/boutique app=ghcr.io/cesi/boutique@$DIGEST\n- run: kubectl rollout status deploy/boutique --timeout=120s', log:['Signature vérifiée ✔','rollout: 1/3 → 2/3 → 3/3 pods à jour','deployment "boutique" successfully rolled out']},
 smoke:{ic:'💨', nm:'Smoke tests', sub:'santé en prod', d:1, tool:'curl · Playwright (léger)', what:'Quelques vérifications rapides sur la vraie production : la page s\'affiche, l\'API répond, la base est joignable.', why:'Dernier contrôle : si ça échoue, on revient en arrière tout de suite.', fail:'La production ne répond pas correctement.',
   yaml:'- run: curl -fsS https://boutique.example/health\n- run: npx playwright test smoke/', log:['GET /health → 200 (38 ms)','GET /api/produits → 200','✓ 4 smoke tests']},
 rollback:{ic:'⏪', nm:'Rollback', sub:'retour arrière', d:1.1, tool:'kubectl rollout undo', what:'Remet automatiquement la version précédente en service.', why:'Une mauvaise version ne reste en ligne que quelques secondes.', fail:'–', hidden:true,
   yaml:'- if: failure()\n  run: kubectl rollout undo deploy/boutique', log:['kubectl rollout undo deploy/boutique','deployment "boutique" rolled back to revision 41','GET /health → 200 ✔ version précédente rétablie']},
};

/* ---------------- Scénarios ---------------- */
const SC = {
 ok:{ic:'✅', l:'Tout va bien', msg:'feat: ajout du panier'},
 unit:{ic:'🧪', l:'Bug dans le code', msg:'fix: calcul de la TVA', job:'unit',
   err:['FAIL src/tva.test.ts > calcule la TVA à 20 %','  AssertionError: expected 119.99 to be 120','  ❯ src/tva.ts:12  return prix * 1.2 - 0.01','Tests: 1 failed, 211 passed'],
   why:'Un test unitaire a trouvé une erreur de calcul dans la TVA.', fixtxt:'Le développeur corrige src/tva.ts (le « - 0.01 » en trop) et repousse.'},
 secret:{ic:'🔑', l:'Mot de passe oublié dans le code', msg:'chore: config paiement', job:'secrets',
   err:['Finding:     STRIPE_KEY = "sk_live_51H…"','Secret:      sk_live_51H…','RuleID:      stripe-access-token','File:        src/config/payment.ts:4','leaks found: 1'],
   why:'Gitleaks a trouvé une clé de paiement en clair dans le code.', fixtxt:'On retire la clé du code, on la RÉVOQUE (elle est compromise) et on la range dans les secrets GitHub : ${{ secrets.STRIPE_KEY }}.'},
 sca:{ic:'📚', l:'Bibliothèque vulnérable', msg:'feat: export CSV', job:'sca',
   err:['lodash  <4.17.21','Severity: high','Command Injection in lodash - CVE-2021-23337','fix available via `npm audit fix`','1 high severity vulnerability'],
   why:'Une dépendance (lodash 4.17.15) a une faille connue de gravité haute.', fixtxt:'On met à jour lodash en 4.17.21 (npm audit fix) et on repousse.'},
 sonar:{ic:'📊', l:'Qualité insuffisante', msg:'feat: module de fidélité', job:'sonar',
   err:['Quality Gate: FAILED ✗','  ✗ Couverture du nouveau code : 41,7 % (seuil 80 %)','  ✗ Duplication du nouveau code : 12,3 % (seuil 3 %)','  ✓ Fiabilité : A · Sécurité : A'],
   why:'Le nouveau code n\'est presque pas testé et contient beaucoup de copier-coller.', fixtxt:'On ajoute des tests et on factorise le code dupliqué.'},
 trivy:{ic:'🛡️', l:'Image Docker vulnérable', msg:'build: nouvelle image de base', job:'trivy',
   err:['ghcr.io/cesi/boutique:a3f9c21 (debian 12.4)','Total: 2 (HIGH: 1, CRITICAL: 1)','┌──────────┬────────────────┬──────────┬───────────┬───────────┐','│ Library  │ Vulnerability  │ Severity │ Installed │ Fixed     │','│ xz-utils │ CVE-2024-3094  │ CRITICAL │ 5.6.0-0.1 │ 5.4.5-0.3 │','│ openssl  │ CVE-2024-5535  │ HIGH     │ 3.0.11-1  │ 3.0.14-1  │','└──────────┴────────────────┴──────────┴───────────┴───────────┘','exit code 1'],
   why:'Trivy a trouvé dans l\'image la célèbre porte dérobée de xz-utils (CVE-2024-3094) : le code de l\'appli est sain, c\'est l\'image de base qui est piégée.', fixtxt:'On reconstruit sur une image de base à jour (ou distroless) : les paquets corrigés font disparaître les CVE.'},
 e2e:{ic:'🎭', l:'Parcours client cassé', msg:'style: nouveau bouton commander', job:'e2e',
   err:['✗ [chromium] commande complète','  Error: locator.click: Timeout 5000ms exceeded.','  waiting for getByRole(\'button\', { name: \'Commander\' })','  → le bouton s\'appelle maintenant « Valider »','17 passed, 1 failed · trace: test-results/trace.zip'],
   why:'Le bouton « Commander » a été renommé : un vrai client ne trouverait plus comment payer.', fixtxt:'On corrige le libellé (ou le test si le changement était voulu) et on repousse.'},
 smoke:{ic:'🔥', l:'Panne en production', msg:'perf: nouveau cache Redis', job:'smoke',
   err:['GET /health → 503 Service Unavailable','  redis: connection refused (REDIS_URL manquante en prod)','✗ smoke tests failed → déclenchement du rollback'],
   why:'La variable REDIS_URL n\'existe pas en production : l\'appli démarre mais ne répond plus.', fixtxt:'On ajoute REDIS_URL à la configuration de production et on relance.', rollback:true},
};

/* ---------------- Rendu ---------------- */
let scen = 'ok', running = false, fixed = false, state = {}, sel = null, t0 = 0, tick, approveResolve;
function renderScen(){
  $('#scen').innerHTML = Object.entries(SC).map(([k,s]) => `<button type="button" data-s="${k}" class="${k===scen?'on':''}" ${running?'disabled':''}>${s.ic} ${s.l}</button>`).join('');
}
$('#scen').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || running) return; scen = b.dataset.s; fixed = false; renderScen(); reset(); });
function renderPipe(){
  $('#pipe').innerHTML = STAGES.map((s,i) => `<div class="stg" id="stg${i}"><h4><span>${i+1}</span>${s.n}</h4>${s.jobs.map(id => { const j = J[id];
    return `<button type="button" class="job queued ${j.hidden?'hidden':''}" id="job-${id}" data-j="${id}"><span class="ic">${j.ic}</span><span class="nm"><b>${j.nm}</b><small>${j.sub}</small></span><span class="st"></span><span class="bar"></span></button>` +
      (id === 'approval' ? `<div class="approve" id="appr"><p>Préprod OK. On met en production ?</p><button type="button" class="btn btn-g btn-sm" id="yes">✓ Approuver</button><button type="button" class="btn btn-o btn-sm" id="no">✕ Refuser</button></div>` : ''); }).join('')}</div>`).join('');
}
$('#pipe').addEventListener('click', e => {
  if (e.target.id === 'yes' || e.target.id === 'no'){ approveResolve && approveResolve(e.target.id === 'yes'); return; }
  const b = e.target.closest('.job'); if (b) details(b.dataset.j);
});
function setJob(id, st){ state[id] = st; const el = $('#job-' + id); el.className = 'job ' + st + (sel === id ? ' sel' : '') + (J[id].hidden && st === 'queued' ? ' hidden' : ''); if (sel === id) details(id); }
function status(t, c){ const s = $('#status'); s.textContent = t; s.className = 'status ' + c; }
function logl(job, t, c=''){ const d = document.createElement('div'); d.className = c; d.innerHTML = (job ? `<span class="j">[${esc(J[job].nm)}]</span> ` : '') + esc(t); $('#logs').appendChild(d); $('#logs').scrollTop = 1e6; }
const failing = () => !fixed && SC[scen].job;

function details(id){
  sel = id; $$('.job').forEach(b => b.classList.toggle('sel', b.dataset.j === id));
  const j = J[id], s = SC[scen], st = state[id] || 'queued', isFail = st === 'ko' && s.job === id;
  const lab = {queued:'En attente', running:'En cours…', ok:'Réussi', ko:'Échec', skip:'Non exécuté', wait:'En attente de validation'}[st];
  $('#det').innerHTML = `<h3><span>${j.ic}</span>${esc(j.nm)}<span class="status ${st==='ok'?'ok':st==='ko'?'ko':st==='running'?'run':st==='wait'?'wait':''}" style="margin-left:auto">${lab}</span></h3>
    ${isFail ? `<div class="note ko"><b>Pourquoi ça bloque :</b> ${esc(s.why)}<br><b>Solution :</b> ${esc(s.fixtxt)}</div>` : ''}
    <dl><dt>Outil</dt><dd><span class="chip k">${esc(j.tool)}</span></dd><dt>Ce qu'il fait</dt><dd>${esc(j.what)}</dd><dt>Pourquoi</dt><dd>${esc(j.why)}</dd><dt>Bloque si</dt><dd>${esc(j.fail)}</dd></dl>
    <pre class="code">${esc(j.yaml)}</pre>`;
}
function reset(){
  clearInterval(tick); state = {}; renderPipe(); renderScen();
  Object.keys(J).forEach(id => state[id] = 'queued');
  $('#cmsg').textContent = SC[scen].msg; $('#timer').textContent = '00:00'; status('Prêt', '');
  $('#logs').innerHTML = '<span class="m">Cliquez sur « git push » pour lancer la pipeline.</span>';
  $('#fix').style.display = 'none'; $('#run').disabled = false;
  details(sel || 'push');
}

/* ---------------- Exécution ---------------- */
async function runJob(id){
  const j = J[id], el = $('#job-' + id); setJob(id, 'running');
  el.scrollIntoView({block:'nearest', inline:'center', behavior:'smooth'});
  const bar = el.querySelector('.bar'), d = j.d * 1000, lines = failing() === id && j.log.length > 1 ? j.log.slice(0, -1) : j.log;
  bar.animate([{width:'0%'},{width:'100%'}], {duration:d / PO.speed, fill:'forwards'});
  for (const l of lines){ await PO.sleep(d / lines.length); logl(id, l, 'm'); }
  if (failing() === id){
    for (const l of SC[scen].err){ await PO.sleep(160); logl(id, l, 'r'); }
    bar.getAnimations().forEach(a => a.cancel()); setJob(id, 'ko'); return false;
  }
  bar.getAnimations().forEach(a => a.cancel()); setJob(id, 'ok'); logl(id, '✔ terminé', 'g'); return true;
}
async function run(){
  running = true; renderScen(); $('#run').disabled = true; $('#fix').style.display = 'none';
  Object.keys(J).forEach(id => setJob(id, 'queued')); $('#logs').innerHTML = '';
  logl(null, `$ git commit -m "${SC[scen].msg}${fixed ? ' (correctif)' : ''}" && git push`, 'p');
  $('#csha').textContent = Math.random().toString(16).slice(2, 9);
  status('En cours', 'run'); t0 = performance.now();
  tick = setInterval(() => { const s = Math.floor((performance.now() - t0) / 1000 * 6 * PO.speed); $('#timer').textContent = String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0'); }, 250);
  let ok = true, failedAt = -1;
  for (let i = 0; i < STAGES.length && ok; i++){
    const jobs = STAGES[i].jobs.filter(id => !J[id].hidden);
    if (jobs[0] === 'approval'){
      setJob('approval', 'wait'); status('Validation', 'wait'); logl('approval', 'En attente d\'une validation humaine…', 'yy');
      $('#appr').classList.add('on'); $('#appr').scrollIntoView({block:'nearest', inline:'center', behavior:'smooth'});
      const yes = await new Promise(r => approveResolve = r); approveResolve = null; $('#appr').classList.remove('on');
      if (!yes){ setJob('approval', 'ko'); logl('approval', 'Mise en production refusée par Marc D.', 'r'); ok = false; failedAt = i; break; }
      setJob('approval', 'ok'); logl('approval', 'Approuvé par Marc D. (chef de projet)', 'g'); status('En cours', 'run');
      $('#stg' + i).classList.add('done'); continue;
    }
    if (i === 10){ // production : séquentiel
      for (const id of ['prod','smoke']){ if (!(await runJob(id))){ ok = false; break; } }
      if (!ok && SC[scen].rollback){
        logl(null, '⚠ Échec en production : retour arrière automatique', 'yy');
        $('#job-rollback').classList.remove('hidden'); await runJob('rollback');
      }
      if (!ok) failedAt = i;
    } else {
      const res = await Promise.all(jobs.map(runJob));
      if (res.includes(false)){ ok = false; failedAt = i; }
    }
    if (ok) $('#stg' + i).classList.add('done');
  }
  clearInterval(tick);
  if (!ok){
    Object.keys(J).forEach(id => { if (state[id] === 'queued' && !J[id].hidden) setJob(id, 'skip'); });
    const s = SC[scen];
    if (s.job){
      status(s.rollback ? 'Rollback' : 'Échec', 'ko'); logl(null, s.rollback ? '✗ Pipeline en échec · la production a été remise sur la version précédente' : '✗ Pipeline bloquée : rien n\'a été mis en ligne. Le développeur est prévenu.', 'r');
      details(s.job); $('#fix').style.display = '';
    } else { status('Annulée', 'ko'); logl(null, 'Pipeline arrêtée : la production n\'a pas changé.', 'yy'); }
  } else {
    status('Réussi', 'ok'); logl(null, '✔ Nouvelle version en ligne sur https://boutique.example', 'g');
  }
  running = false; renderScen(); $('#run').disabled = false;
}
$('#run').addEventListener('click', () => { if (!running) run(); });
$('#fix').addEventListener('click', () => { if (running) return; fixed = true; logl(null, '# ' + SC[scen].fixtxt, 'yy'); setTimeout(run, 400); });

/* ---------------- YAML complet ---------------- */
const Y = `<span class="c"># .github/workflows/ci-cd.yml : version pédagogique simplifiée</span>
<span class="k">name</span>: CI/CD boutique
<span class="k">on</span>:
  <span class="k">push</span>: { branches: [main] }
  <span class="k">pull_request</span>:

<span class="k">permissions</span>:            <span class="c"># le minimum par défaut</span>
  contents: read

<span class="k">jobs</span>:
  <span class="f">quality</span>:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683  <span class="c"># v4.2.2, épinglé par SHA</span>
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit

  <span class="f">tests</span>:
    needs: quality
    runs-on: ubuntu-24.04
    services:
      postgres: { image: postgres:17, env: { POSTGRES_PASSWORD: test }, ports: ["5432:5432"] }
    steps:
      - run: npm run test -- --coverage       <span class="c"># unitaires (Vitest)</span>
      - run: npm run test:integration         <span class="c"># intégration (API + BDD)</span>

  <span class="f">security</span>:
    needs: quality
    steps:
      - uses: gitleaks/gitleaks-action@v2     <span class="c"># secrets</span>
      - uses: github/codeql-action/analyze@v3 <span class="c"># SAST</span>
      - run: trivy fs --severity HIGH,CRITICAL --exit-code 1 .   <span class="c"># SCA</span>

  <span class="f">sonar</span>:
    needs: [tests, security]
    steps:
      - uses: SonarSource/sonarqube-scan-action@v5
        env: { SONAR_TOKEN: \${{ secrets.SONAR_TOKEN }} }
      - uses: SonarSource/sonarqube-quality-gate-action@v1

  <span class="f">image</span>:
    needs: sonar
    permissions: { contents: read, packages: write, id-token: write }
    steps:
      - run: npm run build
      - uses: docker/build-push-action@v6
        with: { load: true, tags: ghcr.io/cesi/boutique:\${{ github.sha }} }
      - uses: aquasecurity/trivy-action@&lt;SHA-complet-vérifié&gt;   <span class="c"># jamais @v0 / @master</span>
        with:
          image-ref: ghcr.io/cesi/boutique:\${{ github.sha }}
          severity: CRITICAL,HIGH
          ignore-unfixed: true
          exit-code: 1
      - run: trivy image --format cyclonedx -o sbom.json ghcr.io/cesi/boutique:\${{ github.sha }}
      - run: docker push ghcr.io/cesi/boutique:\${{ github.sha }}
      - run: cosign sign --yes ghcr.io/cesi/boutique@\${{ steps.build.outputs.digest }}

  <span class="f">staging</span>:
    needs: image
    environment: staging
    steps:
      - run: ssh deploy@staging "docker compose pull && docker compose up -d"
      - run: npx playwright test                       <span class="c"># E2E</span>
      - uses: zaproxy/action-baseline@v0.14.0          <span class="c"># DAST</span>

  <span class="f">production</span>:
    needs: staging
    environment: production                            <span class="c"># validation humaine obligatoire</span>
    steps:
      - run: cosign verify ghcr.io/cesi/boutique@$DIGEST --certificate-identity-regexp ...
      - run: kubectl set image deploy/boutique app=ghcr.io/cesi/boutique@$DIGEST
      - run: kubectl rollout status deploy/boutique --timeout=120s
      - run: curl -fsS https://boutique.example/health  <span class="c"># smoke test</span>
      - if: failure()
        run: kubectl rollout undo deploy/boutique       <span class="c"># rollback</span>`;
$('#yaml').innerHTML = Y;

renderScen(); reset();
})();
