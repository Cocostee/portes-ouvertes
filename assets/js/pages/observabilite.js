/**
 * Page : Observabilité
 * 1. Tableau de bord simulé (requêtes/s, latence p95, erreurs, mémoire), incidents et alertes sur SLO.
 * 2. Trace distribuée en cascade (waterfall), trois scénarios, détail des spans.
 * 3. Logs structurés filtrables par niveau, service et identifiant de trace.
 */
(function () {
  'use strict';

PO.shell('obs');
const {$, $$, esc} = PO;
PO.$$('[data-speed]').forEach(PO.speedControl);
const fr = (v, d = 0) => v.toFixed(d).replace('.', ',');

/* =====================================================================
   1. TABLEAU DE BORD
   ===================================================================== */
const N = 60, TICK_S = 10; // un point = 10 secondes « simulées »
const METRICS = [
  { id: 'rps', t: 'Requêtes / seconde', max: 600, fmt: (v) => fr(v), base: 120 },
  { id: 'p95', t: 'Latence p95', max: 2200, fmt: (v) => `${fr(v)} ms`, base: 220, slo: 500, sloT: 'SLO 500 ms' },
  { id: 'err', t: 'Taux d\'erreurs', max: 15, fmt: (v) => `${fr(v, 1)} %`, base: 0.2, slo: 1, sloT: 'SLO 1 %' },
  { id: 'mem', t: 'Mémoire', max: 100, fmt: (v) => `${fr(v)} %`, base: 45, slo: 85, sloT: 'alerte 85 %' },
];
const INC = {
  leak: { t: 'Fuite mémoire', text: 'Une fuite mémoire : la courbe <b>Mémoire</b> monte en escalier, sans jamais redescendre. Quand elle atteint 100 %, le service plante, redémarre… et recommence. L\'alerte mémoire prévient <b>avant</b> le plantage.' },
  db: { t: 'Base lente', text: 'La base de données ralentit : seule la <b>latence</b> explose, le reste paraît normal. Les métriques disent <i>que</i> ça ralentit. Pour savoir <i>où</i>, il faut une trace (section 2).' },
  bug: { t: 'Déploiement bogué', text: 'Une nouvelle version vient d\'être mise en ligne et 1 commande sur 10 échoue. Le <b>taux d\'erreurs</b> crève le plafond. Réflexe : revenir à la version précédente (rollback), puis lire les logs.' },
  peak: { t: 'Black Friday', text: 'Quatre fois plus de visiteurs que d\'habitude. Tout monte en même temps : trafic, mémoire, latence. Ce n\'est pas une panne, c\'est un succès… qui demande d\'ajouter des serveurs (mise à l\'échelle).' },
};
let inc = null, since = 0, crash = 0, breach = 0, alertAt = null;
const series = Object.fromEntries(METRICS.map((m) => [m.id, Array(N).fill(m.base)]));
const cur = Object.fromEntries(METRICS.map((m) => [m.id, m.base]));
const rnd = (a) => (Math.random() - 0.5) * 2 * a;
const toward = (v, target, k = 0.25) => v + (target - v) * k;

$('#dash').innerHTML = METRICS.map((m) => `<div class="panel" id="p-${m.id}"><div class="ph"><span>${m.t}</span><b></b></div>
  <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">${m.slo ? `<line class="slo" x1="0" x2="300" y1="${80 - (80 * m.slo) / m.max}" y2="${80 - (80 * m.slo) / m.max}"/>` : ''}<polygon class="area"/><polyline class="line"/></svg>
  <small>${m.slo ? `- - - ${m.sloT}` : '&nbsp;'}</small></div>`).join('');

function step() {
  since++;
  const t = { rps: 120 + 18 * Math.sin(Date.now() / 4000), p95: 220, err: 0.2, mem: 45 };
  if (inc === 'leak') {
    cur.mem += 3.2;
    if (cur.mem >= 100) { cur.mem = 38; crash = 2; }
    t.mem = cur.mem; t.p95 = cur.mem > 80 ? 650 : 240;
    if (crash > 0) { crash--; t.err = 35; t.rps = 40; }
  } else if (inc === 'db') { t.p95 = 1650; t.err = 0.6; t.mem = 50; }
  else if (inc === 'bug') { t.err = 10; t.p95 = 260; }
  else if (inc === 'peak') { t.rps = 480 + rnd(20); t.p95 = 720; t.mem = 78; t.err = 0.8; }
  cur.rps = toward(cur.rps, t.rps, 0.3) + rnd(6);
  cur.p95 = toward(cur.p95, t.p95, 0.3) + rnd(18);
  cur.err = Math.max(0, (crash >= 0 && t.err > 20 ? t.err : toward(cur.err, t.err, 0.35)) + rnd(0.08));
  if (inc !== 'leak') cur.mem = toward(cur.mem, t.mem, 0.25) + rnd(1.2);
  for (const m of METRICS) { series[m.id].push(Math.max(0, cur[m.id])); series[m.id].shift(); }
  render();
}
function render() {
  for (const m of METRICS) {
    const s = series[m.id], el = $(`#p-${m.id}`), v = s[N - 1];
    const pts = s.map((y, i) => `${(300 * i) / (N - 1)},${80 - Math.min(80, (80 * y) / m.max)}`).join(' ');
    el.querySelector('.line').setAttribute('points', pts);
    el.querySelector('.area').setAttribute('points', `0,80 ${pts} 300,80`);
    el.querySelector('.ph b').textContent = m.fmt(v);
    el.classList.toggle('bad', !!m.slo && v > m.slo);
  }
  const bad = METRICS.filter((m) => m.slo && cur[m.id] > m.slo);
  breach = bad.length ? breach + 1 : 0;
  const al = $('#alert');
  if (breach >= 2) {
    if (alertAt === null) alertAt = since;
    al.className = 'alert on';
    al.innerHTML = `🚨 <b>ALERTE</b> · ${bad.map((m) => `${esc(m.t)} = ${m.fmt(cur[m.id])}`).join(' · ')}${inc ? ` · détecté ${alertAt * TICK_S} s après le début de l'incident` : ''} · <span class="pg">📟 astreinte prévenue</span>`;
  } else if (!bad.length) { al.className = 'alert'; al.textContent = ''; }
}
$$('[data-inc]').forEach((b) => b.addEventListener('click', () => {
  inc = b.dataset.inc; since = 0; alertAt = null; crash = 0; breach = 0;
  if (inc === 'leak') cur.mem = 50;
  $$('[data-inc]').forEach((x) => x.classList.toggle('on', x === b));
  $('#dashT').innerHTML = INC[inc].text;
}));
$('#fix').addEventListener('click', () => {
  inc = null; alertAt = null; crash = 0;
  $$('[data-inc]').forEach((x) => x.classList.remove('on'));
  $('#dashT').textContent = 'Incident corrigé : les courbes reviennent à la normale, l\'alerte s\'éteint toute seule.';
});
let timer = null;
const loop = () => { step(); timer = setTimeout(loop, 650 / PO.speed); };
for (let i = 0; i < N; i++) step();
since = 0; loop();
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); timer = null; } else if (!timer) loop(); });

/* =====================================================================
   2. TRACE DISTRIBUÉE
   ===================================================================== */
const SVC_COL = { gateway: '#111', commande: '#FFE94A', stock: '#9CC3E8', db: '#C9BFF0', paiement: '#A8DDB5', banque: '#F3B98A', email: '#D9D9D9' };
const sp = (name, svc, d, s, dur, extra = {}) => ({ name, svc, d, s, dur, st: 'ok', ...extra });
const SCEN = {
  ok: { t: 'Normale', s: '420 ms, tout va bien', spans: [
    sp('POST /commandes', 'gateway', 0, 0, 420, { a: { 'http.status': 201, client: 'mobile' } }),
    sp('créer la commande', 'commande', 1, 10, 400, { a: { 'commande.id': 8811 } }),
    sp('réserver le stock', 'stock', 2, 30, 80),
    sp('SELECT stock WHERE vin=10', 'db', 3, 40, 55, { a: { 'db.system': 'postgresql' } }),
    sp('payer 89 €', 'paiement', 2, 120, 260),
    sp('autorisation carte', 'banque', 3, 140, 220, { a: { 'banque': 'API externe' } }),
    sp('publier CommandeCréée', 'email', 2, 385, 15, { a: { 'mode': 'asynchrone' } }),
  ] },
  slow: { t: 'Lente', s: '2 s : qui est lent ?', spans: [
    sp('POST /commandes', 'gateway', 0, 0, 2010, { a: { 'http.status': 201 } }),
    sp('créer la commande', 'commande', 1, 10, 1990),
    sp('réserver le stock', 'stock', 2, 30, 80),
    sp('SELECT stock WHERE vin=10', 'db', 3, 40, 55),
    sp('payer 89 €', 'paiement', 2, 120, 1850),
    sp('autorisation carte', 'banque', 3, 140, 1810, { st: 'slow', a: { 'banque': 'API externe', 'note': 'la banque répond lentement' } }),
    sp('publier CommandeCréée', 'email', 2, 1975, 15),
  ] },
  err: { t: 'En erreur', s: '500 : où ça casse ?', spans: [
    sp('POST /commandes', 'gateway', 0, 0, 3070, { st: 'err', a: { 'http.status': 500 } }),
    sp('créer la commande', 'commande', 1, 10, 3055, { st: 'err', a: { erreur: 'stock indisponible' } }),
    sp('réserver le stock', 'stock', 2, 30, 3020, { st: 'err', a: { erreur: 'timeout' } }),
    sp('SELECT stock WHERE vin=10', 'db', 3, 40, 3000, { st: 'err', a: { 'db.system': 'postgresql', erreur: 'délai dépassé (3000 ms)', 'trace.id': '7f3a9c' } }),
  ] },
};
const TRACE_TEXT = {
  ok: 'Requête normale : 420 ms en tout. La barre la plus longue est le paiement, normal : il faut attendre la banque. L\'e-mail est envoyé par message, sans faire attendre le client.',
  slow: 'La requête prend 2 secondes. En descendant la cascade, on voit que tout le temps est passé dans <b>l\'autorisation bancaire</b>. Ce n\'est pas notre code : il faut un délai maximum et un <a href="communication-services.html">disjoncteur</a>.',
  err: 'Erreur 500. La cascade montre que tout part de la <b>requête SQL du stock</b> qui a dépassé son délai. Le paiement n\'a même pas été tenté. Notez l\'identifiant de trace <code>7f3a9c</code> : on le retrouve dans les logs (section 3).',
};
let scen = 'ok', spanSel = 0;
$('#scen').innerHTML = Object.entries(SCEN).map(([k, v]) => `<button type="button" role="tab" data-s="${k}"><b>${v.t}</b><small>${v.s}</small></button>`).join('');
function renderTrace() {
  const S = SCEN[scen].spans, total = S[0].dur, ticks = [0, 0.25, 0.5, 0.75, 1];
  $$('#scen button').forEach((b) => { const on = b.dataset.s === scen; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('#wf').innerHTML = `<div class="wrow axis"><span></span><div class="wtrack">${ticks.map((q) => `<i style="left:${q * 100}%">${Math.round(q * total)} ms</i>`).join('')}</div></div>`
    + S.map((x, i) => `<button type="button" class="wrow ${i === spanSel ? 'on' : ''}" data-i="${i}"><span class="wname" style="padding-left:${x.d * 14}px"><i style="background:${SVC_COL[x.svc]}"></i>${esc(x.svc)} <small>${esc(x.name)}</small></span>
      <span class="wtrack"><span class="wbar ${x.st}" style="left:${(100 * x.s) / total}%;width:${Math.max(0.6, (100 * x.dur) / total)}%;--c:${SVC_COL[x.svc]}"></span>${(x.s + x.dur) / total > 0.8 ? `<span class="wdur in" style="right:${100 - (100 * (x.s + x.dur)) / total}%">${x.dur} ms</span>` : `<span class="wdur" style="left:${(100 * (x.s + x.dur)) / total}%">${x.dur} ms</span>`}</span></button>`).join('');
  const x = S[spanSel] || S[0];
  const attrs = { service: x.svc, 'début': `${x.s} ms`, 'durée': `${x.dur} ms`, statut: x.st === 'err' ? 'ERREUR' : x.st === 'slow' ? 'LENT' : 'OK', ...(x.a || {}) };
  $('#span').innerHTML = `<span class="pl">Détail du span</span><h3>${esc(x.name)}</h3><dl>${Object.entries(attrs).map(([k, v]) => `<dt>${esc(k)}</dt><dd class="${k === 'statut' ? x.st : ''}">${esc(String(v))}</dd>`).join('')}</dl>`;
  $('#traceT').innerHTML = TRACE_TEXT[scen];
}
$('#scen').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; scen = b.dataset.s; spanSel = scen === 'slow' ? 5 : scen === 'err' ? 3 : 0; renderTrace(); });
$('#wf').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; spanSel = +b.dataset.i; renderTrace(); });
renderTrace();

/* =====================================================================
   3. LOGS STRUCTURÉS
   ===================================================================== */
const BAD = '7f3a9c';
const RAW = [
  ['14:02:01', 'INFO', 'gateway', 'a1b2c3', 'GET /vins?couleur=rouge 200 (48 ms)'],
  ['14:02:01', 'INFO', 'catalogue', 'a1b2c3', '24 vins renvoyés'],
  ['14:02:02', 'INFO', 'gateway', 'c9d8e7', 'POST /panier 200 (31 ms)'],
  ['14:02:02', 'WARN', 'catalogue', 'e4f5a6', 'cache Redis manqué pour vin:12'],
  ['14:02:03', 'INFO', 'gateway', 'b7c6d5', 'POST /commandes 201 (412 ms)'],
  ['14:02:03', 'INFO', 'commande', 'b7c6d5', 'commande 8811 créée pour client 1042'],
  ['14:02:03', 'INFO', 'stock', 'b7c6d5', 'vin 10 réservé ×6'],
  ['14:02:03', 'INFO', 'paiement', 'b7c6d5', 'paiement accepté 107,40 €'],
  ['14:02:04', 'INFO', 'email', 'b7c6d5', 'confirmation envoyée à l***@mail.fr'],
  ['14:02:05', 'INFO', 'gateway', 'f0e1d2', 'GET /vins/13 200 (12 ms)'],
  ['14:02:05', 'INFO', 'gateway', BAD, 'POST /commandes reçue'],
  ['14:02:05', 'INFO', 'commande', BAD, 'commande 8812 en cours pour client 2077'],
  ['14:02:06', 'INFO', 'gateway', 'aa11bb', 'GET / 200 (22 ms)'],
  ['14:02:06', 'WARN', 'stock', BAD, 'requête SQL lente : 1200 ms et ça continue'],
  ['14:02:06', 'INFO', 'catalogue', 'aa11bb', 'page d\'accueil servie depuis le cache'],
  ['14:02:07', 'WARN', 'email', '5e6f7a', 'SMTP lent, nouvel essai dans 30 s'],
  ['14:02:07', 'INFO', 'gateway', '3c4d5e', 'GET /vins?couleur=blanc 200 (51 ms)'],
  ['14:02:08', 'ERROR', 'stock', BAD, 'délai dépassé : base de données (3000 ms)'],
  ['14:02:08', 'ERROR', 'commande', BAD, 'échec réservation du stock, commande 8812 annulée'],
  ['14:02:08', 'ERROR', 'gateway', BAD, 'POST /commandes 500 (3070 ms)'],
  ['14:02:08', 'INFO', 'gateway', '9a8b7c', 'GET /vins/10 200 (15 ms)'],
  ['14:02:09', 'INFO', 'gateway', 'd4e5f6', 'POST /connexion 200 (88 ms)'],
  ['14:02:09', 'WARN', 'gateway', 'd4e5f6', '3 tentatives de connexion pour client 1999'],
  ['14:02:10', 'INFO', 'email', '5e6f7a', 'confirmation envoyée à h***@mail.fr'],
  ['14:02:10', 'INFO', 'catalogue', '7b8c9d', 'stock affiché : 12 bouteilles'],
  ['14:02:11', 'ERROR', 'catalogue', '1d2e3f', 'image introuvable : vin-13.webp'],
  ['14:02:11', 'INFO', 'gateway', '1d2e3f', 'GET /vins/13 200 (19 ms)'],
  ['14:02:12', 'INFO', 'gateway', 'e9f8a7', 'POST /panier 200 (27 ms)'],
];
const LV = ['INFO', 'WARN', 'ERROR'];
const lvOn = new Set(LV);
$('#lvls').innerHTML = LV.map((l) => `<button type="button" class="lv ${l}" data-l="${l}" aria-pressed="true">${l}</button>`).join('');
$('#lsvc').innerHTML = ['tous', ...new Set(RAW.map((r) => r[2]))].map((s) => `<option value="${s}">${s === 'tous' ? 'Tous' : s}</option>`).join('');
const line = (r, json) => json
  ? `{<span class="k">"ts"</span>:<span class="s">"${r[0]}"</span>, <span class="k">"level"</span>:<span class="s lv-${r[1]}">"${r[1]}"</span>, <span class="k">"service"</span>:<span class="s">"${r[2]}"</span>, <span class="k">"trace"</span>:<span class="s">"${r[3]}"</span>, <span class="k">"msg"</span>:<span class="s">"${esc(r[4])}"</span>}`
  : `<span class="c">${r[0]}</span> <span class="lv-${r[1]}">${r[1].padEnd(5)}</span> [${r[2]}] ${esc(r[4])} <span class="c">trace=${r[3]}</span>`;
function renderLogs() {
  const q = $('#lq').value.trim().toLowerCase(), svc = $('#lsvc').value, json = $('#ljson').checked;
  const rows = RAW.filter((r) => lvOn.has(r[1]) && (svc === 'tous' || r[2] === svc) && (!q || `${r.join(' ')} trace=${r[3]}`.toLowerCase().includes(q.replace(/^trace[=:]\s*/, ''))));
  $('#logs').innerHTML = rows.length ? rows.map((r) => `<div class="ll ${r[1]}">${line(r, json)}</div>`).join('') : '<div class="ll none">Aucune ligne ne correspond.</div>';
  $$('#lvls .lv').forEach((b) => b.setAttribute('aria-pressed', lvOn.has(b.dataset.l)));
  const following = q.includes(BAD);
  $('#logT').innerHTML = following
    ? `<b>${rows.length} lignes</b> sur ${RAW.length} : toute l'histoire de la commande 8812, service par service. Le stock a ralenti, puis dépassé son délai, et l'erreur est remontée jusqu'au client.`
    : `<b>${rows.length}</b> ligne(s) affichée(s) sur ${RAW.length}. Filtrez par niveau ERROR pour voir les problèmes, puis suivez un identifiant de trace.`;
}
$('#lvls').addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (!b) return; const l = b.dataset.l; if (lvOn.has(l)) lvOn.delete(l); else lvOn.add(l); renderLogs(); });
$('#lsvc').addEventListener('change', renderLogs);
$('#lq').addEventListener('input', renderLogs);
$('#ljson').addEventListener('change', renderLogs);
$('#lfollow').addEventListener('click', () => { LV.forEach((l) => lvOn.add(l)); $('#lsvc').value = 'tous'; $('#lq').value = `trace=${BAD}`; renderLogs(); });
renderLogs();
})();
