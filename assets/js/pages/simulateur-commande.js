/**
 * Page : Démo 04 · Simulateur
 * Une commande traverse l'API en direct
 */
(function () {
  'use strict';

PO.shell('simu');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$} = PO;
const eur = n => n.toFixed(2).replace('.', ',') + ' €';
const C = {ok:'#17914f', ko:'#e0393e', info:'#2f6fde', warn:'#ef8a00', k:'#111', wine:'#7a1c34'};
const WINES = [
  {id:'mar', nom:'Château Margaux 2015', prix:89, col:'#7a1c34', stock0:6},
  {id:'cha', nom:'Chablis 1er Cru 2020', prix:32, col:'#c9a640', stock0:12},
  {id:'cdr', nom:'Côtes du Rhône 2021', prix:14.5, col:'#9a2b45', stock0:24},
];
const ST = {
  envoi:['Envoi…','#8b9099',0], attente:['En attente','#ef8a00',1], confirmee:['Confirmée','#17914f',2],
  expediee:['Expédiée','#2f6fde',3], refusee:['Refusée · remboursée','#e0393e',-1], rejetee:['Rejetée · stock','#e0393e',-1]};
let cart, stock, orders, nextId, busy = 0;
const bottle = c => `<svg width="18" height="44" viewBox="0 0 16 38" aria-hidden="true"><rect x="6" y="0" width="4" height="9" fill="#222"/><rect x="2" y="8" width="12" height="30" rx="4" fill="${c}"/><rect x="3" y="18" width="10" height="9" fill="#fff" opacity=".85"/></svg>`;

function init(){
  cart = {}; stock = {}; orders = []; nextId = 1042;
  WINES.forEach(w => { cart[w.id] = 0; stock[w.id] = w.stock0; });
  $('#log').innerHTML = ''; 
  $$('.pk').forEach(e => e.remove());
  log('API démarrée · écoute sur :3000', '#8b949e');
  render();
}
const items = () => WINES.filter(w => cart[w.id]).map(w => ({...w, q:cart[w.id]}));
function render(){ renderCatalog(); renderCart(); renderOrders(); renderStock(); renderDb(); guide(); }

function renderCatalog(){
  const first = !orders.length && items().length === 0;
  $('#catalog').innerHTML = WINES.map((w,i) => `<div class="wine" style="margin-bottom:8px">${bottle(w.col)}<div class="n"><b>${w.nom}</b><span>${eur(w.prix)}</span></div>
    <div class="qty"><button type="button" data-m="${w.id}" aria-label="Retirer" ${cart[w.id]?'':'disabled'}>−</button><output>${cart[w.id]}</output><button type="button" data-p="${w.id}" aria-label="Ajouter" class="${first&&i===0?'hint':''}">+</button></div></div>`).join('');
}
$('#catalog').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.p) cart[b.dataset.p]++; else if (b.dataset.m && cart[b.dataset.m]) cart[b.dataset.m]--;
  renderCatalog(); renderCart(); guide();
});
function renderCart(){
  const it = items(), n = it.reduce((a,b)=>a+b.q,0), tot = it.reduce((a,b)=>a+b.q*b.prix,0);
  $('#cartTxt').textContent = n ? `Panier : ${n} bouteille${n>1?'s':''}` : 'Panier vide';
  $('#cartTot').textContent = eur(tot); $('#cmd').disabled = !n; $('#cmd').classList.toggle('hint', !!n);
}
function trackBar(l){ return l < 0 ? '' : `<div class="track"><i class="${l>=1?'on':''}"></i><s class="${l>=2?'on':''}"></s><i class="${l>=2?'on':''}"></i><s class="${l>=3?'on':''}"></s><i class="${l>=3?'on':''}"></i></div><div class="tl"><span>Reçue</span><span>Confirmée</span><span>Expédiée</span></div>`; }
function renderOrders(){
  $('#myOrders').innerHTML = orders.length ? [...orders].reverse().map(o => { const [t,c,l] = ST[o.status];
    return `<div class="ord" style="margin-bottom:8px"><div class="top"><b>${o.id ? '#'+o.id : '#····'}</b><span class="badge" style="background:${c}">${t}</span></div>
    <div class="muted" style="font-size:12px">${o.items.map(i=>i.q+' × '+i.nom).join(' · ')} · ${eur(o.total)}</div>${trackBar(l)}
    ${o.track ? `<div style="font-size:12px;margin-top:6px">🚚 Suivi : <b class="mono">${o.track}</b> · livraison J+2</div>` : ''}</div>`; }).join('') : '<div class="empty">Aucune commande pour l\'instant</div>';
  const so = orders.filter(o => o.atSupplier);
  $('#supOrders').innerHTML = so.length ? [...so].reverse().map(o => { const [t,c] = ST[o.status]; let a = '';
    if (o.status === 'attente') a = `<div class="acts"><button type="button" class="btn btn-g btn-sm ${o.busy?'':'hint'}" data-acc="${o.id}" ${o.busy?'disabled':''}>✓ Accepter</button><button type="button" class="btn btn-o btn-sm" data-ref="${o.id}" ${o.busy?'disabled':''}>✕ Refuser</button></div>`;
    if (o.status === 'confirmee') a = `<div class="acts"><button type="button" class="btn btn-k btn-sm ${o.busy?'':'hint'}" data-ship="${o.id}" ${o.busy?'disabled':''}>🚚 Expédier</button></div>`;
    return `<div class="ord ${o.status==='attente'?'new':''}" style="margin-bottom:8px"><div class="top"><b>#${o.id}</b><span class="badge" style="background:${c}">${o.status==='attente'?'Nouvelle':t}</span></div>
    <div style="font-size:12.5px">${o.items.map(i=>i.q+' × '+i.nom).join('<br>')}</div><div class="muted" style="font-size:11.5px;margin-top:3px">Livraison : Rouen (76000) · ${eur(o.total)}</div>${a}</div>`; }).join('') : '<div class="empty">En attente de commandes…</div>';
}
$('#supOrders').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.acc) supplier(+b.dataset.acc, 'confirmee'); else if (b.dataset.ref) supplier(+b.dataset.ref, 'refusee'); else if (b.dataset.ship) supplier(+b.dataset.ship, 'expediee'); });
function renderStock(){
  $('#stock').innerHTML = WINES.map(w => `<div class="stockrow"><span>${w.nom}</span><b style="color:${stock[w.id]<=2?'var(--ko)':'inherit'}">${stock[w.id]}</b><div class="bar"><i style="width:${Math.min(100,stock[w.id]/w.stock0*100)}%;background:${stock[w.id]<=2?'var(--ko)':'var(--ok)'}"></i></div></div>`).join('');
}
let flashId = null;
function renderDb(){
  const rows = orders.filter(o => o.id);
  $('#db').innerHTML = rows.length ? rows.map(o => `<tr class="${o.id===flashId?'flash':''}"><td>${o.id}</td><td>${eur(o.total)}</td><td>${o.status}</td></tr>`).join('') : '<tr><td colspan="3" style="color:var(--mut2)">vide</td></tr>';
  flashId = null;
}
function log(msg, col='#d8dde6'){
  const d = document.createElement('div');
  d.innerHTML = `<span class="t">${new Date().toLocaleTimeString('fr-FR')}</span> <span style="color:${col}">${msg}</span>`;
  $('#log').appendChild(d); $('#log').scrollTop = 1e6;
}
function showJson(){}
const ep = (id, on) => $(id).classList.toggle('on', on);
function spin(d){ busy += d; $('#spin').style.display = busy > 0 ? '' : 'none'; guide(); }
const pk = (a, b, label, col, arc) => PO.lanePacket($('#stage'), a, b, label, col, arc < 0 ? 'req' : 'res');
PO.lanes($('#stage'), [['#pClient','#pApi'], ['#pApi','#pSup']]);

$('#cmd').addEventListener('click', async () => {
  const it = items(); if (!it.length) return;
  const o = {id:null, items:it, total:it.reduce((a,b)=>a+b.q*b.prix,0), status:'envoi'};
  orders.push(o); WINES.forEach(w => cart[w.id] = 0); spin(1); render();
  const body = {client:'visiteur-cesi', lignes: it.map(i => ({vin:i.id, quantite:i.q})), total:+o.total.toFixed(2)};
  showJson('POST /commandes  HTTP/1.1', body);
  await pk('#pClient', '#pApi', 'POST /commandes', C.info, -50);
  ep('#epPost', true); log(`← POST /commandes · ${it.reduce((a,b)=>a+b.q,0)} bouteille(s) · ${eur(o.total)}`, '#7ee787');
  await PO.sleep(500);
  const ko = it.find(i => i.q > stock[i.id]);
  if (ko){
    log(`✗ stock insuffisant : ${ko.nom} (${stock[ko.id]} dispo)`, '#ff7b72'); await PO.sleep(350);
    showJson('HTTP/1.1 409 Conflict', {erreur:'STOCK_INSUFFISANT', vin:ko.id, disponible:stock[ko.id]}, true);
    log('→ 409 Conflict', '#ff7b72'); ep('#epPost', false);
    await pk('#pApi', '#pClient', '409 stock insuffisant', C.ko, 50);
    o.status = 'rejetee'; spin(-1); render(); return;
  }
  log('✓ données validées', '#7ee787'); await PO.sleep(380);
  log('✓ paiement autorisé (banque)', '#7ee787'); await PO.sleep(380);
  o.id = nextId++; o.status = 'attente'; flashId = o.id; renderDb();
  log(`✓ INSERT commande #${o.id} en base`, '#7ee787'); await PO.sleep(300);
  showJson('HTTP/1.1 201 Created', {id:o.id, statut:'en_attente', total:+o.total.toFixed(2)});
  log('→ 201 Created', '#7ee787'); ep('#epPost', false);
  await pk('#pApi', '#pClient', `201 · #${o.id}`, C.ok, 50);
  renderOrders();
  ep('#epHook', true); log(`→ webhook : nouvelle commande #${o.id} pour le fournisseur`, '#79c0ff');
  showJson('POST https://fournisseur.example/webhook', {evenement:'commande.creee', id:o.id});
  await pk('#pApi', '#pSup', 'webhook · commande.creee', C.info, -50);
  ep('#epHook', false); o.atSupplier = true; spin(-1); render();
});

async function supplier(id, statut){
  const o = orders.find(x => x.id === id); o.busy = true; spin(1); renderOrders();
  const lab = {confirmee:'confirmée', refusee:'refusée', expediee:'expédiée'}[statut];
  const col = {confirmee:C.ok, refusee:C.ko, expediee:C.info}[statut];
  showJson(`PATCH /commandes/${id}  HTTP/1.1`, {statut});
  await pk('#pSup', '#pApi', `PATCH statut=${lab}`, C.warn, 50);
  ep('#epPatch', true); log(`← PATCH /commandes/${id} {statut:"${statut}"}`, '#f2cc60'); await PO.sleep(450);
  if (statut === 'confirmee'){ o.items.forEach(i => stock[i.id] -= i.q); renderStock(); log(`✓ stock réservé · #${id} confirmée`, '#7ee787'); }
  if (statut === 'refusee') log(`✓ #${id} refusée · remboursement ${eur(o.total)}`, '#ff7b72');
  if (statut === 'expediee'){ o.track = 'FR-' + (7000 + Math.floor(Math.random()*2999)) + '-' + (1000 + Math.floor(Math.random()*8999)); log(`✓ #${id} expédiée · suivi ${o.track}`, '#7ee787'); }
  o.status = statut; flashId = id; renderDb();
  showJson('HTTP/1.1 200 OK', {id, statut, ...(o.track ? {suivi:o.track} : {})});
  ep('#epPatch', false); log('→ notification au client', '#79c0ff');
  await pk('#pApi', '#pClient', lab + (o.track ? ' · suivi' : ''), col, -50);
  o.busy = false; spin(-1); render();
}

function guide(){
  const wait = orders.some(o => o.status === 'attente' && o.atSupplier && !o.busy), conf = orders.some(o => o.status === 'confirmee' && !o.busy);
  let t;
  if (busy) t = 'Regardez la requête voyager entre les applications et l\'API…';
  else if (wait) t = 'Côté fournisseur (à droite) : acceptez ou refusez la commande.';
  else if (conf) t = 'Côté fournisseur : cliquez sur « Expédier ».';
  else if (items().length) t = 'Cliquez sur « Commander » : la boutique envoie une requête POST à l\'API.';
  else if (orders.length) t = 'Bravo ! Essayez de commander 7 Margaux (stock : 6) pour voir l\'API refuser la commande.';
  else t = 'Ajoutez un vin au panier avec le bouton +.';
  $('#guideTxt').textContent = t;
}
$('#reset').addEventListener('click', () => { if (!busy) init(); });
init();
})();
