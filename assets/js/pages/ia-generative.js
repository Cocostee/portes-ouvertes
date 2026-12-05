/**
 * Page : IA générative
 * 1. Génération mot à mot : probabilités et température.
 * 2. Ingrédients d'un bon prompt et effet sur la réponse.
 * 3. Relecture critique : trouver l'erreur dans du code généré.
 */
(function () {
  'use strict';

PO.shell('ia');
const {$, $$, esc} = PO;

/* =====================================================================
   1. UN MOT APRÈS L'AUTRE
   Un tout petit « modèle de langage » : pour chaque mot, les mots suivants possibles
   et leur poids. Une vraie IA fait la même chose avec des milliards de paramètres.
   ===================================================================== */
const END = ['.', 1];
const MODEL = {
  'développeur': [['écrit', 45], ['corrige', 25], ['teste', 15], ['mange', 10], ['danse', 5]],
  'écrit': [['du', 50], ['une', 30], ['des', 20]],
  'corrige': [['un', 60], ['le', 40]],
  'teste': [['son', 70], ['une', 30]],
  'mange': [['une', 55], ['du', 45]],
  'danse': [['la', 100]],
  'du': [['code', 80], ['texte', 14], ['fromage', 6]],
  'une': [['fonction', 55], ['application', 33], ['chanson', 12]],
  'des': [['tests', 60], ['bugs', 30], ['poèmes', 10]],
  'un': [['bug', 85], ['poème', 15]],
  'le': [['code', 70], ['bug', 30]],
  'son': [['code', 60], ['application', 40]],
  'la': [['salsa', 70], ['fonction', 30]],
};
const START = ['Le', 'développeur'];
let words = [...START], picks = [], genTok = 0;

/** Probabilités ajustées par la température (T = 0 : toujours le plus probable). */
function probs(word) {
  const cand = MODEL[word] || [END];
  const T = +$('#temp').value;
  const base = cand.map(([, w]) => w / cand.reduce((s, [, x]) => s + x, 0));
  if (T < 0.05) { const m = Math.max(...base); return cand.map(([t], i) => [t, base[i] === m ? 1 : 0, base[i]]); }
  const adj = base.map((p) => Math.pow(p, 1 / T));
  const sum = adj.reduce((a, b) => a + b, 0);
  return cand.map(([t], i) => [t, adj[i] / sum, base[i]]);
}
const pct = (p) => Math.round(p * 100) + ' %';

function renderGen() {
  const last = words[words.length - 1];
  const done = last === '.';
  $('#sent').innerHTML = words.map((w, i) => {
    const pk = w === '.' ? null : picks[i - START.length];
    const rare = pk && pk.base < 0.15;
    return `<span class="w ${i < START.length ? 'st' : ''} ${rare ? 'rare' : ''}" ${pk ? `title="probabilité : ${pct(pk.base)}"` : ''}>${esc(w)}${pk ? `<small>${pct(pk.base)}</small>` : ''}</span>`;
  }).join('') + (done ? '' : '<span class="w cur">?</span>');
  $('#probs').innerHTML = done
    ? '<p class="muted">Phrase terminée.</p>'
    : `<p class="muted small">Mots suivants possibles après « ${esc(last)} » :</p>` + probs(last).map(([t, p]) =>
      `<button type="button" class="pb" data-w="${esc(t)}"><span class="t">${esc(t)}</span><span class="bar"><i style="width:${Math.max(1, p * 100)}%"></i></span><span class="v">${pct(p)}</span></button>`).join('');
  if (done) {
    const rare = picks.filter((p) => p.base < 0.15);
    $('#genT').innerHTML = rare.length
      ? `Phrase grammaticalement parfaite… mais « ${rare.map((p) => esc(p.w)).join(' », « ')} » était peu probable. Avec une température élevée, l'IA produit des phrases fluides et fausses : c'est le même mécanisme que les <b>hallucinations</b>.`
      : 'Phrase plausible : l\'IA a suivi les mots les plus probables. Elle ne « sait » rien du monde, elle prédit ce qui ressemble le plus à ce qu\'elle a lu.';
  }
}
function choose(w) {
  const last = words[words.length - 1];
  const p = probs(last).find(([t]) => t === w);
  picks.push({ w, base: p ? p[2] : 1 });
  words.push(w);
  renderGen();
}
function sample() {
  const ps = probs(words[words.length - 1]);
  let r = Math.random();
  for (const [t, p] of ps) { r -= p; if (r <= 0) return t; }
  return ps[ps.length - 1][0];
}
$('#probs').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) { genTok++; choose(b.dataset.w); } });
$('#genAuto').addEventListener('click', async () => {
  if (words[words.length - 1] === '.') { words = [...START]; picks = []; renderGen(); }
  const tok = ++genTok;
  while (tok === genTok && words[words.length - 1] !== '.') {
    await PO.sleep(650);
    if (tok !== genTok) return;
    choose(sample());
  }
});
$('#genReset').addEventListener('click', () => { genTok++; words = [...START]; picks = []; renderGen(); });
$('#temp').addEventListener('input', () => { $('#tempV').textContent = String($('#temp').value).replace('.', ','); renderGen(); });
renderGen();

/* =====================================================================
   2. L'ART DU PROMPT
   ===================================================================== */
const ING = [
  { id: 'role', label: 'Un rôle et un langage', txt: 'Tu es un développeur JavaScript expérimenté.' },
  { id: 'ctx', label: 'Le contexte et la tâche précise', txt: 'Pour la boutique de la cave à vin, les prix sont stockés hors taxes. Écris une fonction prixTTC(prixHT, taux).' },
  { id: 'cons', label: 'Des contraintes', txt: 'Arrondis au centime et refuse un prix négatif.' },
  { id: 'fmt', label: 'Le format de réponse', txt: 'Ajoute un commentaire de documentation et deux exemples d\'utilisation.' },
];
const BASE = 'Écris une fonction qui calcule un prix.';
const on = new Set();
$('#ing').innerHTML = '<h3 class="s">Ingrédients du prompt</h3>' + ING.map((g) =>
  `<label class="ig"><input type="checkbox" data-i="${g.id}"><span><b>${g.label}</b><small>${esc(g.txt)}</small></span></label>`).join('') +
  '<p class="muted small">Toujours présent : « ' + BASE + ' »</p>';

const C = (s) => `<span class="c">${s}</span>`, K = (s) => `<span class="k">${s}</span>`, F = (s) => `<span class="f">${s}</span>`, N = (s) => `<span class="n">${s}</span>`, S = (s) => `<span class="s">${s}</span>`;

function answer() {
  const js = on.has('role'), ctx = on.has('ctx'), cons = on.has('cons'), fmt = on.has('fmt');
  const L = [];
  if (js) {
    const name = ctx ? 'prixTTC' : 'calculerPrix', args = ctx ? 'prixHT, taux = 0.2' : 'quantite, prixUnitaire';
    const expr = ctx ? 'prixHT * (1 + taux)' : 'quantite * prixUnitaire';
    if (fmt) L.push(C('/**'), C(` * ${ctx ? 'Calcule le prix TTC à partir du prix hors taxes.' : 'Calcule le prix total.'}`),
      ...(ctx ? [C(' * @param {number} prixHT  prix hors taxes, en euros'), C(' * @param {number} [taux=0.2]  taux de TVA (20 % par défaut)')] : [C(' * @param {number} quantite'), C(' * @param {number} prixUnitaire')]),
      C(` * @returns {number} ${cons ? 'prix arrondi au centime' : 'le prix'}`), C(' */'));
    L.push(`${K('function')} ${F(name)}(${args}) {`);
    if (cons) L.push(`  ${K('if')} (${ctx ? 'prixHT' : 'prixUnitaire'} &lt; ${N(0)}) ${K('throw new')} ${F('Error')}(${S("'Prix négatif'")});`,
      `  ${K('return')} Math.${F('round')}(${expr} * ${N(100)}) / ${N(100)};`);
    else L.push(`  ${K('return')} ${expr};`);
    L.push('}');
    if (fmt) L.push('', ctx ? `${F('prixTTC')}(${N(12.5)});  ${C('// 15')}` : `${F('calculerPrix')}(${N(3)}, ${N(12.5)});  ${C('// 37.5')}`,
      ctx ? `${F('prixTTC')}(${N(8.99)});  ${C(cons ? '// 10.79' : '// 10.788')}` : `${F('calculerPrix')}(${N(2)}, ${N(8.99)});  ${C('// 17.98')}`);
  } else {
    const name = ctx ? 'prix_ttc' : 'calculer_prix', args = ctx ? 'prix_ht, taux=0.2' : 'quantite, prix_unitaire';
    const expr = ctx ? 'prix_ht * (1 + taux)' : 'quantite * prix_unitaire';
    L.push(C('# Voici une fonction en Python :'), `${K('def')} ${F(name)}(${args}):`);
    if (fmt) L.push(`    ${S(`"""${ctx ? 'Calcule le prix TTC.' : 'Calcule le prix total.'}"""`)}`);
    if (cons) L.push(`    ${K('if')} ${ctx ? 'prix_ht' : 'prix_unitaire'} &lt; ${N(0)}:`, `        ${K('raise')} ${F('ValueError')}(${S('"Prix négatif"')})`, `    ${K('return')} ${F('round')}(${expr}, ${N(2)})`);
    else L.push(`    ${K('return')} ${expr}`);
    if (fmt) L.push('', `${F('print')}(${F(name)}(${ctx ? N(12.5) : `${N(3)}, ${N(12.5)}`}))`);
  }
  return L.join('\n');
}
const TIPS = {
  role: 'Sans langage précisé, l\'IA a choisi <b>Python</b>… alors que votre projet est en JavaScript.',
  ctx: 'Sans contexte, l\'IA ne sait pas de quel prix vous parlez : elle invente un « prix × quantité » qui ne sert à rien.',
  cons: 'Sans contraintes, pas d\'arrondi (10,788 €) et un prix négatif passe sans erreur.',
  fmt: 'Sans format demandé, pas de documentation ni d\'exemple : à vous de deviner comment l\'utiliser.',
};
function renderPrompt() {
  $('#prompt').innerHTML = [...ING.filter((g) => on.has(g.id) && g.id === 'role').map((g) => g.txt),
    ...ING.filter((g) => on.has(g.id) && g.id === 'ctx').map((g) => g.txt),
    on.has('ctx') ? '' : BASE,
    ...ING.filter((g) => on.has(g.id) && (g.id === 'cons' || g.id === 'fmt')).map((g) => g.txt)].filter(Boolean).map(esc).join(' ');
  $('#answer').innerHTML = answer();
  const q = 1 + on.size;
  $('#qBar').style.width = q * 20 + '%';
  $('#qBar').className = q < 3 ? 'lo' : q < 5 ? 'mid' : 'hi';
  $('#qV').textContent = q + '/5';
  const missing = ING.find((g) => !on.has(g.id));
  $('#prT').innerHTML = missing ? TIPS[missing.id] : '<b>Prompt complet</b> : rôle, contexte, contraintes, format. La réponse est directement utilisable… après relecture et tests, bien sûr.';
}
$('#ing').addEventListener('change', (e) => { const c = e.target.closest('[data-i]'); if (!c) return; c.checked ? on.add(c.dataset.i) : on.delete(c.dataset.i); renderPrompt(); });
renderPrompt();

/* =====================================================================
   3. TROUVEZ L'ERREUR
   ===================================================================== */
const BUGS = [
  { name: 'Moyenne', ask: 'Écris une fonction qui calcule la moyenne d\'une liste de notes.',
    code: [
      `${K('function')} ${F('moyenne')}(notes) {`,
      `  ${K('let')} somme = ${N(0)};`,
      `  ${K('for')} (${K('let')} i = ${N(1)}; i &lt; notes.length; i++) {`,
      '    somme += notes[i];',
      '  }',
      `  ${K('return')} somme / notes.length;`,
      '}',
    ], bad: 2,
    why: 'La boucle commence à <b>1</b> au lieu de <b>0</b> : la première note est ignorée. <span class="mono">moyenne([10, 20])</span> renvoie 10 au lieu de 15.',
    fix: `${K('for')} (${K('let')} i = ${N(0)}; i &lt; notes.length; i++) {`,
    lesson: 'Erreur classique « à un près ». Un seul test unitaire l\'aurait détectée.' },
  { name: 'E-mail', ask: 'Envoie un e-mail de bienvenue quand un client s\'inscrit.',
    code: [
      `${K('import')} { sendWelcome } ${K('from')} ${S("'easy-french-mailer-pro'")};`,
      '',
      `${K('export async function')} ${F('inscrire')}(client) {`,
      `  ${K('await')} db.clients.${F('insert')}(client);`,
      `  ${K('await')} ${F('sendWelcome')}(client.email, client.prenom);`,
      '}',
    ], bad: 0,
    why: 'L\'IA a <b>inventé</b> ce nom de bibliothèque. Il « sonne » juste, mais rien ne garantit qu\'il existe. Pire : des pirates publient des paquets malveillants sous les noms que les IA inventent souvent.',
    fix: `${K('import')} nodemailer ${K('from')} ${S("'nodemailer'")};  ${C('// bibliothèque connue, vérifiée sur npmjs.com')}`,
    lesson: 'Avant d\'installer une dépendance proposée par une IA, on vérifie qu\'elle existe, qu\'elle est maintenue et utilisée.' },
  { name: 'Recherche', ask: 'Écris une fonction qui cherche un client par son nom dans la base.',
    code: [
      `${K('async function')} ${F('chercherClient')}(nom) {`,
      `  ${K('const')} sql = ${S('"SELECT * FROM clients WHERE nom = \'"')} + nom + ${S('"\'"')};`,
      `  ${K('return')} db.${F('query')}(sql);`,
      '}',
    ], bad: 1,
    why: 'Le nom tapé par l\'utilisateur est collé directement dans la requête SQL : c\'est une <b>injection SQL</b>. Avec <span class="mono">\' OR 1=1 --</span>, on récupère tous les clients.',
    fix: `${K('const')} sql = ${S('"SELECT * FROM clients WHERE nom = ?"')};  ${C('// requête préparée')}`,
    lesson: 'Ça fonctionne, donc l\'IA est contente… mais c\'est une faille de sécurité. Voir la démo Sécurité.' },
];
let bi = 0;
const found = new Set(), tries = [0, 0, 0];
function renderBug() {
  const B = BUGS[bi];
  $('#bugTabs').innerHTML = BUGS.map((b, i) => `<button type="button" class="btn btn-sm ${i === bi ? 'btn-k' : 'btn-o'}" data-b="${i}">${found.has(i) ? '✓ ' : ''}${i + 1}. ${b.name}</button>`).join('') +
    `<span class="sp"></span><span class="chip">${found.size} / ${BUGS.length} erreurs trouvées</span>`;
  $('#bugAsk').innerHTML = `<b>Demande :</b> « ${esc(B.ask)} »`;
  $('#bugCode').innerHTML = B.code.map((l, i) => `<button type="button" class="ln ${found.has(bi) && i === B.bad ? 'bad' : ''}" data-l="${i}"><span class="no">${i + 1}</span>${l || ' '}</button>`).join('');
  $('#bugR').innerHTML = found.has(bi)
    ? `<h3 class="s">❌ Le problème</h3><p>${B.why}</p><h3 class="s">✅ La correction</h3><pre class="code">${B.fix}</pre><p class="muted">${B.lesson}</p>`
    : '<p class="muted">Cliquez sur la ligne qui vous semble fautive.</p>';
}
$('#bugTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) { bi = +b.dataset.b; renderBug(); } });
$('#bugCode').addEventListener('click', (e) => {
  const l = e.target.closest('[data-l]'); if (!l || found.has(bi)) return;
  const i = +l.dataset.l;
  if (i === BUGS[bi].bad) {
    found.add(bi); renderBug();
    $('#bugN').textContent = '✓';
    $('#bugT').innerHTML = found.size === BUGS.length
      ? '<b>Trois sur trois !</b> Vous relisez comme un développeur : l\'IA propose, l\'humain vérifie et décide.'
      : `Bien vu${tries[bi] ? ` (après ${tries[bi]} essai${tries[bi] > 1 ? 's' : ''})` : ' du premier coup'} ! Passez au code suivant.`;
  } else {
    tries[bi]++;
    l.classList.add('no'); setTimeout(() => l.classList.remove('no'), 500);
    $('#bugN').textContent = '✗';
    $('#bugT').innerHTML = `La ligne ${i + 1} est correcte. Relisez la demande : qu'est-ce qui pourrait mal tourner ?`;
  }
});
renderBug();
})();
