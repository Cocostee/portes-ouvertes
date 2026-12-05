/**
 * Page : Pilotage de projets
 * 1. Portefeuille : choisir des projets (valeur, risque, coût) dans un budget de 500 k€.
 * 2. Météo projet : valeur acquise (prévu, réalisé, coût), SPI / CPI et décisions face aux imprévus.
 * 3. Quiz RGPD sur un fichier newsletter.
 */
(function () {
  'use strict';

PO.shell('pilotage');
const {$, $$, esc} = PO;
const fr = (v, d = 2) => v.toFixed(d).replace('.', ',');

/* =====================================================================
   1. PORTEFEUILLE
   ===================================================================== */
const BUDGET = 500, RESERVE = 50;
const PROJ = [
  { id: 'rgpd', n: 'Mise en conformité RGPD', c: 35, v: 6, r: 2, must: true },
  { id: 'conn', n: 'Connecteur CRM ↔ ERP', c: 25, v: 8, r: 2 },
  { id: 'cloud', n: 'Fichiers dans le cloud', c: 20, v: 5, r: 1 },
  { id: 'bi', n: 'Tableau de bord BI', c: 40, v: 7, r: 3 },
  { id: 'as400', n: 'Migration AS/400', c: 120, v: 9, r: 7 },
  { id: 'mobile', n: 'Nouvelle appli mobile', c: 150, v: 5, r: 6 },
  { id: 'site', n: 'Refonte du site', c: 180, v: 6, r: 8 },
  { id: 'bot', n: 'Chatbot IA sommelier', c: 90, v: 4, r: 9 },
];
const sel = new Set(['rgpd']);
const BX = (r) => 50 + (r / 10) * 480, BY = (v) => 360 - (v / 10) * 330, BR = (c) => 9 + Math.sqrt(c) * 2.4;

function renderPf() {
  const axes = `<line class="ax" x1="50" y1="360" x2="540" y2="360"/><line class="ax" x1="50" y1="20" x2="50" y2="360"/>
    <text class="at" x="540" y="385" text-anchor="end">risque →</text><text class="at" x="14" y="24" transform="rotate(-90 14 24)" text-anchor="end">valeur →</text>
    <rect class="zone" x="50" y="20" width="240" height="170"/><text class="zt" x="58" y="38">pépites : forte valeur, peu de risque</text>`;
  $('#bubbles').innerHTML = axes + [...PROJ].sort((a, b) => b.c - a.c).map((p) => `<g class="bub ${sel.has(p.id) ? 'on' : ''} ${p.must ? 'must' : ''}" data-id="${p.id}" tabindex="0" role="checkbox" aria-checked="${sel.has(p.id)}" aria-label="${esc(p.n)}, ${p.c} k€">
    <circle cx="${BX(p.r)}" cy="${BY(p.v)}" r="${BR(p.c)}"/><text x="${BX(p.r)}" y="${BY(p.v) + 4}">${p.c}</text></g>`).join('');
  $('#plist').innerHTML = PROJ.map((p) => `<label class="pi ${sel.has(p.id) ? 'on' : ''}"><input type="checkbox" data-id="${p.id}" ${sel.has(p.id) ? 'checked' : ''} ${p.must ? 'disabled' : ''}>
    <span class="pn">${esc(p.n)}${p.must ? ' <em>obligatoire</em>' : ''}</span><span class="pc">${p.c} k€</span><span class="pv">valeur ${p.v} · risque ${p.r}</span></label>`).join('');
  const S = PROJ.filter((p) => sel.has(p.id)), cost = S.reduce((s, p) => s + p.c, 0), val = S.reduce((s, p) => s + p.v, 0);
  const risk = S.length ? S.reduce((s, p) => s + p.r * p.c, 0) / cost : 0, over = cost > BUDGET;
  $('#pFill').style.width = `${Math.min(100, (100 * cost) / BUDGET)}%`; $('#pFill').parentElement.classList.toggle('over', over);
  $('#pTxt').textContent = `${cost} k€ / ${BUDGET} k€`; $('#pTxt').className = over ? 'ko' : '';
  $('#pVal').textContent = val;
  $('#pRisk').textContent = S.length ? `${fr(risk, 1)} / 10` : '—'; $('#pRisk').className = risk > 5.5 ? 'ko' : risk ? 'ok' : '';
  return { cost, val, risk, over };
}
function pfText(r, auto) {
  if (r.over) return `Dépassement de <b>${r.cost - BUDGET} k€</b> : le comité refusera. Retirez un projet.`;
  if (auto) return `L'algorithme classe les projets par <b>valeur ÷ coût</b>, pénalisée par le risque, et garde ${RESERVE} k€ de réserve. Résultat : ${r.cost} k€ engagés, valeur ${r.val}. Mais ce n'est qu'une aide : le comité peut décider d'un projet stratégique même risqué.`;
  if (r.risk > 5.5) return `Portefeuille très risqué (${fr(r.risk, 1)} / 10 en moyenne, pondéré par le coût). Si deux gros projets dérapent en même temps, toute l'année est perdue.`;
  if (BUDGET - r.cost < 30 && r.cost > 0) return `Budget presque entièrement engagé : plus aucune marge si un projet dérape. Un bon portefeuille garde une réserve.`;
  return `${r.cost} k€ engagés pour une valeur de ${r.val}. Il reste ${BUDGET - r.cost} k€. Cherchez les bulles <b>en haut à gauche</b> : forte valeur, faible risque.`;
}
function toggle(id) { const p = PROJ.find((x) => x.id === id); if (!p || p.must) { $('#pfT').innerHTML = 'La conformité RGPD est une obligation légale : on ne peut pas la retirer.'; return; } if (sel.has(id)) sel.delete(id); else sel.add(id); $('#pfT').innerHTML = pfText(renderPf()); }
$('#bubbles').addEventListener('click', (e) => { const g = e.target.closest('[data-id]'); if (g) toggle(g.dataset.id); });
$('#bubbles').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.id) { e.preventDefault(); toggle(e.target.dataset.id); } });
$('#plist').addEventListener('change', (e) => { if (e.target.dataset.id) toggle(e.target.dataset.id); });
$('#pAuto').addEventListener('click', () => {
  sel.clear(); let cost = 0;
  PROJ.filter((p) => p.must).forEach((p) => { sel.add(p.id); cost += p.c; });
  const score = (p) => (p.v * (1 - p.r / 12)) / p.c;
  [...PROJ].filter((p) => !p.must).sort((a, b) => score(b) - score(a)).forEach((p) => { if (cost + p.c <= BUDGET - RESERVE) { sel.add(p.id); cost += p.c; } });
  $('#pfT').innerHTML = pfText(renderPf(), true);
});
$('#pClear').addEventListener('click', () => { sel.clear(); sel.add('rgpd'); $('#pfT').innerHTML = pfText(renderPf()); });
renderPf();

/* =====================================================================
   2. MÉTÉO DU PROJET (valeur acquise)
   ===================================================================== */
const BAC = 120, WEEKS = 10, MAXW = 15, BASE = { r: 10, c: 12 };
const EVENTS = {
  3: { t: '🤒 Notre seul expert AS/400 est arrêté deux semaines.', opts: [
    { l: 'On attend son retour', eff: { w: 2, r: 3, c: 12 }, note: 'L\'équipe tourne au ralenti mais coûte toujours aussi cher : retard ET surcoût.' },
    { l: 'Consultant externe (+8 k€ / semaine)', eff: { w: 2, r: 9, c: 20 }, note: 'Le planning tient, mais le budget souffre.' },
    { l: 'Avancer sur la partie ERP sans lui', eff: { w: 2, r: 7, c: 12 }, note: 'Bon compromis : on réorganise le travail pour limiter la casse.' },
  ] },
  6: { t: '📣 Le directeur commercial veut ajouter le programme fidélité dans le projet.', opts: [
    { l: 'On accepte, on verra bien', eff: { w: 99, r: 8.5, c: 12 }, note: 'Le périmètre grossit sans budget ni délai en plus : c\'est la « dérive du périmètre », première cause d\'échec des projets.' },
    { l: 'Ce sera la phase 2, après la mise en service', eff: null, note: 'Le bon réflexe : on protège le périmètre validé. La demande n\'est pas refusée, elle est planifiée.' },
    { l: 'On accepte avec un développeur de plus', eff: { w: 99, r: 10, c: 16 }, note: 'Le délai tient, mais chaque semaine coûte plus cher : le CPI va baisser.' },
  ] },
  8: { t: '🧪 Les tests de reprise montrent 4 % de fiches clients en double.', opts: [
    { l: 'On corrige avant la bascule', eff: { w: 1, r: 4, c: 12 }, note: 'Une semaine perdue, mais des données propres le jour J.' },
    { l: 'On bascule quand même', eff: null, bug: true, note: 'Le planning est sauvé… pour l\'instant.' },
  ] },
};
let W, prog, spent, hist, mods, pending, bugged, choices;
const sky = (spi, cpi) => { const m = Math.min(spi, cpi); return m >= 0.95 ? ['☀️', 'Grand beau', 'sun'] : m >= 0.85 ? ['⛅', 'Nuageux', 'cloud'] : m >= 0.7 ? ['🌧️', 'Pluie', 'rain'] : ['⛈️', 'Orage', 'storm']; };
function reset() { W = 0; prog = 0; spent = 0; hist = [{ w: 0, pv: 0, ev: 0, ac: 0 }]; mods = []; pending = null; bugged = false; choices = []; renderEvm(); $('#mT').textContent = 'Un indicateur à 1 : on est pile dans les clous. En dessous de 1 : en retard (SPI) ou trop cher (CPI).'; }
function rate() { let r = BASE.r, c = BASE.c; for (const m of mods) if (W < m.until) { r = m.r; c = m.c; } return { r, c }; }
function week() {
  if (pending || prog >= 100 || W >= MAXW) return;
  const { r, c } = rate(); W++;
  prog = Math.min(100, prog + r); spent += c;
  hist.push({ w: W, pv: Math.min(100, W * 10) / 100 * BAC, ev: (prog / 100) * BAC, ac: spent });
  if (EVENTS[W] && prog < 100) pending = W;
  renderEvm();
}
function decide(i) {
  const E = EVENTS[pending], o = E.opts[i];
  if (o.eff) mods.push({ until: W + o.eff.w, r: o.eff.r, c: o.eff.c });
  if (o.bug) bugged = true;
  choices.push(o.l);
  $('#mT').innerHTML = `${esc(o.note)}`;
  pending = null; renderEvm();
}
function renderEvm() {
  const last = hist[hist.length - 1], spi = W ? Math.min(1.2, prog / 10 / W) : 1, cpi = last.ac ? last.ev / last.ac : 1;
  const X = (w) => 40 + (w / MAXW) * 505, Y = (v) => 250 - (v / 180) * 230;
  const path = (k) => hist.map((h) => `${X(h.w)},${Y(h[k])}`).join(' ');
  const plan = Array.from({ length: WEEKS + 1 }, (_, w) => `${X(w)},${Y((w / WEEKS) * BAC)}`).join(' ');
  $('#evm').innerHTML = `<line class="ax" x1="40" y1="250" x2="545" y2="250"/><line class="ax" x1="40" y1="20" x2="40" y2="250"/>
    <line class="bac" x1="40" x2="545" y1="${Y(BAC)}" y2="${Y(BAC)}"/><text class="at" x="44" y="${Y(BAC) - 5}">budget 120 k€</text>
    <line class="dl" x1="${X(WEEKS)}" x2="${X(WEEKS)}" y1="20" y2="250"/><text class="at" x="${X(WEEKS) + 4}" y="32">échéance</text>
    ${[0, 5, 10, 15].map((w) => `<text class="at" x="${X(w)}" y="268" text-anchor="middle">S${w}</text>`).join('')}
    <polyline class="ac" points="${path('ac')}"/><polyline class="pv" points="${plan}"/><polyline class="ev" points="${path('ev')}"/>
    <circle class="evd" cx="${X(last.w)}" cy="${Y(last.ev)}" r="5"/>`;
  $('#wk').textContent = `Semaine ${W}${W > WEEKS ? ` (+${W - WEEKS} de retard)` : ''}`;
  $('#spi').textContent = fr(spi); $('#spi').className = spi >= 0.95 ? 'ok' : spi >= 0.85 ? 'warn' : 'ko';
  $('#cpi').textContent = fr(cpi); $('#cpi').className = cpi >= 0.95 ? 'ok' : cpi >= 0.85 ? 'warn' : 'ko';
  $('#prog').textContent = `${Math.round(prog)} %`; $('#progS').textContent = `${spent} k€ dépensés`;
  const [ic, lb, cls] = sky(spi, cpi); $('#wIcon').textContent = ic; $('#wLbl').textContent = lb; $('#weather').className = `weather ${cls}`;
  const done = prog >= 100 || W >= MAXW;
  $('#wNext').disabled = !!pending || done;
  if (pending) {
    const E = EVENTS[pending];
    $('#event').innerHTML = `<p><b>Imprévu, semaine ${pending}</b><br>${esc(E.t)}</p><div class="opts">${E.opts.map((o, i) => `<button type="button" class="btn btn-o btn-sm" data-o="${i}">${esc(o.l)}</button>`).join('')}</div>`;
    $('#mT').innerHTML = 'Un imprévu ! Le chef de projet doit décider. Chaque choix a un effet sur le délai, le coût… ou plus tard.';
  } else if (done) {
    const late = Math.max(0, W - WEEKS), over = spent - BAC;
    $('#event').innerHTML = `<p><b>${prog >= 100 ? '🏁 Mise en service !' : '⏱️ Projet arrêté par le comité'}</b><br>Semaine ${W} · ${spent} k€ dépensés</p>${bugged ? '<p class="bug">🐛 Une semaine après la bascule, des clients reçoivent leurs colis en double. Le service client est débordé.</p>' : ''}`;
    $('#mT').innerHTML = `Bilan : ${late ? `<b>${late} semaine(s) de retard</b>` : 'dans les temps'}, ${over > 0 ? `<b>${over} k€ de dépassement</b>` : over < 0 ? `${-over} k€ économisés` : 'pile dans le budget'}${bugged ? ', et un incident en production qui coûtera bien plus cher que la semaine gagnée' : ''}. Recommencez pour essayer d'autres décisions.`;
  } else {
    $('#event').innerHTML = W ? `<p class="muted">Aucun imprévu cette semaine. ${choices.length ? `Décisions prises : ${choices.map(esc).join(' · ')}.` : ''}</p>` : '<p class="muted">Lancez la première semaine.</p>';
  }
}
$('#event').addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (b && pending) decide(+b.dataset.o); });
$('#wNext').addEventListener('click', week);
$('#wReset').addEventListener('click', reset);
reset();

/* =====================================================================
   3. QUIZ RGPD
   ===================================================================== */
const RQ = [
  { q: 'Le formulaire d\'inscription demande l\'e-mail, avec une case « J\'accepte de recevoir la newsletter » <b>non cochée</b> par défaut.', ok: true, e: 'Conforme : le consentement doit être un acte positif, libre et éclairé.' },
  { q: 'Sur la page de commande, la case « Je veux recevoir les offres » est <b>déjà cochée</b>.', ok: false, e: 'Problème : une case pré-cochée n\'est pas un consentement valable. Le client doit cocher lui-même.' },
  { q: 'Le fichier contient la <b>date de naissance</b> des clients.', ok: true, e: 'Conforme ici : on vend de l\'alcool, vérifier que le client est majeur est une finalité légitime. Mais seulement pour ça !' },
  { q: 'Le fichier contient le <b>numéro complet de la carte bancaire</b>, pour « gagner du temps ».', ok: false, e: 'Problème : principe de minimisation, on ne garde que ce qui est nécessaire. Les paiements passent par un prestataire certifié, jamais par un Excel.' },
  { q: 'Une colonne « Remarques » contient : « client pénible, un peu radin ».', ok: false, e: 'Problème : chaque client a un droit d\'accès à ses données. Les commentaires doivent rester factuels et pertinents.' },
  { q: 'Des clients <b>sans achat depuis 2014</b> reçoivent toujours la newsletter.', ok: false, e: 'Problème : les données de prospection ne se gardent pas indéfiniment (en France, la CNIL recommande 3 ans après le dernier contact).' },
  { q: 'Chaque e-mail contient un lien <b>« Se désinscrire »</b> qui marche en un clic.', ok: true, e: 'Conforme : retirer son consentement doit être aussi simple que le donner.' },
  { q: 'Le fichier est envoyé par e-mail à l\'agence qui gère l\'envoi, <b>sans contrat</b> entre la cave et l\'agence.', ok: false, e: 'Problème : un sous-traitant qui manipule des données personnelles doit signer un contrat qui l\'engage (article 28 du RGPD). Et un Excel par e-mail, ce n\'est pas sécurisé.' },
];
const ans = new Array(RQ.length).fill(null);
$('#rgpd').innerHTML = RQ.map((x, i) => `<div class="rqi" data-i="${i}"><p>${x.q}</p><div class="rb"><button type="button" class="btn btn-sm rok" data-a="1">✓ Conforme</button><button type="button" class="btn btn-sm rko" data-a="0">✗ Problème</button></div><p class="re" aria-live="polite"></p></div>`).join('');
$('#rgpd').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const card = b.closest('.rqi'), i = +card.dataset.i, a = b.dataset.a === '1', good = a === RQ[i].ok;
  ans[i] = good;
  card.className = `rqi ${good ? 'good' : 'bad'}`;
  card.querySelectorAll('[data-a]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  card.querySelector('.re').innerHTML = `${good ? '✅ Exact.' : '❌ Raté.'} ${RQ[i].e}`;
  const score = ans.filter(Boolean).length, done = ans.every((x) => x !== null);
  $('#rScore').textContent = `${score} / ${RQ.length}`;
  if (done) $('#rT').innerHTML = score === RQ.length ? 'Sans faute ! Ce fichier peut partir… une fois les 5 problèmes corrigés.' : `${score} bonnes réponses. Le fichier compte <b>5 problèmes</b> : chacun peut valoir une sanction de la CNIL.`;
});
})();
