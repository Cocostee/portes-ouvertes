/**
 * Page : NoSQL
 * 1. Les mêmes données dans 4 modèles (relationnel, document, clé-valeur, graphe), requêtes exécutées.
 * 2. Quiz : quel modèle pour quel besoin.
 * 3. Cache clé-valeur (Redis) : succès, échecs et durée de vie.
 */
(function () {
  'use strict';

PO.shell('nosql');
const {$, $$, esc} = PO;

/* ---------- données de référence (une seule source, quatre représentations) ---------- */
const CLIENTS = [{ id: 1, nom: 'Léa Martin', ville: 'Rouen' }, { id: 2, nom: 'Hugo Petit', ville: 'Caen' }];
const VINS = [
  { id: 10, nom: 'Château Marc 2020', couleur: 'rouge', prix: 18.5 },
  { id: 11, nom: 'Chablis 1er cru', couleur: 'blanc', prix: 31 },
  { id: 12, nom: 'Crémant de Loire', couleur: 'effervescent', prix: 12.9, bulles: 'fines' },
  { id: 13, nom: 'Côtes du Rhône', couleur: 'rouge', prix: 9.9 },
];
const CMDS = [
  { id: 501, client: 1, date: '2026-11-02', lignes: [{ vin: 10, qte: 6 }, { vin: 12, qte: 2 }] },
  { id: 502, client: 2, date: '2026-11-15', lignes: [{ vin: 11, qte: 1 }, { vin: 13, qte: 2 }] },
  { id: 503, client: 1, date: '2026-12-01', lignes: [{ vin: 11, qte: 3 }] },
];
const vin = (id) => VINS.find((v) => v.id === id);
const total = (c) => Math.round(c.lignes.reduce((s, l) => s + vin(l.vin).prix * l.qte, 0) * 100) / 100;
const j = (o) => JSON.stringify(o, null, 2);

/** Coloration minimale : chaînes, nombres, mots-clés. */
function hl(src, kw) {
  const re = new RegExp(`('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")|(\\b\\d+(?:\\.\\d+)?\\b)|\\b(${kw})\\b|(//.*$|--.*$)`, 'gim');
  let out = '', last = 0;
  src.replace(re, (m, s, n, k, c, i) => { out += esc(src.slice(last, i)) + `<span class="${s ? 's' : n ? 'n' : k ? 'k' : 'c'}">${esc(m)}</span>`; last = i + m.length; return m; });
  return out + esc(src.slice(last));
}

const MODELS = {
  sql: {
    tab: 'Relationnel', sub: 'PostgreSQL, MySQL', eng: 'SQL · PostgreSQL', lbl: '3 tables reliées par des identifiants',
    kw: 'SELECT|FROM|JOIN|ON|WHERE|GROUP BY|ORDER BY|SUM|AS',
    data() {
      const t = (name, cols, rows) => `<table class="dt"><caption>${name}</caption><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      return `<div class="tables">${t('clients', ['id', 'nom', 'ville'], CLIENTS.map((c) => [c.id, c.nom, c.ville]))}
        ${t('commandes', ['id', 'client_id', 'date'], CMDS.map((c) => [c.id, c.client, c.date]))}
        ${t('lignes', ['commande_id', 'vin_id', 'qte'], CMDS.flatMap((c) => c.lignes.map((l) => [c.id, l.vin, l.qte])))}
        ${t('vins', ['id', 'nom', 'prix'], VINS.map((v) => [v.id, v.nom, v.prix]))}</div>`;
    },
    query: `SELECT c.id, c.date, SUM(v.prix * l.qte) AS total
FROM commandes c
JOIN clients cl ON cl.id = c.client_id
JOIN lignes l   ON l.commande_id = c.id
JOIN vins v     ON v.id = l.vin_id
WHERE cl.nom = 'Léa Martin'
GROUP BY c.id, c.date;`,
    run: () => ({ out: CMDS.filter((c) => c.client === 1).map((c) => `${c.id} | ${c.date} | ${total(c).toFixed(2)}`).join('\n'), reads: '4 tables lues et reliées (jointures)' }),
    text: '<b>Relationnel</b> : chaque information est rangée une seule fois, et les tables sont reliées par des identifiants. Idéal pour la cohérence (compta, stocks, paiements), mais il faut des jointures pour tout rassembler.',
  },
  doc: {
    tab: 'Document', sub: 'MongoDB, CouchDB', eng: 'MongoDB', lbl: 'Une collection « clients » : un document JSON par cliente',
    kw: 'db|find|projection',
    data() {
      return CLIENTS.map((c) => `<pre class="code doc">${hl(j({
        _id: c.id, nom: c.nom, ville: c.ville,
        commandes: CMDS.filter((o) => o.client === c.id).map((o) => ({ id: o.id, date: o.date, vins: o.lignes.map((l) => ({ nom: vin(l.vin).nom, prix: vin(l.vin).prix, qte: l.qte })) })),
      }), '')}</pre>`).join('');
    },
    query: `db.clients.find(
  { nom: "Léa Martin" },
  { commandes: 1 }
)`,
    run: () => ({ out: j(CMDS.filter((c) => c.client === 1).map((c) => ({ id: c.id, date: c.date, vins: c.lignes.length }))), reads: '1 seul document lu' }),
    text: '<b>Document</b> : tout ce qui concerne Léa est rangé ensemble, dans un seul document JSON. Une lecture suffit, et chaque document peut avoir des champs différents. En échange, le nom d\'un vin est recopié dans chaque commande : s\'il change, il faut le modifier partout.',
  },
  kv: {
    tab: 'Clé-valeur', sub: 'Redis, DynamoDB', eng: 'Redis', lbl: 'Un grand dictionnaire : une clé → une valeur',
    kw: 'GET|SET|SMEMBERS|EXPIRE',
    data() {
      const rows = [
        ...CLIENTS.map((c) => [`client:${c.id}`, j({ nom: c.nom, ville: c.ville }).replace(/\s+/g, ' ')]),
        ...CLIENTS.map((c) => [`client:${c.id}:commandes`, `{ ${CMDS.filter((o) => o.client === c.id).map((o) => o.id).join(', ')} }`]),
        ...CMDS.map((o) => [`commande:${o.id}`, `${o.date} · ${total(o).toFixed(2)} €`]),
        ['panier:session-8f3a', '{ "10": 2 }  (expire dans 30 min)'],
      ];
      return `<table class="dt kv"><thead><tr><th>clé</th><th>valeur</th></tr></thead><tbody>${rows.map(([k, v]) => `<tr><td class="mono">${esc(k)}</td><td class="mono">${esc(v)}</td></tr>`).join('')}</tbody></table>`;
    },
    query: `SMEMBERS client:1:commandes
GET commande:501
GET commande:503`,
    run: () => ({ out: `1) "501"\n2) "503"\n"2026-11-02 · ${total(CMDS[0]).toFixed(2)} €"\n"2026-12-01 · ${total(CMDS[2]).toFixed(2)} €"`, reads: '3 accès directs par clé, en mémoire : moins d\'une milliseconde' }),
    text: '<b>Clé-valeur</b> : ultra simple et ultra rapide, car tout est en mémoire. Mais on ne peut chercher que par la clé exacte : impossible de demander « toutes les commandes de plus de 100 € » sans avoir prévu une clé pour ça.',
  },
  graph: {
    tab: 'Graphe', sub: 'Neo4j', eng: 'Cypher · Neo4j', lbl: 'Des nœuds (clients, vins) reliés par des relations',
    kw: 'MATCH|WHERE|RETURN|AS|COUNT|ORDER BY|DESC',
    data() {
      const P = { c1: [70, 70], c2: [70, 210], v10: [330, 28], v11: [330, 104], v12: [330, 180], v13: [330, 256] };
      const edges = CMDS.flatMap((o) => o.lignes.map((l) => [`c${o.client}`, `v${l.vin}`, `A_ACHETÉ ×${l.qte}`]));
      const node = (k, t, cls) => `<g class="gn ${cls}"><circle cx="${P[k][0]}" cy="${P[k][1]}" r="26"/><text x="${P[k][0]}" y="${P[k][1] + 44}" text-anchor="middle">${esc(t)}</text></g>`;
      return `<svg class="graph" viewBox="0 0 430 310" role="img" aria-label="Graphe clients et vins">
        ${edges.map(([a, b, t]) => `<g class="ge"><line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/><text x="${P[a][0] + (P[b][0] - P[a][0]) * 0.72}" y="${P[a][1] + (P[b][1] - P[a][1]) * 0.72 - 4}" text-anchor="middle">${t}</text></g>`).join('')}
        ${CLIENTS.map((c) => node('c' + c.id, c.nom, 'cl')).join('')}${VINS.map((v) => node('v' + v.id, v.nom, 'vi')).join('')}</svg>`;
    },
    query: `// Les vins achetés par ceux qui ont acheté
// les mêmes vins que Léa (recommandation)
MATCH (lea:Client {nom:'Léa Martin'})-[:A_ACHETÉ]->(v:Vin)
      <-[:A_ACHETÉ]-(autre:Client)-[:A_ACHETÉ]->(reco:Vin)
WHERE autre <> lea AND NOT (lea)-[:A_ACHETÉ]->(reco)
RETURN reco.nom, COUNT(*) AS score
ORDER BY score DESC`,
    run() {
      // vrai parcours du graphe : Léa → vins → autres clients → leurs vins, sauf ceux que Léa a déjà
      const bought = (c) => new Set(CMDS.filter((o) => o.client === c).flatMap((o) => o.lignes.map((l) => l.vin)));
      const lea = bought(1), score = new Map();
      CLIENTS.filter((c) => c.id !== 1).forEach((c) => {
        const b = bought(c.id);
        if ([...b].some((v) => lea.has(v))) b.forEach((v) => { if (!lea.has(v)) score.set(v, (score.get(v) || 0) + 1); });
      });
      return { out: [...score].sort((a, b) => b[1] - a[1]).map(([v, n]) => `${vin(v).nom} | ${n}`).join('\n') || '(aucune recommandation)', reads: 'parcours de 3 relations, sans aucune jointure' };
    },
    text: '<b>Graphe</b> : les relations sont des citoyens de première classe. Les questions du type « ceux qui ont acheté ce vin ont aussi aimé… » ou « les amis de mes amis » se lisent comme un dessin. En SQL, il faudrait une jointure par niveau.',
  },
};
let model = 'sql';
$('#models').innerHTML = Object.entries(MODELS).map(([k, m]) => `<button type="button" role="tab" data-m="${k}"><b>${m.tab}</b><small>${m.sub}</small></button>`).join('');
function renderModel() {
  const m = MODELS[model];
  $$('#models button').forEach((b) => { const on = b.dataset.m === model; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('#dataLbl').textContent = m.lbl;
  $('#dataView').innerHTML = m.data();
  $('#engLbl').textContent = m.eng;
  $('#query').innerHTML = hl(m.query, m.kw);
  $('#qres').textContent = 'Cliquez sur « Exécuter ».';
  $('#reads').textContent = '';
  $('#modelT').innerHTML = m.text;
}
$('#models').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { model = b.dataset.m; renderModel(); } });
$('#runQ').addEventListener('click', async () => {
  $('#qres').textContent = '…'; await PO.sleep(250);
  const r = MODELS[model].run();
  $('#qres').textContent = r.out; $('#reads').textContent = r.reads;
});
renderModel();

/* =====================================================================
   2. QUIZ
   ===================================================================== */
const LBL = { sql: 'Relationnel', doc: 'Document', kv: 'Clé-valeur', graph: 'Graphe' };
const Q = [
  { q: 'Le panier d\'un visiteur, qui doit disparaître après 30 minutes d\'inactivité', a: 'kv', why: 'Accès par une seule clé (la session), très fréquent, avec une expiration automatique : c\'est exactement Redis.' },
  { q: 'La comptabilité et les paiements, qui ne doivent jamais être incohérents', a: 'sql', why: 'Les transactions ACID du relationnel garantissent qu\'un paiement est enregistré entièrement ou pas du tout.' },
  { q: 'Le catalogue : un vin a un millésime, un spiritueux un degré, un coffret une liste d\'articles…', a: 'doc', why: 'Chaque fiche a des champs différents : un document JSON s\'adapte sans modifier de schéma.' },
  { q: '« Les clients qui ont aimé ce vin ont aussi aimé… »', a: 'graph', why: 'Une recommandation, c\'est un parcours de relations : le graphe le fait en une requête.' },
  { q: 'Le nombre de visiteurs connectés en ce moment, mis à jour 1 000 fois par seconde', a: 'kv', why: 'Un compteur en mémoire (INCR) supporte des milliers d\'écritures par seconde.' },
  { q: 'Le stock des bouteilles, lié aux commandes et aux fournisseurs', a: 'sql', why: 'Des données très liées, avec des règles de cohérence fortes : le relationnel est fait pour ça.' },
];
const answers = new Map();
function renderQuiz() {
  $('#quiz').innerHTML = Q.map((x, i) => {
    const a = answers.get(i), done = a !== undefined, ok = a === x.a;
    return `<div class="qz ${done ? (ok ? 'ok' : 'ko') : ''}"><b>${esc(x.q)}</b><div class="qopts">${Object.entries(LBL).map(([k, l]) => `<button type="button" class="btn btn-sm ${done && k === x.a ? 'btn-y' : done && k === a ? 'btn-k' : 'btn-o'}" data-q="${i}" data-a="${k}" ${done ? 'disabled' : ''}>${l}</button>`).join('')}</div>${done ? `<p>${ok ? '✓' : '✗ Réponse : ' + LBL[x.a] + '.'} ${esc(x.why)}</p>` : ''}</div>`;
  }).join('');
  const score = [...answers].filter(([i, a]) => Q[i].a === a).length;
  $('#quizScore').textContent = `${score} / ${Q.length}`;
  if (answers.size === Q.length) $('#quizT').innerHTML = 'Résultat : une vraie application utilise souvent <b>plusieurs bases à la fois</b> (on parle de « persistance polyglotte »). C\'est un choix d\'architecte.';
}
$('#quiz').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b && !answers.has(+b.dataset.q)) { answers.set(+b.dataset.q, b.dataset.a); renderQuiz(); } });
renderQuiz();

/* =====================================================================
   3. CACHE
   ===================================================================== */
const TTL = 10;
let cached = false, expires = 0, hits = 0, misses = 0, dbN = 0, busy = false;
const hist = [];
setInterval(() => {
  const left = Math.ceil((expires - Date.now()) / 1000);
  if (cached && left <= 0) { cached = false; $('#cKey').textContent = 'clé expirée'; $('#cRedis').classList.remove('full'); $('#cacheT').innerHTML = 'La clé a <b>expiré</b> : la prochaine visite repassera par la base et rafraîchira le cache. Le TTL évite d\'afficher un prix périmé trop longtemps.'; }
  $('#ttl').textContent = cached ? `${left} s` : '—';
}, 250);
function record(ms, hit) {
  hist.push({ ms, hit }); if (hist.length > 40) hist.shift();
  $('#cHist').innerHTML = hist.map((h) => `<i class="${h.hit ? 'hit' : 'miss'}" style="height:${Math.max(4, (h.ms / 140) * 100)}%" title="${h.ms} ms"></i>`).join('');
  $('#cLast').textContent = `${ms} ms`;
  $('#cLast').className = hit ? 'ok' : 'ko';
  $('#cRatio').textContent = hits + misses ? `${Math.round((100 * hits) / (hits + misses))} %` : '—';
  $('#cDbN').textContent = dbN;
}
async function visit(animate) {
  const on = $('#cOn').checked, st = $('#cstage');
  if (on && cached) {
    hits++;
    if (animate) { await PO.domPacket(st, $('#cApp'), $('#cRedis'), 'GET vin:10', '#111'); await PO.domPacket(st, $('#cRedis'), $('#cApp'), '✓ trouvé', '#17914f'); }
    record(2 + Math.round(Math.random() * 2), true);
    return true;
  }
  misses++; dbN++;
  if (animate) {
    if (on) { await PO.domPacket(st, $('#cApp'), $('#cRedis'), 'GET vin:10', '#111'); await PO.domPacket(st, $('#cRedis'), $('#cApp'), '✗ absent', '#c0392b'); }
    await PO.domPacket(st, $('#cApp'), $('#cDb'), 'SELECT …', '#526E7A', { arc: -70 });
    await PO.domPacket(st, $('#cDb'), $('#cApp'), 'fiche du vin', '#17914f', { arc: -70 });
    if (on) await PO.domPacket(st, $('#cApp'), $('#cRedis'), `SET … EX ${TTL}`, '#111');
  }
  if (on) { cached = true; expires = Date.now() + TTL * 1000; $('#cKey').textContent = `vin:10 (TTL ${TTL} s)`; $('#cRedis').classList.add('full'); }
  record(118 + Math.round(Math.random() * 10), false);
  return false;
}
$('#cGet').addEventListener('click', async () => {
  if (busy) return; busy = true;
  const hit = await visit(true);
  $('#cacheT').innerHTML = !$('#cOn').checked ? 'Sans cache, <b>chaque visite</b> interroge la base : 120 ms à chaque fois, et la base travaille pour rien.'
    : hit ? '<b>Trouvé dans le cache</b> : réponse en 2 ms, sans déranger la base. 60 fois plus rapide.'
      : 'Le cache était vide : on lit la base (120 ms), puis on garde la réponse dans Redis pour les visites suivantes.';
  busy = false;
});
$('#cBurst').addEventListener('click', async () => {
  if (busy) return; busy = true;
  const before = dbN;
  for (let i = 0; i < 50; i++) { await visit(false); await PO.sleep(30); }
  const n = dbN - before;
  $('#cacheT').innerHTML = $('#cOn').checked
    ? `50 visiteurs, et ${n ? `seulement <b>${n} requête${n > 1 ? 's' : ''}</b> envoyée${n > 1 ? 's' : ''}` : '<b>aucune requête</b> envoyée'} à la base. Le cache absorbe les pics de trafic.`
    : `50 visiteurs = <b>50 requêtes</b> sur la base. Imaginez le soir d'une promo à 10 000 visiteurs…`;
  busy = false;
});
$('#cOn').addEventListener('change', () => { if (!$('#cOn').checked) { cached = false; $('#cKey').textContent = 'désactivé'; $('#cRedis').classList.remove('full'); } else $('#cKey').textContent = 'vide'; $('#cRedis').classList.toggle('off', !$('#cOn').checked); });
})();
