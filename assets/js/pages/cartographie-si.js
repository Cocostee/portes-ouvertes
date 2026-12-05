/**
 * Page : Cartographie du SI
 * 1. Carte des applications et des flux, trois vues (domaine, santé, coût) et fiche détaillée.
 * 2. Audit : retrouver les 4 risques (applications et flux) sur la carte.
 * 3. Feuille de route TIME (Tolérer, Investir, Migrer, Éliminer) sous contrainte de budget.
 */
(function () {
  'use strict';

PO.shell('carto');
const {$, $$, esc} = PO;

/* ---------- le SI de la Cave CESI (une seule source pour les trois sections) ---------- */
const APPS = [
  { id: 'mobile', n: 'Appli mobile', t: 'Flutter', y: 2024, dom: 'ventes', h: 'ok', run: 12, x: 110, yy: 70, users: 'clients', role: 'Commander depuis son téléphone.' },
  { id: 'site', n: 'Site e-commerce', t: 'Symfony', y: 2021, dom: 'ventes', h: 'ok', run: 18, x: 350, yy: 70, users: 'clients', role: '70 % du chiffre d\'affaires passe par lui.' },
  { id: 'crm', n: 'CRM', t: 'SaaS', y: 2020, dom: 'clients', h: 'ok', run: 24, x: 650, yy: 70, users: '6 commerciaux', role: 'Fiches clients, relances, programme fidélité.' },
  { id: 'erp', n: 'ERP', t: 'Odoo', y: 2019, dom: 'gestion', h: 'warn', run: 30, x: 350, yy: 250, users: '25 salariés', role: 'Commandes, achats, fournisseurs. Version plus mise à jour depuis 2 ans.' },
  { id: 'as400', n: 'GESCOM AS/400', t: 'RPG', y: 1998, dom: 'gestion', h: 'ko', run: 45, x: 650, yy: 250, users: 'tout le monde', role: 'Le cœur historique : tarifs, stocks, facturation. Un seul développeur le connaît, il part à la retraite en 2027.' },
  { id: 'wms', n: 'Entrepôt (WMS)', t: '.NET', y: 2015, dom: 'logistique', h: 'warn', run: 15, x: 920, yy: 250, users: '8 préparateurs', role: 'Emplacements des bouteilles, préparation des colis.' },
  { id: 'excel', n: 'Tableau_ventes_V7_final.xlsx', short: 'Excel « V7_final »', t: 'Excel + macros', y: 2017, dom: 'pilotage', h: 'ko', run: 0, x: 110, yy: 410, users: 'direction', role: 'Le tableau de bord de la direction. Mis à jour à la main chaque lundi par une seule personne.' },
  { id: 'compta', n: 'Comptabilité', t: 'Sage', y: 2016, dom: 'finance', h: 'ok', run: 8, x: 650, yy: 410, users: '2 comptables', role: 'Écritures, TVA, bilan.' },
  { id: 'paie', n: 'Paie', t: 'SaaS', y: 2022, dom: 'rh', h: 'ok', run: 6, x: 920, yy: 410, users: 'RH', role: 'Bulletins de salaire.' },
  { id: 'files', n: 'Serveur de fichiers', t: 'Windows 2008', y: 2008, dom: 'infra', h: 'ko', run: 4, x: 110, yy: 520, users: 'tout le monde', role: 'Partages réseau. Windows Server 2008 n\'a plus de mises à jour de sécurité depuis 2020.' },
];
const FLOWS = [
  { id: 'f1', a: 'mobile', b: 'site', l: 'API' },
  { id: 'f2', a: 'site', b: 'erp', l: 'commandes' },
  { id: 'f3', a: 'site', b: 'crm', l: 'clients' },
  { id: 'f4', a: 'crm', b: 'erp', l: 'double saisie à la main', manual: true },
  { id: 'f5', a: 'erp', b: 'as400', l: 'FTP la nuit' },
  { id: 'f6', a: 'as400', b: 'wms', l: 'stocks' },
  { id: 'f7', a: 'as400', b: 'compta', l: 'écritures' },
  { id: 'f8', a: 'paie', b: 'compta', l: 'salaires' },
  { id: 'f9', a: 'as400', b: 'excel', l: 'export CSV à la main', manual: true },
  { id: 'f10', a: 'excel', b: 'files', l: 'stocké sur' },
];
const DOMS = {
  ventes: ['Ventes', '#FFE94A'], clients: ['Clients', '#C9BFF0'], gestion: ['Gestion', '#9CC3E8'], logistique: ['Logistique', '#F3B98A'],
  finance: ['Finance', '#A8DDB5'], rh: ['RH', '#F4C2D7'], pilotage: ['Pilotage', '#D9D9D9'], infra: ['Infrastructure', '#BFC9CC'],
};
const HEALTH = { ok: ['Sain', '#A8DDB5'], warn: ['À surveiller', '#FFD27A'], ko: ['En danger', '#F29A92'] };
const RISKS = [
  { id: 'as400', hit: ['as400'], t: 'AS/400 : point unique de défaillance', d: 'Tout passe par lui, il date de 1998 et une seule personne sait le maintenir. Le jour où il tombe (ou que cette personne part), la cave ne peut plus ni facturer ni expédier.' },
  { id: 'files', hit: ['files', 'f10'], t: 'Windows Server 2008 plus supporté', d: 'Plus de correctifs de sécurité depuis 2020 : une porte ouverte aux rançongiciels. Et le tableau de bord de la direction est stocké dessus.' },
  { id: 'double', hit: ['f4'], t: 'Double saisie CRM / ERP', d: 'Les commerciaux recopient les clients à la main dans l\'ERP : erreurs, doublons, adresses différentes selon l\'outil. Un connecteur automatique réglerait ça.' },
  { id: 'excel', hit: ['excel', 'f9'], t: 'Shadow IT : le pilotage tient dans un Excel', d: 'Les décisions de la direction reposent sur un fichier rempli à la main, avec des macros que personne d\'autre ne comprend. Une erreur de copier-coller et les chiffres sont faux.' },
];
const app = (id) => APPS.find((a) => a.id === id);
const W = 186, H = 58;

/* ---------- dessin d'une carte (réutilisé par les sections 1 et 2) ---------- */
function edge(a, b) {
  const dx = b.x - a.x, dy = b.yy - a.yy, k = (A) => Math.min(Math.abs((W / 2 + 4) / (dx || 1e-6)), Math.abs((H / 2 + 4) / (dy || 1e-6)));
  return [a.x + dx * k(a), a.yy + dy * k(a), b.x - dx * k(b), b.yy - dy * k(b)];
}
function draw(svg, opt) {
  const fill = opt.fill || (() => '#fff'), sub = opt.sub || ((a) => `${a.t} · ${a.y}`), cls = opt.cls || (() => '');
  const flows = FLOWS.map((f) => {
    const [x1, y1, x2, y2] = edge(app(f.a), app(f.b)), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, lw = f.l.length * 6.3 + 12;
    return `<g class="flow ${f.manual ? 'manual' : ''} ${cls(f.id)}" data-id="${f.id}" tabindex="${opt.flowFocus ? 0 : -1}" role="${opt.flowFocus ? 'button' : 'presentation'}" aria-label="Flux ${esc(f.l)}">
      <line class="hitl" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>
      <line class="ln" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#arr-${svg.id})"/>
      <rect class="lb" x="${mx - lw / 2}" y="${my - 10}" width="${lw}" height="20" rx="3"/><text class="lt" x="${mx}" y="${my + 4}">${esc(f.l)}</text></g>`;
  }).join('');
  const nodes = APPS.map((a) => `<g class="node ${cls(a.id)}" data-id="${a.id}" tabindex="0" role="button" aria-label="${esc(a.n)}">
      <rect x="${a.x - W / 2}" y="${a.yy - H / 2}" width="${W}" height="${H}" style="fill:${fill(a)}"/>
      <text class="nn" x="${a.x}" y="${a.yy - 3}">${esc(a.short || a.n)}</text><text class="ns" x="${a.x}" y="${a.yy + 16}">${esc(sub(a))}</text></g>`).join('');
  svg.innerHTML = `<defs><marker id="arr-${svg.id}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#111"/></marker></defs>${flows}${nodes}`;
}
function pickable(svg, cb) {
  svg.addEventListener('click', (e) => { const g = e.target.closest('[data-id]'); if (g) cb(g.dataset.id); });
  svg.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.id) { e.preventDefault(); cb(e.target.dataset.id); } });
}

/* =====================================================================
   1. LA CARTE
   ===================================================================== */
const maxRun = Math.max(...APPS.map((a) => a.run));
const costCol = (v) => `hsl(8, ${v ? 75 : 0}%, ${96 - (v / maxRun) * 42}%)`;
const VIEWS = {
  dom: { t: 'Par domaine', s: 'qui sert à quoi', fill: (a) => DOMS[a.dom][1], legend: () => Object.values(DOMS),
    text: 'Vue par domaine métier : on voit tout de suite que la « Gestion » est le centre du SI. Tout converge vers l\'AS/400.' },
  health: { t: 'Par état de santé', s: 'âge et support', fill: (a) => HEALTH[a.h][1], legend: () => Object.values(HEALTH),
    text: 'Vue santé : quatre applications sont orange ou rouges. Les plus anciennes sont aussi les plus centrales, mauvais signe.' },
  cost: { t: 'Par coût annuel', s: 'licences + maintenance', fill: (a) => costCol(a.run), sub: (a) => `${a.run} k€ / an`, legend: () => [['0 k€', costCol(0)], ['20 k€', costCol(20)], [`${maxRun} k€`, costCol(maxRun)]],
    text: `Vue coût : le SI coûte <b>${APPS.reduce((s, a) => s + a.run, 0)} k€ par an</b>. L'AS/400 à lui seul en mange ${maxRun} k€, alors que l'Excel du pilotage ne coûte « rien »… en apparence.` },
};
let view = 'dom', sel = 'as400';
$('#views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button type="button" role="tab" data-v="${k}"><b>${v.t}</b><small>${v.s}</small></button>`).join('');

function renderFiche() {
  const a = app(sel), links = FLOWS.filter((f) => f.a === sel || f.b === sel);
  $('#fiche').innerHTML = `<span class="pl">Fiche application</span><h3>${esc(a.short || a.n)}</h3><p>${esc(a.role)}</p>
    <dl><dt>Techno</dt><dd>${esc(a.t)}</dd><dt>Mise en service</dt><dd>${a.y} <small>(${2026 - a.y} ans)</small></dd><dt>Domaine</dt><dd>${DOMS[a.dom][0]}</dd>
    <dt>Utilisateurs</dt><dd>${esc(a.users)}</dd><dt>Coût annuel</dt><dd>${a.run} k€</dd><dt>État</dt><dd><span class="hb ${a.h}">${HEALTH[a.h][0]}</span></dd>
    <dt>Échanges</dt><dd>${links.length} flux${links.some((f) => f.manual) ? ' <small>(dont manuel)</small>' : ''}</dd></dl>`;
}
function renderMap1() {
  const V = VIEWS[view];
  draw($('#map1'), { fill: V.fill, sub: V.sub, cls: (id) => (id === sel ? 'sel' : '') });
  $$('#views button').forEach((b) => { const on = b.dataset.v === view; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('#legend').innerHTML = V.legend().map(([l, c]) => `<span><i style="background:${c}"></i>${esc(l)}</span>`).join('') + '<span class="man"><i></i>échange manuel</span>';
  $('#viewT').innerHTML = V.text;
  renderFiche();
}
$('#views').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { view = b.dataset.v; renderMap1(); } });
pickable($('#map1'), (id) => { if (app(id)) { sel = id; renderMap1(); $(`#map1 [data-id="${id}"]`).focus({ preventScroll: true }); } });
renderMap1();

/* =====================================================================
   2. L'AUDIT
   ===================================================================== */
const found = new Set(), wrong = new Set();
function renderAudit() {
  const hitIds = new Set(RISKS.filter((r) => found.has(r.id)).flatMap((r) => r.hit));
  draw($('#map2'), { flowFocus: true, cls: (id) => (hitIds.has(id) ? 'risk' : wrong.has(id) ? 'safe' : '') });
  $('#risks').innerHTML = RISKS.map((r, i) => found.has(r.id)
    ? `<li class="on"><b>${esc(r.t)}</b><span>${esc(r.d)}</span></li>`
    : `<li><b>Risque n° ${i + 1}</b><span>pas encore trouvé</span></li>`).join('');
  $('#found').textContent = `${found.size} / ${RISKS.length} trouvés`;
  $('#found').classList.toggle('all', found.size === RISKS.length);
}
pickable($('#map2'), (id) => {
  const r = RISKS.find((x) => x.hit.includes(id));
  if (r) {
    const fresh = !found.has(r.id); found.add(r.id);
    $('#auditT').innerHTML = found.size === RISKS.length ? '🎉 Les 4 risques sont trouvés ! Ce sont eux qui vont guider la feuille de route, juste en dessous.' : `${fresh ? 'Bien vu' : 'Déjà trouvé'} : <b>${esc(r.t)}</b>.`;
  } else {
    wrong.add(id);
    const a = app(id), f = FLOWS.find((x) => x.id === id);
    $('#auditT').innerHTML = a ? `${esc(a.n)} : pas de risque majeur. ${a.h === 'warn' ? 'À surveiller, mais il reste maintenu.' : 'Récent et maintenu.'}` : `Le flux « ${esc(f.l)} » est automatique : pas de risque majeur.`;
  }
  renderAudit();
});
const HINTS = ['Regardez l\'année de mise en service des applications.', 'Quelles flèches sont faites « à la main » ?', 'Qu\'est-ce qui se passe si l\'application du centre s\'arrête ?', 'Sur quoi est stocké le tableau de bord de la direction ?'];
let hint = 0;
$('#auditHint').addEventListener('click', () => { $('#auditT').innerHTML = `💡 ${HINTS[hint++ % HINTS.length]}`; });
$('#auditShow').addEventListener('click', () => { RISKS.forEach((r) => found.add(r.id)); renderAudit(); $('#auditT').textContent = 'Voici les 4 risques. Ce sont eux qui guident la feuille de route.'; });
renderAudit();

/* =====================================================================
   3. FEUILLE DE ROUTE TIME
   ===================================================================== */
const BUDGET = 200;
const OPTS = { T: 'Tolérer', I: 'Investir', M: 'Migrer', E: 'Éliminer' };
/* c : coût du projet (k€), run : coût annuel après, fix : risque traité, warn : effet secondaire */
const PLAN = {
  site: { T: { c: 0 }, I: { c: 40, note: 'refonte du parcours d\'achat' }, M: { c: 90, note: 'tout réécrire : risqué pour 70 % du CA' } },
  mobile: { T: { c: 0 }, I: { c: 25 }, E: { c: 5, run: 0, note: 'remplacée par le site adapté au mobile' } },
  crm: { T: { c: 0 }, I: { c: 15 }, M: { c: 40, note: 'nouveau CRM, mais la double saisie reste' } },
  erp: { T: { c: 0 }, I: { c: 25, fix: 'double', note: 'connecteur CRM ↔ ERP + mise à jour' }, M: { c: 150, note: 'changer d\'ERP : énorme projet' } },
  as400: { T: { c: 0 }, I: { c: 30, note: 'on repeint un système de 1998' }, M: { c: 120, run: 0, fix: 'as400', note: 'reprise des fonctions dans l\'ERP', extra: { erp: 8 } } },
  wms: { T: { c: 0 }, I: { c: 20 }, M: { c: 70 } },
  excel: { T: { c: 0 }, M: { c: 15, run: 3, fix: 'excel', note: 'vrai outil de BI branché sur l\'ERP' }, E: { c: 2, run: 0, note: 'la direction pilote à l\'aveugle !' } },
  compta: { T: { c: 0 }, M: { c: 20 } },
  paie: { T: { c: 0 } },
  files: { T: { c: 0 }, M: { c: 8, run: 2, fix: 'files', note: 'passage à un stockage cloud sécurisé' } },
};
const RECO = { site: 'T', mobile: 'T', crm: 'T', erp: 'I', as400: 'M', wms: 'T', excel: 'M', compta: 'T', paie: 'T', files: 'M' };
let choice = Object.fromEntries(Object.keys(PLAN).map((k) => [k, 'T']));

$('#time').innerHTML = APPS.map((a) => `<div class="trow" data-app="${a.id}"><div class="tname"><b>${esc(a.short || a.n)}</b><small>${a.run} k€/an · <span class="hb ${a.h}">${HEALTH[a.h][0]}</span></small></div>
  <div class="topts" role="radiogroup" aria-label="${esc(a.n)}">${Object.entries(OPTS).map(([k, l]) => {
    const o = PLAN[a.id][k];
    return `<button type="button" class="topt t${k}" data-o="${k}" role="radio" ${o ? '' : 'disabled'} title="${o ? esc(o.note || l) : 'Pas envisageable'}"><b>${k}</b><small>${o ? (o.c ? `${o.c} k€` : '0 €') : '—'}</small></button>`;
  }).join('')}</div><div class="tnote"></div></div>`).join('');

function renderTime() {
  let spent = 0, run = 0; const fixed = new Set(), notes = [];
  const extra = {};
  for (const a of APPS) {
    const o = PLAN[a.id][choice[a.id]]; spent += o.c;
    if (o.fix) fixed.add(o.fix);
    if (o.extra) Object.entries(o.extra).forEach(([k, v]) => { extra[k] = (extra[k] || 0) + v; });
  }
  for (const a of APPS) { const o = PLAN[a.id][choice[a.id]]; run += (o.run ?? a.run) + (extra[a.id] || 0); }
  $$('#time .trow').forEach((r) => {
    const id = r.dataset.app, o = PLAN[id][choice[id]];
    r.querySelectorAll('.topt').forEach((b) => { const on = b.dataset.o === choice[id]; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    r.querySelector('.tnote').textContent = choice[id] === 'T' ? '' : (o.note || OPTS[choice[id]]);
    r.classList.toggle('bad', id === 'excel' && choice[id] === 'E' || id === 'site' && choice[id] === 'M' || id === 'erp' && choice[id] === 'M');
  });
  const over = spent > BUDGET, run0 = APPS.reduce((s, a) => s + a.run, 0);
  $('#bFill').style.width = `${Math.min(100, (100 * spent) / BUDGET)}%`;
  $('#bFill').parentElement.classList.toggle('over', over);
  $('#bTxt').textContent = `${spent} k€ / ${BUDGET} k€`; $('#bTxt').className = over ? 'ko' : '';
  $('#tRun').textContent = `${run} k€${run !== run0 ? ` (${run < run0 ? '−' : '+'}${Math.abs(run0 - run)})` : ''}`; $('#tRun').className = run < run0 ? 'ok' : run > run0 ? 'ko' : '';
  $('#tRisk').textContent = `${fixed.size} / ${RISKS.length}`; $('#tRisk').className = fixed.size === RISKS.length ? 'ok' : fixed.size ? '' : 'ko';
  const left = RISKS.filter((r) => !fixed.has(r.id)).map((r) => r.t.split(' :')[0]);
  if (over) notes.push(`Budget dépassé de <b>${spent - BUDGET} k€</b> : il faut renoncer à quelque chose.`);
  else if (!left.length) notes.push(`Les 4 risques sont traités pour <b>${spent} k€</b>, et le SI coûtera <b>${run} k€ par an</b> au lieu de ${run0}. ${spent < BUDGET ? `Il reste ${BUDGET - spent} k€ pour les imprévus (il y en a toujours).` : ''}`);
  else notes.push(`Encore ${left.length} risque(s) non traité(s) : ${left.map(esc).join(', ')}.`);
  if (choice.excel === 'E') notes.push('Supprimer l\'Excel sans le remplacer, c\'est laisser la direction sans tableau de bord.');
  if (choice.as400 === 'I') notes.push('Investir dans l\'AS/400 ne règle pas le départ en retraite de son seul développeur.');
  $('#timeT').innerHTML = notes.join(' ');
}
$('#time').addEventListener('click', (e) => { const b = e.target.closest('.topt'); if (!b || b.disabled) return; choice[b.closest('.trow').dataset.app] = b.dataset.o; renderTime(); });
$('#tReco').addEventListener('click', () => { choice = { ...RECO }; renderTime(); $('#timeT').innerHTML += ' <b>C\'est la proposition de l\'architecte</b> : on ne touche pas à ce qui marche, on traite les risques en priorité.'; });
$('#tReset').addEventListener('click', () => { choice = Object.fromEntries(Object.keys(PLAN).map((k) => [k, 'T'])); renderTime(); });
renderTime();
})();
