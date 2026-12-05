/**
 * Page : Démo 07 · Agilité
 * Scrum, Kanban et sprint simulé
 */
(function () {
  'use strict';

PO.shell('agile');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$, esc} = PO, E = PO.svgEl;
const T = (p, a, t) => { const x = E('text', a, p); x.textContent = t; return x; };

/* ================= 1. Cycle Scrum ================= */
const sc = $('#sc');
const ST = [
  {k:'bl', x:20, w:150, i:'📚', t:'Product backlog', s:'tout ce qu\'on veut', cap:['📚 Product backlog', 'Le Product Owner range toutes les idées par priorité : les plus utiles pour le client en haut.']},
  {k:'pl', x:200, w:150, i:'🗓️', t:'Sprint planning', s:'2 h · on choisit', cap:['🗓️ Sprint planning', 'L\'équipe choisit ce qu\'elle peut finir en 2 semaines : c\'est le sprint backlog. Objectif : « payer en ligne ».']},
  {k:'sp', cx:500, r:78, t:'Sprint', s:'2 semaines'},
  {k:'in', x:620, w:112, i:'📦', t:'Incrément', s:'ça marche !', cap:['📦 Incrément', 'Une nouvelle version de l\'appli, testée et utilisable. Elle pourrait partir en production dès aujourd\'hui.']},
  {k:'rv', x:750, w:112, i:'👀', t:'Review', s:'démo au client', cap:['👀 Sprint review', 'Démo au client et aux utilisateurs. Leurs retours ajoutent de nouvelles idées dans le backlog.']},
  {k:'rt', x:880, w:112, i:'🔁', t:'Rétro', s:'s\'améliorer', cap:['🔁 Rétrospective', 'L\'équipe parle d\'elle-même : qu\'est-ce qui a bien marché ? Qu\'est-ce qu\'on change au prochain sprint ?']},
];
const Y = 92, H = 84, MY = Y + H/2, stG = {};
let orbitDot, dayTxt; const flows = [];
(function drawSc(){
  const defs = E('defs', {}, sc), m = E('marker', {id:'ah', viewBox:'0 0 10 10', refX:8, refY:5, markerWidth:8, markerHeight:8, orient:'auto'}, defs);
  E('path', {d:'M0,0 L10,5 L0,10 Z', fill:'#9aa0a8'}, m);
  const sp = ST[2];
  // rails
  const segs = [[170, 200], [350, sp.cx - sp.r], [sp.cx + sp.r, 620], [732, 750], [862, 880]];
  const ds = segs.map(([a, b]) => `M${a+2},${MY} L${b-4},${MY}`);
  ds.push(`M936,${Y+H+2} L936,312 Q936,322 926,322 L105,322 Q95,322 95,312 L95,${Y+H+8}`);
  ds.forEach(d => E('path', {class:'rail', d, 'marker-end':'url(#ah)'}, sc));
  ds.forEach(d => flows.push(E('path', {class:'flowl', d, pathLength:1, 'stroke-dasharray':'1 1', 'stroke-dashoffset':1}, sc)));
  T(sc, {x:515, y:316, 'text-anchor':'middle', style:'font:600 12.5px var(--fb);fill:#6a6f78'}, '↺ sprint suivant : on recommence avec un backlog mis à jour');
  E('circle', {class:'orbit', cx:sp.cx, cy:MY, r:sp.r + 18}, sc);
  T(sc, {x:sp.cx, y:MY - sp.r - 26, 'text-anchor':'middle', style:'font:700 11.5px var(--fb);fill:#6a6f78'}, '☀️ daily meeting chaque jour');
  for (const s of ST){
    const g = E('g', {class:'st'}, sc); stG[s.k] = g;
    if (s.r){ E('circle', {class:'c', cx:s.cx, cy:MY, r:s.r}, g); T(g, {class:'t', x:s.cx, y:MY - 22}, '🏃 ' + s.t); dayTxt = T(g, {class:'day', x:s.cx, y:MY + 16}, '0 / 10'); T(g, {class:'s', x:s.cx, y:MY + 36}, 'jours · ' + s.s); }
    else { E('rect', {x:s.x, y:Y, width:s.w, height:H, rx:4}, g); T(g, {class:'i', x:s.x + s.w/2, y:Y + 30}, s.i); T(g, {class:'t', x:s.x + s.w/2, y:Y + 54}, s.t); T(g, {class:'s', x:s.x + s.w/2, y:Y + 71}, s.s); }
  }
  orbitDot = E('circle', {r:7, fill:'#FBE216', stroke:'#111', 'stroke-width':2, cx:sp.cx, cy:MY - sp.r - 18, opacity:0}, sc);
})();
let scRun = 0;
/* la flèche se trace d'une case à l'autre (aucun point n'entre dans les cases) */
function resetFlows(){ flows.forEach(f => { f.getAnimations().forEach(a => a.cancel()); f.classList.remove('done'); f.setAttribute('stroke-dashoffset', 1); }); }
async function drawFlow(i){
  const f = flows[i]; if (!f) return;
  const dur = (i === flows.length - 1 ? 1100 : 550) / PO.speed;
  if (!PO.reduce) await f.animate([{strokeDashoffset:1}, {strokeDashoffset:0}], {duration:dur, easing:'ease-in-out', fill:'forwards'}).finished.catch(() => {});
  f.setAttribute('stroke-dashoffset', 0); f.classList.add('done');
}
const DAILY = ['Léa : j\'attaque le formulaire de paiement.', 'Tom : l\'API de la banque répond, je branche.', 'Inès : je bloque sur les tests, Tom peut m\'aider ?', 'Léa : formulaire fini, je passe aux erreurs de carte.', 'Tom : revue de code du formulaire faite ✅', 'Inès : tests au vert, merci Tom !', 'Léa : 3D Secure branché.', 'Tom : petit bug sur les centimes, corrigé.', 'Inès : je prépare la démo pour la review.', 'Toute l\'équipe : c\'est prêt pour la review 🎉'];
async function playSc(){
  const run = ++scRun; $('#scPlay').disabled = true;
  const on = k => Object.entries(stG).forEach(([kk, g]) => g.classList.toggle('on', kk === k));
  const cap = (n, t) => { $('#scN').textContent = n; $('#scT').textContent = t; };
  resetFlows(); dayTxt.textContent = '0 / 10';
  for (const [idx, s] of ST.entries()){
    if (run !== scRun) return;
    if (idx > 0){ on(''); await drawFlow(idx - 1); }
    on(s.k);
    if (s.k === 'sp'){
      orbitDot.setAttribute('opacity', 1);
      for (let d = 1; d <= 10; d++){
        if (run !== scRun) return;
        dayTxt.textContent = d + ' / 10'; cap('☀️ Jour ' + d, DAILY[d - 1]);
        if (!PO.reduce){ const r = ST[2].r + 18, steps = 24;
          for (let k = 0; k <= steps; k++){ const a = -Math.PI/2 + 2*Math.PI*k/steps; orbitDot.setAttribute('cx', 500 + r*Math.cos(a)); orbitDot.setAttribute('cy', MY + r*Math.sin(a)); await PO.sleep(16); } }
        else await PO.sleep(400);
      }
      orbitDot.setAttribute('opacity', 0);
    } else { cap(...s.cap); await PO.sleep(1900); }
  }
  if (run !== scRun) return;
  on(''); await drawFlow(flows.length - 1); on('bl'); setTimeout(() => { if (run === scRun){ on(''); } }, 1600);
  cap('↺ Et on recommence', 'Toutes les 2 semaines, le client a une nouvelle version et l\'équipe s\'améliore un peu. C\'est ça, l\'agilité.');
  $('#scPlay').disabled = false;
}
$('#scPlay').addEventListener('click', playSc);

/* ================= 2. Kanban + burndown ================= */
const DEVS = [['Léa', '👩‍💻'], ['Tom', '👨‍💻'], ['Inès', '👩‍🔬']];
const COLS = [['todo', 'À faire', 0], ['doing', 'En cours', 3], ['review', 'En revue', 2], ['done', 'Terminé', 0]];
const STORIES = [
  ['s1', 'En tant que client, je veux payer par carte', 5],
  ['s2', 'En tant que client, je veux filtrer les vins par couleur', 3],
  ['s3', 'En tant que client, je veux créer un compte', 3],
  ['s4', 'En tant que client, je veux ajouter un vin au panier', 2],
  ['s5', 'En tant que client, je veux voir mes commandes', 2],
  ['s6', 'En tant qu\'admin, je veux être prévenu des stocks bas', 5],
  ['s7', 'En tant que client, je veux un mode sombre', 1],
];
const SPRINT = 10;
let cards, day, hist, devTurn, simBusy = false;
function reset(){
  cards = STORIES.map(([id, t, p]) => ({id, t, p, col:'todo', work:0, need:Math.ceil(p * 0.75), who:null, rdays:0, blk:0, bug:false}));
  day = 0; hist = [{d:0, r:total()}]; devTurn = 0;
  $('#stand').innerHTML = '<div class="muted" style="font-size:13.5px">Cliquez sur « Jour suivant » : chaque matin, chacun dit ce qu\'il a fait hier, ce qu\'il fait aujourd\'hui et ce qui le bloque.</div>';
  $('#next').disabled = $('#all').disabled = false;
  cap('💡', 'Chaque carte est une « user story » : un besoin écrit du point de vue de l\'utilisateur. Le chiffre, ce sont des points d\'effort.');
  render(); drawBd();
}
const total = () => cards.filter(c => c.col !== 'done').reduce((s, c) => s + c.p, 0);
const scope = () => cards.reduce((s, c) => s + c.p, 0);
const cap = (n, t) => { $('#kbN').textContent = n; $('#kbT').textContent = t; };
function render(moved = []){
  $('#dayC').textContent = `Jour ${day} / ${SPRINT}`;
  $('#kb').innerHTML = COLS.map(([k, n, lim]) => { const list = cards.filter(c => c.col === k), full = lim && list.length >= lim;
    return `<div class="col${full ? ' full' : ''}" data-col="${k}"><h4>${n}<small class="${full ? 'ko' : ''}">${lim ? list.length + ' / ' + lim + ' max' : list.length}</small></h4><div class="lst">${list.map(c => `
      <div class="us${c.bug ? ' bug' : ''}${c.blk ? ' blk' : ''}${moved.includes(c.id) ? ' moved' : ''}" draggable="true" data-id="${c.id}" tabindex="0" title="Glisser, ou cliquer pour avancer">
        ${esc(c.t)}<div class="meta"><span class="pts">${c.p} pt${c.p > 1 ? 's' : ''}</span><span class="who">${c.who !== null ? DEVS[c.who][1] : ''}</span></div>
        ${c.col === 'doing' ? `<div class="prog"><i style="width:${Math.min(100, c.work / c.need * 100)}%"></i></div>` : ''}</div>`).join('')}</div></div>`; }).join('');
}
function canEnter(col){ const lim = COLS.find(c => c[0] === col)[2]; return !lim || cards.filter(c => c.col === col).length < lim; }
function moveCard(c, col, manual){
  if (c.col === col) return true;
  if (!canEnter(col)){ const el = $(`.col[data-col="${col}"]`); el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400);
    cap('⛔', `Limite WIP atteinte dans « ${COLS.find(x => x[0] === col)[1]} » : on finit avant de commencer autre chose !`); return false; }
  if (col === 'doing' && c.who === null){ c.who = devTurn++ % 3; }
  if (col === 'review') c.rdays = 0;
  if (col === 'doing' && manual && c.col === 'todo') c.work = 0;
  c.col = col; return true;
}
// glisser-déposer + clic
let dragId = null;
$('#kb').addEventListener('dragstart', e => { const u = e.target.closest('.us'); if (!u) return; dragId = u.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); });
$('#kb').addEventListener('dragover', e => { const col = e.target.closest('.col'); if (!col) return; e.preventDefault(); $$('.col').forEach(c => c.classList.toggle('over', c === col)); });
$('#kb').addEventListener('dragleave', e => { if (!e.relatedTarget || !$('#kb').contains(e.relatedTarget)) $$('.col').forEach(c => c.classList.remove('over')); });
$('#kb').addEventListener('drop', e => { e.preventDefault(); $$('.col').forEach(c => c.classList.remove('over')); const col = e.target.closest('.col'); const c = cards.find(x => x.id === dragId); if (!col || !c) return;
  if (moveCard(c, col.dataset.col, true)){ render([c.id]); hist[hist.length - 1].r = total(); drawBd(); if (col.dataset.col === 'done') cap('✅', `« ${c.t} » est terminée.`); } });
const advance = id => { const c = cards.find(x => x.id === id); if (!c) return; const order = COLS.map(x => x[0]), i = order.indexOf(c.col); if (i >= order.length - 1) return;
  if (moveCard(c, order[i + 1], true)){ render([c.id]); hist[hist.length - 1].r = total(); drawBd(); } };
$('#kb').addEventListener('click', e => { const u = e.target.closest('.us'); if (u) advance(u.dataset.id); });
$('#kb').addEventListener('keydown', e => { const u = e.target.closest('.us'); if (u && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); advance(u.dataset.id); } });

function nextDay(){
  if (day >= SPRINT) return;
  day++; const said = {0:[], 1:[], 2:[]}, events = [], moved = [];
  // événements du sprint
  if (day === 4){ cards.unshift({id:'bug', t:'🐛 Bug en production : le total du panier est faux', p:2, col:'todo', work:0, need:1, who:null, rdays:0, blk:0, bug:true});
    events.push('🚨 Le client signale un bug en production : il passe en priorité, tout en haut du tableau.'); }
  if (day === 5){ const pay = cards.find(c => c.id === 's1' && c.col === 'doing'); if (pay){ pay.blk = 2; events.push(`⛔ ${DEVS[pay.who][0]} est bloqué·e : on attend les accès à l'API de la banque. Le Scrum Master s'en occupe.`); } }
  // 1. revue → terminé
  for (const c of cards.filter(c => c.col === 'review')){ c.rdays++; if (c.rdays >= 1){ c.col = 'done'; moved.push(c.id); const r = (c.who + 1) % 3; said[r].push(`j'ai relu et validé « ${short(c.t)} » ✅`); } }
  // 2. en cours : avancer
  for (const c of cards.filter(c => c.col === 'doing')){
    if (c.blk){ c.blk--; said[c.who].push(`toujours bloqué·e sur « ${short(c.t)} »`); if (!c.blk) events.push(`🔓 Les accès à la banque sont arrivés : ${DEVS[c.who][0]} peut reprendre.`); continue; }
    c.work++;
    if (c.work >= c.need && canEnter('review')){ c.col = 'review'; c.rdays = 0; moved.push(c.id); said[c.who].push(`j'ai fini « ${short(c.t)} », c'est en revue de code`); }
    else said[c.who].push(`j'avance sur « ${short(c.t)} »`);
  }
  // 3. tirer du travail
  const freeDev = () => [0, 1, 2].find(d => !cards.some(c => c.col === 'doing' && c.who === d));
  for (const c of cards.filter(c => c.col === 'todo')){
    if (!canEnter('doing')) break; const d = freeDev(); if (d === undefined) break;
    c.col = 'doing'; c.who = d; c.work = 0; moved.push(c.id); said[d].push(`je prends « ${short(c.t)} »`);
  }
  hist.push({d:day, r:total()});
  render(moved); drawBd();
  const st = $('#stand'); st.innerHTML = `<div style="font:400 17px var(--fd);text-transform:uppercase">Daily du jour ${day}</div>`;
  events.forEach(t => st.insertAdjacentHTML('beforeend', `<div class="bub ev"><span class="a">📣</span><div>${esc(t)}</div></div>`));
  DEVS.forEach(([n, a], i) => { const l = said[i]; st.insertAdjacentHTML('beforeend', `<div class="bub" style="animation-delay:${(i + 1) * .12}s"><span class="a">${a}</span><div><b>${n}</b> : ${esc(l.length ? l.join(', puis ') : 'je fais de la revue de code et j\'aide l\'équipe')}.</div></div>`); });
  if (events.length) cap(events[0].slice(0, 2), events[0].slice(2).trim());
  else cap('☀️', `Jour ${day} : ${total()} points restants sur ${scope()}.`);
  if (day >= SPRINT) endSprint();
}
const short = t => t.replace(/^En tant qu[e'] ?\w+, je veux /, '').replace(/^🐛 Bug en production : /, 'bug ');
function endSprint(){
  $('#next').disabled = $('#all').disabled = true;
  const done = cards.filter(c => c.col === 'done').reduce((s, c) => s + c.p, 0);
  const left = scope() - done;
  cap('🏁', `Fin du sprint : ${done} points livrés sur ${scope()} (vélocité ${done}). ` + (left ? `Les ${left} points restants retournent dans le backlog : pas de panique, c'est normal. ` : 'Tout est livré ! ') + 'En rétro, l\'équipe parlera du blocage avec la banque.');
  $('#stand').insertAdjacentHTML('beforeend', `<div class="bub ok"><span class="a">🏁</span><div><b>Sprint terminé !</b> Review demain avec le client, puis rétrospective.</div></div>`);
}
async function playAll(){ if (simBusy) return; simBusy = true; $('#all').disabled = true; while (day < SPRINT){ nextDay(); await PO.sleep(1100); } simBusy = false; }
$('#next').addEventListener('click', nextDay); $('#all').addEventListener('click', playAll); $('#reset').addEventListener('click', () => { if (!simBusy) reset(); });

function drawBd(){
  const bd = $('#bd'); bd.innerHTML = '';
  const X0 = 46, X1 = 500, Y0 = 240, Y1 = 20, maxP = 26, x = d => X0 + (X1 - X0) * d / SPRINT, y = p => Y0 - (Y0 - Y1) * p / maxP;
  for (let p = 0; p <= 25; p += 5){ E('line', {class:'gr', x1:X0, x2:X1, y1:y(p), y2:y(p)}, bd); T(bd, {x:X0 - 8, y:y(p) + 4, 'text-anchor':'end'}, p); }
  for (let d = 0; d <= SPRINT; d++) T(bd, {x:x(d), y:Y0 + 18, 'text-anchor':'middle'}, 'J' + d);
  E('line', {class:'ax', x1:X0, x2:X1, y1:Y0, y2:Y0}, bd); E('line', {class:'ax', x1:X0, x2:X0, y1:Y1, y2:Y0}, bd);
  const t0 = hist[0].r; E('path', {class:'ideal', d:`M${x(0)},${y(t0)} L${x(SPRINT)},${y(0)}`}, bd);
  T(bd, {x:x(SPRINT) - 4, y:y(0) - 8, 'text-anchor':'end'}, 'idéal');
  if (hist.length){ const p = E('path', {class:'real', d:'M' + hist.map(h => `${x(h.d)},${y(h.r)}`).join(' L')}, bd);
    hist.forEach(h => E('circle', {class:'dot', cx:x(h.d), cy:y(h.r), r:4.5}, bd));
    const last = hist[hist.length - 1]; T(bd, {x:x(last.d) + (last.d >= 8 ? -8 : 8), y:y(last.r) - 10, 'text-anchor':last.d >= 8 ? 'end' : 'start', style:'font:700 12px var(--fm);fill:#2f6fde'}, last.r + ' pts');
    const bug = hist.findIndex(h => h.d === 4); if (bug > 0) T(bd, {x:x(4) + 6, y:y(hist[bug].r) - 22, style:'font:600 11px var(--fb);fill:#e0393e'}, '🐛 +2 pts');
  }
}
reset();

/* ================= 3. Cascade vs agile ================= */
const PH = [['Analyse', 2], ['Conception', 2], ['Développement', 5], ['Tests', 2], ['Livraison', 1]];
$('#cmp').innerHTML = `<div class="months"><span></span>${Array.from({length:12}, (_, i) => `<span>S${i + 1}</span>`).join('')}</div>
  <div class="row" id="rowC"><span>Cascade</span>${PH.map(([n, k], i) => `<div class="cell ph" style="--n:${k}" data-i="${i}">${n}</div>`).join('')}</div>
  <div class="row" id="rowA"><span>Agile</span>${Array.from({length:12}, (_, i) => `<div class="cell ag" data-i="${i}">Sprint ${i + 1}</div>`).join('')}</div>
  <div class="val"><span>Valeur cascade</span><div class="g"><i id="vC" style="background:var(--k)"></i></div><b id="vCt" class="mono">0 %</b></div>
  <div class="val"><span>Valeur agile</span><div class="g"><i id="vA" style="background:var(--y)"></i></div><b id="vAt" class="mono">0 %</b></div>`;
const phAt = s => { let acc = 0; for (let i = 0; i < PH.length; i++){ acc += PH[i][1]; if (s < acc) return i; } return PH.length - 1; };
async function playCmp(){
  $('#cmpPlay').disabled = true;
  $$('#cmp .cell').forEach(c => { c.classList.remove('on', 'chg'); c.textContent = c.textContent.replace(/ ?[📦✅⚠️🔁]+$/u, ''); });
  const setV = (id, v) => { $('#' + id).style.width = v + '%'; $('#' + id + 't').textContent = Math.round(v) + ' %'; };
  setV('vC', 0); setV('vA', 0);
  for (let s = 0; s < 12; s++){
    const ph = $(`#rowC .cell[data-i="${phAt(s)}"]`), ag = $(`#rowA .cell[data-i="${s}"]`);
    ph.classList.add('on'); ag.classList.add('on'); ag.textContent = 'Sprint ' + (s + 1) + ' 📦';
    let n = '⏱', t = `Semaine ${2 * s + 1}-${2 * s + 2} : cascade en « ${PH[phAt(s)][0]} », agile au sprint ${s + 1} (une nouvelle version livrée).`;
    if (s === 3){ ag.classList.add('chg'); ph.classList.add('chg'); n = '⚠️'; t = 'Le client change d\'avis : il veut aussi le retrait en boutique. En agile, c\'est simplement ajouté au backlog. En cascade, il faut reprendre l\'analyse et la conception déjà « finies ».'; }
    if (s === 11){ n = '🏁'; t = 'Fin : en agile, le client utilise l\'appli depuis le 1ᵉʳ mois et elle colle à son besoin. En cascade, il découvre tout le dernier jour… et une partie ne correspond plus.'; }
    $('#cmpN').textContent = n; $('#cmpT').textContent = t;
    setV('vA', Math.min(100, (s + 1) / 12 * 100)); setV('vC', s === 11 ? 70 : 0);
    await PO.sleep(s === 3 ? 3200 : 1000);
  }
  $('#cmpPlay').disabled = false;
}
$('#cmpPlay').addEventListener('click', playCmp);
})();
