/**
 * Page : Clean code
 * 1. Refactorisation pas à pas, mesures et non-régression (chaque version est réellement exécutée).
 * 2. Bibliothèques : formatage maison contre Intl.NumberFormat, installation npm.
 * 3. Documentation : trier les commentaires utiles et inutiles.
 */
(function () {
  'use strict';

PO.shell('clean');
const {$, $$, esc} = PO;

/** Coloration syntaxique minimale pour du JavaScript (sur du texte brut). */
const TOKEN = /(\/\/.*$)|('(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|var|function|return|if|else|for|of|null|true|false|new|import|from)\b)|([A-Za-z_$][\w$]*)(?=\()/gm;
function hl(src) {
  let out = '', last = 0;
  src.replace(TOKEN, (m, com, str, num, kw, fn, idx) => {
    out += esc(src.slice(last, idx));
    const cls = com ? 'c' : str ? 's' : num ? 'n' : kw ? 'k' : 'f';
    out += `<span class="${cls}">${esc(m)}</span>`;
    last = idx + m.length;
    return m;
  });
  return out + esc(src.slice(last));
}

/* =====================================================================
   1. REFACTORISATION
   ===================================================================== */
const STEPS = [
  { name: 'Code d\'origine', fn: 'calc',
    text: 'Le code fonctionne, mais : noms incompréhensibles (c, t, r), nombres « magiques » (1, 100, 0.1…), 5 niveaux d\'imbrication et un commentaire qui n\'apprend rien.',
    src: `function calc(c, t) {
  // calcul
  var r = 0;
  if (c != null) {
    if (c.length > 0) {
      for (var i = 0; i < c.length; i++) {
        r = r + c[i].prix * c[i].quantite;
      }
      if (t == 1) {
        if (r > 100) {
          r = r - r * 0.1;
        }
      } else {
        if (t == 2) {
          if (r > 100) {
            r = r - r * 0.2;
          }
        }
      }
      if (r < 50) {
        r = r + 4.9;
      }
    }
  }
  return r;
}` },
  { name: '1. Nommer', fn: 'totalCommande',
    text: '<b>Des noms qui disent ce qu\'ils contiennent</b> : totalCommande, lignes, typeClient, total. Le commentaire « calcul » devient inutile : le nom de la fonction le dit.',
    src: `function totalCommande(lignes, typeClient) {
  let total = 0;
  if (lignes != null) {
    if (lignes.length > 0) {
      for (let i = 0; i < lignes.length; i++) {
        total = total + lignes[i].prix * lignes[i].quantite;
      }
      if (typeClient == 1) {
        if (total > 100) {
          total = total - total * 0.1;
        }
      } else {
        if (typeClient == 2) {
          if (total > 100) {
            total = total - total * 0.2;
          }
        }
      }
      if (total < 50) {
        total = total + 4.9;
      }
    }
  }
  return total;
}` },
  { name: '2. Constantes', fn: 'totalCommande',
    text: '<b>Fini les nombres magiques</b> : que voulait dire « 1 » ? Maintenant c\'est CLIENT_FIDELE. Et si le seuil de remise change, on le modifie à un seul endroit.',
    src: `const CLIENT_FIDELE = 1;
const CLIENT_PRO = 2;
const REMISE_FIDELE = 0.1;
const REMISE_PRO = 0.2;
const SEUIL_REMISE = 100;
const SEUIL_LIVRAISON_OFFERTE = 50;
const FRAIS_LIVRAISON = 4.9;

function totalCommande(lignes, typeClient) {
  let total = 0;
  if (lignes != null) {
    if (lignes.length > 0) {
      for (let i = 0; i < lignes.length; i++) {
        total = total + lignes[i].prix * lignes[i].quantite;
      }
      if (typeClient === CLIENT_FIDELE) {
        if (total > SEUIL_REMISE) {
          total = total - total * REMISE_FIDELE;
        }
      } else {
        if (typeClient === CLIENT_PRO) {
          if (total > SEUIL_REMISE) {
            total = total - total * REMISE_PRO;
          }
        }
      }
      if (total < SEUIL_LIVRAISON_OFFERTE) {
        total = total + FRAIS_LIVRAISON;
      }
    }
  }
  return total;
}` },
  { name: '3. Sortir tôt', fn: 'totalCommande',
    text: '<b>Retour anticipé</b> : on traite le cas « panier vide » tout de suite et on sort. Plus besoin d\'emboîter tout le reste dans deux if : le code se lit de haut en bas.',
    src: `const CLIENT_FIDELE = 1;
const CLIENT_PRO = 2;
const REMISE_FIDELE = 0.1;
const REMISE_PRO = 0.2;
const SEUIL_REMISE = 100;
const SEUIL_LIVRAISON_OFFERTE = 50;
const FRAIS_LIVRAISON = 4.9;

function totalCommande(lignes, typeClient) {
  if (!lignes || lignes.length === 0) return 0;

  let total = 0;
  for (let i = 0; i < lignes.length; i++) {
    total = total + lignes[i].prix * lignes[i].quantite;
  }
  if (typeClient === CLIENT_FIDELE && total > SEUIL_REMISE) {
    total = total - total * REMISE_FIDELE;
  }
  if (typeClient === CLIENT_PRO && total > SEUIL_REMISE) {
    total = total - total * REMISE_PRO;
  }
  if (total < SEUIL_LIVRAISON_OFFERTE) {
    total = total + FRAIS_LIVRAISON;
  }
  return total;
}` },
  { name: '4. Dédoublonner', fn: 'totalCommande',
    text: '<b>DRY</b> (Don\'t Repeat Yourself) : les deux blocs de remise étaient identiques à un taux près. Un tableau des remises suffit : ajouter un type de client = ajouter une ligne.',
    src: `const CLIENT_FIDELE = 1;
const CLIENT_PRO = 2;
const REMISES = { [CLIENT_FIDELE]: 0.1, [CLIENT_PRO]: 0.2 };
const SEUIL_REMISE = 100;
const SEUIL_LIVRAISON_OFFERTE = 50;
const FRAIS_LIVRAISON = 4.9;

function totalCommande(lignes, typeClient) {
  if (!lignes || lignes.length === 0) return 0;

  let total = 0;
  for (let i = 0; i < lignes.length; i++) {
    total = total + lignes[i].prix * lignes[i].quantite;
  }
  if (total > SEUIL_REMISE) {
    total -= total * (REMISES[typeClient] ?? 0);
  }
  if (total < SEUIL_LIVRAISON_OFFERTE) {
    total += FRAIS_LIVRAISON;
  }
  return total;
}` },
  { name: '5. Extraire', fn: 'totalCommande',
    text: '<b>Une fonction = une responsabilité</b>. Le calcul de la somme part dans sa propre fonction, réutilisable et testable seule. totalCommande se lit maintenant comme une phrase.',
    src: `const CLIENT_FIDELE = 1;
const CLIENT_PRO = 2;
const REMISES = { [CLIENT_FIDELE]: 0.1, [CLIENT_PRO]: 0.2 };
const SEUIL_REMISE = 100;
const SEUIL_LIVRAISON_OFFERTE = 50;
const FRAIS_LIVRAISON = 4.9;

function totalCommande(lignes, typeClient) {
  if (!lignes || lignes.length === 0) return 0;

  let total = sommeDesLignes(lignes);
  if (total > SEUIL_REMISE) total -= total * (REMISES[typeClient] ?? 0);
  if (total < SEUIL_LIVRAISON_OFFERTE) total += FRAIS_LIVRAISON;
  return total;
}

function sommeDesLignes(lignes) {
  return lignes.reduce((somme, ligne) => somme + ligne.prix * ligne.quantite, 0);
}` },
];

const CASES = [
  { label: 'Panier absent', args: [null, 0] },
  { label: 'Panier vide', args: [[], 0] },
  { label: '20 €, client normal', args: [[{ prix: 20, quantite: 1 }], 0] },
  { label: '120 €, client fidèle', args: [[{ prix: 40, quantite: 3 }], 1] },
  { label: '200 €, client pro', args: [[{ prix: 50, quantite: 4 }], 2] },
  { label: '100 € pile, client pro', args: [[{ prix: 25, quantite: 4 }], 2] },
];

/** Exécute réellement le code de l'étape. */
const compile = (s) => new Function(`${s.src}\nreturn ${s.fn};`)();
const expected = CASES.map((c) => compile(STEPS[0])(...structuredClone(c.args)));

function metrics(src) {
  const lines = src.split('\n').filter((l) => l.trim());
  let depth = 0, max = 0;
  for (const ch of src) { if (ch === '{') max = Math.max(max, ++depth); if (ch === '}') depth--; }
  const body = src.split('\n').filter((l) => !/^const [A-Z_]+ =/.test(l)).join('\n').replace(/\/\/.*$/gm, '');
  const magic = (body.match(/\b\d+(?:\.\d+)?\b/g) || []).filter((n) => n !== '0').length;
  const cryptic = new Set((body.match(/\b(?:[a-hj-z]|calc)\b/g) || [])).size;
  return { lines: lines.length, depth: max, magic, cryptic };
}
const M0 = metrics(STEPS[0].src);

let cur = 0;
function renderRefacto() {
  const s = STEPS[cur], prev = cur ? new Set(STEPS[cur - 1].src.split('\n').map((l) => l.trim())) : null;
  $('#rfSteps').innerHTML = STEPS.map((st, i) => `<button type="button" class="btn btn-sm ${i === cur ? 'btn-k' : i < cur ? 'btn-y' : 'btn-o'}" data-s="${i}">${st.name}</button>`).join('');
  $('#rfCode').innerHTML = s.src.split('\n').map((l) => `<span class="ln${prev && l.trim() && !prev.has(l.trim()) ? ' new' : ''}">${hl(l) || ' '}</span>`).join('\n');
  const m = metrics(s.src);
  const row = (label, v, v0, good) => {
    const better = good === 'low' ? v < v0 : v > v0;
    return `<div class="met"><span>${label}</span><b class="${v === v0 ? '' : better ? 'up' : 'down'}">${v}</b><small>${v === v0 ? '' : `au départ : ${v0}`}</small></div>`;
  };
  $('#rfMetrics').innerHTML = row('Niveaux d\'imbrication', m.depth, M0.depth, 'low') + row('Nombres magiques', m.magic, M0.magic, 'low') + row('Noms obscurs', m.cryptic, M0.cryptic, 'low') + row('Lignes', m.lines, M0.lines, 'low');
  let fn, err = null;
  try { fn = compile(s); } catch (e) { err = e; }
  $('#rfTests').innerHTML = '<thead><tr><th>Cas</th><th>Attendu</th><th>Obtenu</th><th></th></tr></thead><tbody>' + CASES.map((c, i) => {
    const got = err ? NaN : fn(...structuredClone(c.args));
    const ok = got === expected[i];
    return `<tr><td>${c.label}</td><td class="mono">${expected[i]}</td><td class="mono">${err ? 'erreur' : got}</td><td>${ok ? '✅' : '❌'}</td></tr>`;
  }).join('') + '</tbody>';
  $('#rfN').textContent = cur;
  $('#rfT').innerHTML = s.text + (cur ? ' Les 6 tests passent toujours : le comportement n\'a pas changé.' : '');
}
$('#rfSteps').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { cur = +b.dataset.s; renderRefacto(); } });
renderRefacto();

/* =====================================================================
   2. BIBLIOTHÈQUES
   ===================================================================== */
const HOME_SRC = `function formatPrix(n) {
  let s = String(Math.round(n * 100) / 100);
  let [ent, dec = ''] = s.split('.');
  dec = (dec + '00').slice(0, 2);
  let res = '';
  for (let i = 0; i < ent.length; i++) {
    if (i > 0 && (ent.length - i) % 3 === 0) res += ' ';
    res += ent[i];
  }
  return res + ',' + dec + ' €';
}`;
const LIB_SRC = `const formatPrix = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);`;
const homeFmt = new Function(`${HOME_SRC}\nreturn formatPrix;`)();
const libFmt = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
$('#homeCode').innerHTML = hl(HOME_SRC);
$('#libCode').innerHTML = hl(LIB_SRC);
const PRESETS = ['1234.5', '-123', '-45678.9', '0.1 + 0.2', '1e21', '99.999'];
$('#presets').innerHTML = PRESETS.map((p) => `<button type="button" class="btn btn-o btn-sm" data-p="${esc(p)}">${esc(p)}</button>`).join('');
const norm = (s) => s.replace(/[  ]/g, ' ');
function renderFmt() {
  const raw = $('#amt').value.trim();
  const n = raw === '0.1 + 0.2' ? 0.1 + 0.2 : Number(raw.replace(',', '.'));
  if (raw === '' || Number.isNaN(n)) {
    $('#homeRes').textContent = $('#libRes').textContent = '—';
    $('#libT').textContent = 'Ce n\'est pas un nombre : dans les deux cas, il faut d\'abord valider la saisie.';
    return;
  }
  let home;
  try { home = homeFmt(n); } catch (e) { home = 'Erreur : ' + e.message; }
  const lib = libFmt(n), same = norm(home) === norm(lib);
  $('#homeRes').textContent = home;
  $('#homeRes').className = 'res ' + (same ? 'ok' : 'ko');
  $('#libRes').textContent = lib;
  $('#libT').innerHTML = same
    ? 'Les deux versions sont d\'accord sur ce montant. Essayez un nombre négatif à 3 chiffres ou un très grand nombre.'
    : `La version maison affiche <b>${esc(home)}</b>. La bibliothèque standard, testée par des milliers de développeurs, gère les négatifs, les grands nombres et chaque langue du monde.`;
}
$('#amt').addEventListener('input', renderFmt);
$('#presets').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { $('#amt').value = b.dataset.p; renderFmt(); } });
renderFmt();

let npmBusy = false;
$('#npmGo').addEventListener('click', async () => {
  if (npmBusy) return;
  npmBusy = true; $('#npmGo').disabled = true;
  const o = $('#npmOut'); o.innerHTML = '';
  $$('#libChecks li').forEach((li) => li.classList.remove('ok'));
  const tick = (k) => $(`#libChecks [data-k="${k}"]`).classList.add('ok');
  await PO.type(o, [
    { t: '$ npm view dayjs license', c: 'c', type: true },
    { t: 'MIT', c: 'g', d: 300 },
  ]); tick('lic');
  await PO.type(o, [
    { t: '$ npm install dayjs', c: 'c', type: true },
    { t: 'added 1 package, and audited 2 packages in 1s', c: 'm', d: 300 },
    { t: 'found 0 vulnerabilities', c: 'g', d: 300 },
  ]); tick('vuln'); tick('size');
  await PO.type(o, [
    { t: '$ npm ls', c: 'c', type: true },
    { t: 'cave-de-marc@1.0.0', c: 'm' },
    { t: '└── dayjs  (aucune dépendance)', c: 'b', d: 300 },
    { h: '<span class="m">// Bibliothèque très utilisée et mise à jour régulièrement :</span>', d: 200 },
    { h: '<span class="m">// on le vérifie sur sa page npm et son dépôt GitHub.</span>', d: 300 },
  ]); tick('dl'); tick('maint');
  await PO.type(o, [
    { h: '<span class="v">import</span> dayjs <span class="v">from</span> <span class="yy">\'dayjs\'</span>;', d: 120 },
    { h: 'dayjs(<span class="yy">\'2026-12-05\'</span>).format(<span class="yy">\'DD/MM/YYYY\'</span>)', d: 120 },
    { t: '→ 05/12/2026', c: 'g', d: 200 },
  ]);
  npmBusy = false; $('#npmGo').disabled = false;
});

/* =====================================================================
   3. DOCUMENTATION
   ===================================================================== */
const DOCS = [
  { code: 'i++;  // incrémente i', good: false, why: 'Il répète le code mot pour mot. Le lecteur sait lire « i++ ».' },
  { code: '// Prix stockés en centimes : les nombres à virgule\n// provoquent des erreurs d\'arrondi (0.1 + 0.2 ≠ 0.3)', good: true, why: 'Il explique un choix qu\'on ne devine pas en lisant le code. Sans lui, quelqu\'un « corrigerait » en euros et casserait tout.' },
  { code: '// boucle sur les produits\nfor (const produit of produits) {', good: false, why: 'Le code dit déjà exactement ça. Un bon nom de variable vaut mieux qu\'un commentaire.' },
  { code: '// L\'API du transporteur refuse plus de 50 colis par appel :\n// on envoie les commandes par paquets de 50.', good: true, why: 'Il documente une contrainte extérieure, invisible dans le code.' },
  { code: '// TODO : supprimer après la migration du 15 janvier (ticket #482)', good: true, why: 'Il dit quoi faire, quand, et renvoie au ticket qui explique pourquoi.' },
  { code: 'x = x * 1.2;  // multiplie x par 1.2', good: false, why: 'Il paraphrase. Mieux : const TAUX_TVA = 0.2; prixTTC = prixHT * (1 + TAUX_TVA); et plus besoin de commentaire.' },
];
const answers = new Map();
function renderDocs() {
  $('#docs').innerHTML = DOCS.map((d, i) => {
    const a = answers.get(i), done = a !== undefined, right = done && a === d.good;
    return `<div class="dq ${done ? (right ? 'right' : 'wrong') : ''}">
      <pre class="code">${hl(d.code)}</pre>
      <div class="dqa">${done
        ? `<b>${d.good ? '👍 Utile' : '👎 Inutile'}</b>${right ? '' : ' <span class="muted">(vous aviez dit l\'inverse)</span>'}<p>${d.why}</p>`
        : `<button type="button" class="btn btn-o btn-sm" data-d="${i}" data-g="1">👍 Utile</button><button type="button" class="btn btn-o btn-sm" data-d="${i}" data-g="0">👎 Inutile</button>`}</div></div>`;
  }).join('');
  const score = [...answers].filter(([i, a]) => DOCS[i].good === a).length;
  $('#docScore').textContent = `${score} / ${DOCS.length}`;
  if (answers.size === DOCS.length) $('#docT').innerHTML = score === DOCS.length ? '<b>Sans faute !</b> Règle d\'or : le code dit <b>comment</b>, le commentaire dit <b>pourquoi</b>.' : `${score} bonnes réponses sur ${DOCS.length}. Règle d'or : le code dit <b>comment</b>, le commentaire dit <b>pourquoi</b>.`;
}
$('#docs').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { answers.set(+b.dataset.d, b.dataset.g === '1'); renderDocs(); } });
$('#docReset').addEventListener('click', () => { answers.clear(); $('#docT').textContent = 'Pour chaque commentaire : utile ou inutile ?'; renderDocs(); });
renderDocs();
})();
