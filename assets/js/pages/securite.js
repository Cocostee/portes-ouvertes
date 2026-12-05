/**
 * Page : Démo 09 · Sécurité
 * Injection SQL, XSS et Top 10 OWASP
 */
(function () {
  'use strict';

PO.shell('secu');
const {$, $$, esc} = PO;

/* ================= 1. Injection SQL ================= */
let db = null, sqlMode = 'bad', busy = false;
const USERS = [[1,'admin@cave.fr','S3cr3t!Cave','admin'],[2,'lea@mail.fr','vin2026','client'],[3,'tom@mail.fr','Bordeaux33','client'],[4,'ines@mail.fr','rose&blanc','client']];
const PRE = [
  ['✅ Bons identifiants', 'lea@mail.fr', 'vin2026'],
  ['❌ Mauvais mot de passe', 'lea@mail.fr', 'chardonnay'],
  ['💉 \' OR 1=1 --', "' OR 1=1 --", 'peu importe', 1],
  ['💉 admin\' --', "admin@cave.fr' --", '', 1],
  ['💉 Voler la table', "' UNION SELECT * FROM utilisateur --", '', 1],
];
$('#sqlPre').innerHTML = PRE.map((p, i) => `<button type="button" data-i="${i}" class="${p[3] ? 'atk' : ''}">${esc(p[0])}</button>`).join('');
$('#sqlPre').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const p = PRE[+b.dataset.i]; $('#em').value = p[1]; $('#pw').value = p[2]; preview(); });
const CODE_BAD = [
  '<span class="c">// routes/auth.ts — ❌ VULNÉRABLE</span>',
  '<span class="k">app</span>.post(<span class="s">\'/login\'</span>, (req, res) => {',
  '  <span class="k">const</span> { email, mdp } = req.body;',
  '<span class="hl">  <span class="k">const</span> sql = <span class="s">`SELECT * FROM utilisateur</span>',
  '<span class="s">    WHERE email = \'${email}\' AND mdp = \'${mdp}\'`</span>;</span>',
  '  <span class="k">const</span> user = db.prepare(sql).get();   <span class="c">// on colle le texte tel quel !</span>',
  '  user ? res.json(user) : res.status(<span class="n">401</span>).end();',
  '});'];
const CODE_GOOD = [
  '<span class="c">// routes/auth.ts — ✅ SÉCURISÉ (requête préparée)</span>',
  '<span class="k">app</span>.post(<span class="s">\'/login\'</span>, (req, res) => {',
  '  <span class="k">const</span> { email, mdp } = req.body;',
  '<span class="hl">  <span class="k">const</span> sql = <span class="s">\'SELECT * FROM utilisateur WHERE email = ?\'</span>;',
  '  <span class="k">const</span> user = db.prepare(sql).get(email);   <span class="c">// valeur envoyée à part</span></span>',
  '  <span class="k">if</span> (!user || !argon2.verify(user.hash, mdp)) <span class="k">return</span> res.status(<span class="n">401</span>).end();',
  '  res.json({ id: user.id, role: user.role });',
  '});'];
function setSqlMode(m){
  sqlMode = m; $$('#sqlMode button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('#srvCode').innerHTML = (m === 'bad' ? CODE_BAD : CODE_GOOD).join('\n'); $('#srvCode').classList.toggle('safe', m === 'good');
  $('#sqlTag').textContent = m === 'bad' ? 'texte collé' : 'requête préparée'; $('#sqlTag').style.background = m === 'bad' ? 'var(--ko)' : 'var(--ok)';
  preview();
}
$('#sqlMode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSqlMode(b.dataset.m); });
// construit la requête et repère : texte saisi, partie neutralisée par un commentaire
function buildBad(e, p){
  const parts = [['SELECT * FROM utilisateur WHERE email = \'', 0], [e, 1], ['\' AND mdp = \'', 0], [p, 1], ['\'', 0]];
  let sql = '', marks = [];
  for (const [t, u] of parts){ for (const ch of t){ marks.push(u); sql += ch; } }
  // où commence le commentaire « -- » (hors chaînes) ?
  let inStr = false, cut = -1;
  for (let i = 0; i < sql.length; i++){ const c = sql[i]; if (c === '\'') inStr = !inStr; else if (!inStr && c === '-' && sql[i+1] === '-'){ cut = i; break; } }
  // saisie qui « sort » de la chaîne = code injecté
  inStr = false; const out = [];
  for (let i = 0; i < sql.length; i++){ const c = sql[i]; let cls = marks[i] ? (inStr && c !== '\'' ? 'u' : 'x') : '';
    if (cut >= 0 && i >= cut) cls = 'cm'; if (c === '\'') inStr = !inStr; out.push([c, cls]); }
  let html = '', cur = null, buf = '';
  for (const [c, cls] of out){ if (cls !== cur){ if (buf) html += cur ? `<span class="${cur}">${esc(buf)}</span>` : esc(buf); buf = ''; cur = cls; } buf += c; }
  if (buf) html += cur ? `<span class="${cur}">${esc(buf)}</span>` : esc(buf);
  return {sql, html, injected: out.some(o => o[1] === 'x')};
}
function preview(){
  const e = $('#em').value, p = $('#pw').value;
  if (sqlMode === 'bad'){ const b = buildBad(e, p); $('#sqlq').innerHTML = b.html; $('#params').innerHTML = b.injected ? '<span style="color:var(--ko);font-weight:700">⚠ Du texte saisi est sorti des guillemets : il est devenu du code SQL !</span>' : 'En jaune : le texte saisi par l\'utilisateur.'; }
  else { $('#sqlq').innerHTML = 'SELECT * FROM utilisateur WHERE email = <span class="ph">?</span>'; $('#params').innerHTML = `Paramètre envoyé <b>à part</b> : <span class="mono">[${esc(JSON.stringify(e))}]</span> → traité comme du texte, jamais comme du code.`; }
  $('#rows').innerHTML = '';
}
async function travel(from, to, label, color){
  const strip = $('#strip'), pk = $('#pkt'), a = $(from), b = $(to), r = strip.getBoundingClientRect();
  const x1 = a.getBoundingClientRect().left + a.offsetWidth/2 - r.left, x2 = b.getBoundingClientRect().left + b.offsetWidth/2 - r.left;
  pk.textContent = label; pk.style.background = color;
  await pk.animate([{left:x1+'px', opacity:1},{left:x2+'px', opacity:1}], {duration:650/PO.speed, easing:'ease-in-out', fill:'forwards'}).finished;
  b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 350);
}
function verdict(cls, html){ const v = $('#verd'); v.className = 'verdict ' + cls; v.innerHTML = html; void v.offsetWidth; v.classList.add('pop'); }
async function login(){
  if (busy) return; if (!db){ verdict('warn', 'Le moteur SQL n\'est pas chargé (connexion internet nécessaire).'); return; }
  busy = true; $('#go').disabled = true;
  const e = $('#em').value, p = $('#pw').value; preview();
  await travel('#n0', '#n1', 'POST /login', '#111');
  await travel('#n1', '#n2', sqlMode === 'bad' ? 'SQL collé' : 'SQL + paramètre', sqlMode === 'bad' ? '#e0393e' : '#17914f');
  let rows = [], err = null;
  try {
    if (sqlMode === 'bad'){ const st = db.prepare(buildBad(e, p).sql); while (st.step()) rows.push(st.getAsObject()); st.free(); }
    else { const st = db.prepare('SELECT * FROM utilisateur WHERE email = ?'); st.bind([e]); while (st.step()) rows.push(st.getAsObject()); st.free(); rows = rows.filter(r => r.mdp === p); /* (démo : en vrai argon2.verify sur l'empreinte) */ }
  } catch (x){ err = x.message; }
  await travel('#n2', '#n0', err ? 'erreur' : rows.length + ' ligne(s)', err ? '#ef8a00' : rows.length ? '#2f6fde' : '#6a6f78');
  $('#pkt').animate([{opacity:1},{opacity:0}], {duration:300, fill:'forwards'});
  if (err) verdict('warn', `⚠️ Erreur SQL : <span class="mono">${esc(err)}</span><br><span style="font-weight:500">Afficher l'erreur brute aide le pirate à comprendre la requête (risque A10 de l'OWASP).</span>`);
  else if (!rows.length){ const blocked = sqlMode === 'good' && /'/.test(e + p);
    verdict(blocked ? 'good' : '', blocked ? '🛡️ Attaque bloquée : aucun compte n\'a pour e-mail <span class="mono">' + esc(e) + '</span>. Le texte saisi est resté du texte.' : '🔒 Identifiants incorrects.'); }
  else {
    const u = rows[0], real = USERS.find(x => x[1] === e && x[2] === p);
    if (real && rows.length === 1) verdict('good', `✅ Connexion normale : bienvenue <b>${esc(u.email)}</b> (rôle : ${esc(u.role)}).`);
    else if (rows.length > 1 && /UNION/i.test(e)) verdict('bad', `💥 Fuite de données : la base a renvoyé <b>toute la table</b>, mots de passe compris !`);
    else verdict('bad', `💥 Injection réussie : connecté en tant que <b>${esc(u.email)}</b> (rôle : <b>${esc(u.role)}</b>) <b>sans connaître son mot de passe</b> !`);
    if (rows.length){
      const cols = Object.keys(rows[0]);
      $('#rows').innerHTML = `<table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map(r => `<tr class="${real && rows.length === 1 ? '' : 'leak'}">${cols.map(c => `<td>${esc(r[c])}</td>`).join('')}</tr>`).join('')}</table>`;
    }
  }
  busy = false; $('#go').disabled = false;
}
$('#go').addEventListener('click', login);
['#em', '#pw'].forEach(s => { $(s).addEventListener('input', preview); $(s).addEventListener('keydown', e => { if (e.key === 'Enter') login(); }); });
setSqlMode('bad');
if (window.initSqlJs) initSqlJs({locateFile: f => 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.17.0/' + f}).then(SQL => {
  db = new SQL.Database();
  db.run('CREATE TABLE utilisateur (id INTEGER PRIMARY KEY, email TEXT, mdp TEXT, role TEXT)');
  const st = db.prepare('INSERT INTO utilisateur VALUES (?,?,?,?)'); USERS.forEach(u => st.run(u)); st.free();
}).catch(() => verdict('warn', 'Impossible de charger le moteur SQL (connexion internet nécessaire).'));
else verdict('warn', 'Impossible de charger le moteur SQL (connexion internet nécessaire).');

/* ================= 2. XSS ================= */
let xMode = 'bad';
const XPRE = [
  ['😊 Commentaire normal', 'Super dégustation samedi, merci !'],
  ['✏️ Un peu de gras', 'Le <b>Pommard</b> était top !'],
  ['💉 Vol de cookie', '<img src=x onerror="document.body.insertAdjacentHTML(\'afterbegin\',\'<div class=hack>🍪 Cookie volé : session=8f3a2c91e7… → envoyé à pirate.example</div>\');document.body.classList.add(\'pwned\')">', 1],
  ['💉 Fausse promo', '<a href="#" class="promo">🎁 -90 % sur tout ! Entrez votre carte bancaire ici</a>', 1],
];
let comments = [['Marc', 'Accueil très sympa, je recommande 🍷'], ['Sofia', 'Le rosé de Provence est parfait pour l\'été.']];
$('#xPre').innerHTML = XPRE.map((p, i) => `<button type="button" data-i="${i}" class="${p[2] ? 'atk' : ''}">${esc(p[0])}</button>`).join('');
$('#xPre').addEventListener('click', e => { const b = e.target.closest('button'); if (b) $('#cm').value = XPRE[+b.dataset.i][1]; });
const XCODE = {
  bad:`<span class="c">// ❌ le texte est inséré comme du HTML</span>
div.<span class="k" style="background:rgba(224,57,62,.3)">innerHTML</span> = commentaire.texte;`,
  good:`<span class="c">// ✅ le texte reste du texte</span>
div.<span class="g" style="color:#56d364;background:rgba(23,145,79,.25)">textContent</span> = commentaire.texte;
<span class="c">// + en-tête Content-Security-Policy côté serveur</span>`};
function renderGB(flash){
  const body = comments.map(([n, t], i) => `<div class="c${flash && i === comments.length - 1 ? ' new' : ''}"><b>${esc(n)}</b><p>${xMode === 'bad' ? t : esc(t)}</p></div>`).join('');
  $('#gb').srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{font:14px/1.5 Arial,sans-serif;margin:0;padding:14px;color:#111;transition:background .4s}
    h1{font:800 18px Arial;margin:0 0 10px} .c{border:1px solid #e6e6e6;padding:8px 12px;margin-bottom:8px}
    .c b{font-size:12px;color:#5d626b} .c p{margin:2px 0 0} .new{animation:n 1s} @keyframes n{from{background:#fff7b0}}
    .hack{background:#e0393e;color:#fff;font-weight:800;padding:12px;margin:-14px -14px 12px;animation:h .6s} @keyframes h{from{transform:translateY(-40px)}}
    .pwned{background:#fde8e8} .promo{display:inline-block;background:#e0393e;color:#fff;font-weight:800;padding:10px 14px;font-size:16px;text-decoration:none}
  </style></head><body><h1>💬 Livre d'or de la cave</h1>${body}</body></html>`;
}
function setXMode(m){
  xMode = m; $$('#xMode button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('#xCode').innerHTML = XCODE[m]; $('#xCode').style.setProperty('--x', 1);
  $('#xTag').textContent = m === 'bad' ? 'vulnérable' : 'sécurisé'; $('#xTag').style.background = m === 'bad' ? 'var(--ko)' : 'var(--ok)';
  renderGB(false);
  const atk = comments.some(c => /<\w/.test(c[1]));
  $('#xN').textContent = m === 'bad' ? (atk ? '💥' : '🛡️') : '✅';
  $('#xT').textContent = m === 'bad' ? (atk ? 'Le code du pirate s\'exécute chez chaque visiteur qui ouvre la page !' : 'Ce cadre est isolé (sandbox) : le code injecté ne peut rien faire en dehors.') : 'Le même commentaire s\'affiche comme du texte brut : les balises sont visibles mais inoffensives.';
}
$('#xMode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setXMode(b.dataset.m); });
$('#post').addEventListener('click', () => { const t = $('#cm').value.trim(); if (!t){ $('#cm').classList.add('shake'); setTimeout(() => $('#cm').classList.remove('shake'), 400); return; }
  comments.push(['Vous', t]); setXMode(xMode); renderGB(true); });
$('#xReset').addEventListener('click', () => { comments = comments.slice(0, 2); setXMode(xMode); });
setXMode('bad');

/* ================= 3. Mots de passe ================= */
const COMMON = ['123456','azerty','password','motdepasse','123456789','qwerty','soleil','12345678','000000','loulou','doudou','marseille','chocolat','bonjour','111111','iloveyou','admin','azertyuiop','football','nicolas'];
function human(sec){
  if (sec < 1) return 'instantané';
  if (sec > 31557600 * 1.4e10) return 'plus que l\'âge de l\'Univers 🌌';
  const U = [['an', 'ans', 31557600], ['jour', 'jours', 86400], ['heure', 'heures', 3600], ['minute', 'minutes', 60], ['seconde', 'secondes', 1]];
  for (const [one, many, s] of U) if (sec >= s){
    const v = sec / s, de = (one === 'an' || one === 'heure') ? 'd\'' + many : 'de ' + many;
    if (v >= 1e9) return Math.round(v / 1e9).toLocaleString('fr-FR') + ' milliards ' + de;
    if (v >= 1e6) return Math.round(v / 1e6).toLocaleString('fr-FR') + ' millions ' + de;
    const r = Math.round(v); return r.toLocaleString('fr-FR') + ' ' + (r > 1 ? many : one);
  }
}
let salt = '';
const newSalt = () => { const a = new Uint8Array(8); crypto.getRandomValues(a); salt = [...a].map(x => x.toString(16).padStart(2, '0')).join(''); };
async function sha(t){
  if (crypto.subtle){ const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  let h = 0x811c9dc5, out = ''; for (let k = 0; k < 8; k++){ for (const c of t + k){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } out += (h >>> 0).toString(16).padStart(8, '0'); } return out;
}
let hashTok = 0;
async function updatePw(){
  const p = $('#pwd').value, tok = ++hashTok;
  let cs = 0; if (/[a-z]/.test(p)) cs += 26; if (/[A-Z]/.test(p)) cs += 26; if (/\d/.test(p)) cs += 10; if (/[^a-zA-Z0-9]/.test(p)) cs += 33;
  const common = COMMON.includes(p.toLowerCase()), bits = p ? Math.log2(Math.max(cs, 1)) * p.length : 0, combos = Math.pow(Math.max(cs, 1), p.length);
  const score = common ? 4 : Math.min(100, bits / 80 * 100), col = score < 35 ? 'var(--ko)' : score < 65 ? 'var(--warn)' : 'var(--ok)';
  $('#mtr').style.width = (p ? Math.max(score, 4) : 0) + '%'; $('#mtr').style.background = col;
  $('#mtrT').innerHTML = !p ? '—' : common ? '<b style="color:var(--ko)">Dans la liste des mots de passe les plus utilisés !</b>' : score < 35 ? '<b style="color:var(--ko)">Faible</b>' : score < 65 ? '<b style="color:var(--warn)">Moyen</b>' : '<b style="color:var(--ok)">Solide</b>';
  $('#mtrI').textContent = p ? `${p.length} car. · ${cs} symboles possibles · ${Math.round(bits)} bits` : '';
  $('#tMd5').textContent = !p ? '—' : common ? 'instantané (testé en premier)' : human(combos / 2 / 1e11);
  $('#tArg').textContent = !p ? '—' : common ? 'quelques secondes (testé en premier)' : human(combos / 2 / 1e3);
  const h = await sha(salt + p); if (tok !== hashTok) return;
  const el = $('#hash');
  const draw = s => el.innerHTML = `<span class="k">mdp : </span><span style="color:#ff7b72;text-decoration:line-through">${esc(p) || '∅'}</span> <span class="k">← jamais stocké</span>\n<br><span class="k">sel : </span><span class="s">${salt}</span>\n<br><span class="k">empreinte : </span><span class="h">${s}</span>`;
  if (PO.reduce){ draw(h); return; }
  const hex = '0123456789abcdef';
  for (let f = 0; f <= 12; f++){ if (tok !== hashTok) return; draw([...h].map((c, i) => i < f / 12 * h.length ? c : hex[Math.random() * 16 | 0]).join('')); await new Promise(r => setTimeout(r, 30)); }
}
$('#pwd').addEventListener('input', updatePw);
$('#salt').addEventListener('click', () => { newSalt(); updatePw(); });
newSalt(); updatePw();

/* ================= 4. OWASP Top 10 2025 ================= */
const OW = [
  ['A01', 'Contrôle d\'accès défaillant', 'Changer /commandes/42 en /commandes/43 dans l\'URL… et voir la commande d\'un autre client.', 'Vérifier côté serveur que la ressource appartient bien à l\'utilisateur connecté.', 0, 'Avril 2026 : une faille de contrôle d\'accès sur le site France Titres (ANTS) a exposé des données d\'usagers. <i>Source : presse française</i>'],
  ['A02', 'Mauvaise configuration', 'Le mode debug est resté activé en production, ou le compte admin a gardé son mot de passe par défaut.', 'Configurations durcies et identiques partout, vérifiées automatiquement en CI/CD.', 0, 'Mai 2026 : Nextcloud avait laissé une base ElasticSearch ouverte sur Internet : 367 000 documents (contrats, données salariés). <i>Source : Cybernews</i>'],
  ['A03', 'Chaîne d\'approvisionnement', 'Une dépendance npm piratée glisse du code malveillant dans l\'appli (comme l\'outil Trivy compromis en mars 2026, voir la démo CI/CD).', 'Fichier de verrouillage, scan des dépendances, versions épinglées, signatures.', 0, 'Printemps 2026 : la librairie npm Axios, téléchargée des millions de fois par semaine, est piratée par un groupe lié à la Corée du Nord. <i>Source : presse sécurité</i>'],
  ['A04', 'Défaillances cryptographiques', 'Mots de passe stockés en clair ou en MD5, site sans HTTPS.', 'HTTPS partout, Argon2id pour les mots de passe.', 3, 'Janvier 2026 : une base ouverte contenant environ 3 milliards d\'e-mails avec leurs mots de passe en clair est découverte. <i>Source : UpGuard</i>'],
  ['A05', 'Injection', 'SQL : « \' OR 1=1 -- » pour se connecter sans mot de passe. XSS : du code glissé dans un commentaire.', 'Requêtes préparées, échappement à l\'affichage, Content-Security-Policy.', 1, 'Février 2026 : injection SQL dans LibreNMS, un outil de supervision réseau très utilisé (CVE-2026-26988). <i>Source : NVD</i>'],
  ['A06', 'Conception non sécurisée', 'Le « mot de passe oublié » permet un nombre illimité d\'essais de code.', 'Penser aux attaques dès la conception (modélisation des menaces, voir la démo UML).', 0, 'Novembre 2026 : dans Keycloak, un défaut de logique du « mot de passe oublié » permettait de changer le mot de passe de quelqu\'un en connaissant juste son identifiant (CVE-2026-18963). <i>Source : Safe Security</i>'],
  ['A07', 'Authentification défaillante', 'Pas de limite de tentatives, sessions qui n\'expirent jamais, pas de double authentification.', 'Limitation des essais, 2FA / passkeys, sessions courtes.', 0, 'Juin 2026 : Chick-fil-A, des comptes clients piratés par « credential stuffing », avec des mots de passe réutilisés venant d\'autres fuites. <i>Source : eSecurity Planet</i>'],
  ['A08', 'Intégrité du logiciel et des données', 'Une mise à jour téléchargée sans vérifier sa signature.', 'Signer les livrables, protéger la pipeline CI/CD.', 0, 'Mai 2026 : 42 paquets TanStack piégés, publiés via GitHub Actions avec une preuve de provenance pourtant valide. <i>Source : presse sécurité</i>'],
  ['A09', 'Journalisation et alertes', 'Un pirate tente 10 000 mots de passe la nuit… et personne n\'est prévenu.', 'Logs centralisés et alertes automatiques sur les comportements suspects.', 0, 'Septembre 2026 : au Danemark, un ancien compte protégé par « 123456 » a servi 21 jours à fouiller le registre de population (8,8 millions de personnes). Découvert seulement grâce à une facture anormale de 14 millions de recherches. <i>Source : Malwarebytes</i>'],
  ['A10', 'Conditions exceptionnelles mal gérées', 'Une erreur affiche la requête SQL complète à l\'utilisateur, ou un bug laisse passer sans vérifier (« fail open »).', 'Messages d\'erreur génériques, et en cas de doute : on refuse.', 0, 'Février 2026 : le serveur web Caddy ignorait une erreur. Si le certificat d\'autorité manquait, la vérification des clients était tout simplement sautée (CVE-2026-27586). <i>Source : NVD</i>'],
];
const SEEN = {1:'Démo 1 et 2', 3:'Démo 3'};
$('#ow').innerHTML = OW.map(([c, t, ex, fix, s, real]) => `<button type="button" aria-expanded="false"><span class="c">${c}:2025</span><b>${t}</b>${s ? `<span class="seen">vu ici · ${SEEN[s]}</span>` : ''}<span class="more"><span class="h">💥 Exemple</span>${ex}<span class="h">🛡️ Parade</span>${fix}<span class="h">📰 Cas réel 2026</span><span class="real">${real}</span></span></button>`).join('');
$('#ow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const o = !b.classList.contains('open'); b.classList.toggle('open', o); b.setAttribute('aria-expanded', o); });
})();
