/**
 * Page : Démo 08 · Architectures
 * Front + API, microservices, client lourd
 */
(function () {
  'use strict';

PO.shell('archi');
const {$, $$} = PO;
const C = {k:'#111', y:'#e0c400', lav:'#7d70b5', ok:'#17914f', ko:'#e0393e', info:'#2f6fde', warn:'#ef8a00', slate:'#526E7A', grey:'#8b9099'};
const H = (f,t,l,c) => ({f,t,l,c});
const TABS = [
{ id:'bac2', lv:'Bac+2', name:'Front + API', desc:'Client / serveur simple, une API monolithe',
  zones:[{x:30,y:150,w:440,h:260,l:'Client · navigateur'},{x:510,y:150,w:470,h:260,l:'Serveur'}],
  nodes:{
    user:{x:50,y:225,w:150,h:110,i:'👤',t:'Utilisateur',s:['clique'],c:C.grey},
    front:{x:250,y:210,w:195,h:140,i:'🖥️',t:'Front-end',s:['HTML · CSS · JS','React / Vue'],c:C.info},
    api:{x:540,y:210,w:195,h:140,i:'⚙️',t:'API REST',s:['monolithe','Node · Symfony'],c:'#FBE216'},
    db:{x:790,y:215,w:170,h:130,i:'🗄️',t:'Base de données',s:['MySQL','PostgreSQL'],c:C.ok}},
  edges:[['user','front'],['front','api'],['api','db']],
  scen:{ main:{label:'▶ Passer une commande', steps:[
    {say:"L'utilisateur clique sur « Commander » dans la page.", hops:[H('user','front','clic',C.grey)]},
    {say:"Le front envoie une requête HTTP à l'API, avec les données en JSON.", hops:[H('front','api','POST /commandes {JSON}',C.info)]},
    {say:"L'API exécute la logique métier : contrôleur, service, validation.", self:['api','contrôle + règles métier',C.k]},
    {say:"L'API enregistre la commande en base avec une requête SQL.", hops:[H('api','db','INSERT INTO commandes',C.slate)]},
    {say:"La base confirme et renvoie l'identifiant.", hops:[H('db','api','OK · id = 1042',C.ok)]},
    {say:"L'API répond au front : statut 201 + JSON.", hops:[H('api','front','201 Created',C.ok)]},
    {say:"Le front met à jour l'écran : « Commande confirmée ! »", hops:[H('front','user','✓ confirmée',C.ok)]},
  ]}}},
{ id:'bac5', lv:'Bac+5', name:'Microservices', desc:'Services indépendants qui communiquent par événements',
  zones:[{x:395,y:22,w:590,h:526,l:'Cluster Kubernetes · 1 service = 1 conteneur'}],
  nodes:{
    web:{x:15,y:110,w:155,h:70,i:'🖥️',t:'App web',s:'React',c:C.info},
    mob:{x:15,y:385,w:155,h:70,i:'📱',t:'App mobile',s:'Expo',c:C.info},
    gw:{x:205,y:210,w:165,h:140,i:'🚪',t:'API Gateway',s:['routage · auth','limite de débit'],c:'#AFA5D1'},
    auth:{x:418,y:52,w:160,h:76,i:'🔐',t:'Auth',s:'JWT · Redis',c:C.slate},
    cata:{x:418,y:150,w:160,h:76,i:'📚',t:'Catalogue',s:'MongoDB',c:C.slate},
    ord:{x:418,y:250,w:150,h:100,i:'🧾',t:'Commandes',s:['PostgreSQL','(sa propre base)'],c:'#FBE216'},
    bus:{x:592,y:250,w:188,h:100,i:'📨',t:'Bus d\'événements',s:['Kafka · RabbitMQ'],c:C.warn},
    pay:{x:808,y:120,w:160,h:76,i:'💳',t:'Paiement',s:'PostgreSQL',c:C.slate},
    stock:{x:808,y:262,w:160,h:76,i:'📦',t:'Stock',s:'MySQL',c:C.slate},
    notif:{x:808,y:404,w:160,h:76,i:'🔔',t:'Notifications',s:'push · e-mail',c:C.slate}},
  edges:[['web','gw'],['mob','gw'],['gw','auth'],['gw','cata'],['gw','ord'],['ord','bus'],['bus','pay'],['bus','stock'],['bus','notif']],
  extra:true,
  scen:{ main:{label:'▶ Passer une commande', steps:[
    {say:"L'app web envoie la commande à la passerelle (API Gateway), avec un jeton JWT.", hops:[H('web','gw','POST /commandes + JWT',C.info)]},
    {say:"La passerelle demande au service Auth si le jeton est valide.", hops:[H('gw','auth','vérifier le jeton',C.lav)]},
    {say:"Auth répond : utilisateur authentifié.", hops:[H('auth','gw','✓ valide',C.ok)]},
    {say:"La passerelle route la requête vers le service Commandes.", hops:[H('gw','ord','→ Commandes',C.lav)]},
    {say:"Le service Commandes enregistre dans SA base. Aucun autre service n'y touche.", self:['ord','INSERT (base dédiée)',C.k]},
    {say:"Il publie l'événement « CommandeCréée » et répond tout de suite (202 : acceptée, traitement en cours).", hops:[H('ord','bus','CommandeCréée',C.warn), H('ord','gw','202 Accepted',C.ok)]},
    {say:"La passerelle renvoie la réponse à l'app web.", hops:[H('gw','web','202 · #1042',C.ok)]},
    {say: () => stockDown ? "Le bus distribue l'événement. Stock est en panne : son message reste en file d'attente, rien n'est perdu." : "Le bus distribue l'événement à tous les services abonnés, en parallèle.",
     hops: () => [H('bus','pay','CommandeCréée',C.warn), H('bus','notif','CommandeCréée',C.warn)].concat(stockDown ? [] : [H('bus','stock','CommandeCréée',C.warn)]),
     self: () => stockDown ? ['bus','📥 message gardé pour Stock',C.warn] : null},
    {say: () => stockDown ? "Paiement valide. Stock attendra son redémarrage : le reste continue de fonctionner." : "Chaque service fait son travail et publie à son tour un événement.",
     hops: () => [H('pay','bus','PaiementValidé',C.ok)].concat(stockDown ? [] : [H('stock','bus','StockRéservé',C.ok)])},
    {say:"Le service Notifications envoie une notification push sur le mobile du client.", hops:[H('notif','mob','🔔 Commande confirmée',C.ok)]},
  ]}}},
{ id:'lourd', lv:'Client lourd', name:'Application lourde', desc:'Logiciel installé sur chaque poste',
  zones:[{x:20,y:120,w:340,h:330,l:'Poste client · logiciel installé'},{x:440,y:40,w:540,h:300,l:'Serveur de l\'entreprise'}],
  nodes:{
    ui:{x:45,y:160,w:290,h:70,i:'🪟',t:'Interface graphique',s:'WPF · WinForms · JavaFX',c:C.info},
    logic:{x:45,y:255,w:290,h:70,i:'🧠',t:'Logique métier locale',s:'C# / Java · calculs sur le PC',c:'#FBE216'},
    cache:{x:45,y:350,w:290,h:70,i:'💾',t:'Cache local',s:'SQLite · hors-ligne',c:C.grey},
    api:{x:470,y:150,w:190,h:120,i:'⚙️',t:'Serveur d\'appli',s:['(3-tiers)','.NET · Java EE'],c:'#AFA5D1'},
    db:{x:780,y:140,w:175,h:130,i:'🗄️',t:'BD centrale',s:['SQL Server','Oracle'],c:C.ok},
    upd:{x:455,y:430,w:225,h:90,i:'⬆️',t:'Serveur de mises à jour',s:'MSI · ClickOnce',c:C.warn},
    pc2:{x:780,y:395,w:175,h:55,i:'💻',t:'Poste 2',s:'',c:C.grey},
    pc3:{x:780,y:470,w:175,h:55,i:'💻',t:'Poste 3',s:'',c:C.grey}},
  edges:[['ui','logic'],['logic','cache'],['logic','api'],['api','db'],['upd','logic'],['upd','pc2'],['upd','pc3']],
  scen:{
   tiers3:{label:'▶ 3-tiers (via serveur)', steps:[
    {say:"L'employé saisit la commande dans le formulaire du logiciel.", self:['ui','saisie formulaire',C.info]},
    {say:"Le logiciel valide tout de suite, sur le PC, sans réseau : c'est instantané.", hops:[H('ui','logic','valider()',C.info)]},
    {say:"La commande est d'abord gardée dans le cache local, au cas où le réseau coupe.", hops:[H('logic','cache','sauvegarde locale',C.k)]},
    {say:"Le logiciel synchronise avec le serveur d'application.", hops:[H('logic','api','sync HTTP / gRPC',C.k)]},
    {say:"Le serveur d'application écrit dans la base centrale.", hops:[H('api','db','INSERT',C.lav)]},
    {say:"La confirmation revient au serveur…", hops:[H('db','api','OK',C.ok)]},
    {say:"…puis au logiciel, qui marque la commande comme synchronisée.", hops:[H('api','logic','✓ synchronisé',C.ok)]},
    {say:"L'écran affiche la commande validée.", hops:[H('logic','ui','✓ affichée',C.ok)]},
   ]},
   tiers2:{label:'▶ 2-tiers (base en direct)', steps:[
    {say:"Variante historique : le logiciel parle DIRECTEMENT à la base de données.", hops:[H('ui','logic','valider()',C.info)]},
    {say:"Requête SQL envoyée depuis le poste. ⚠ Les identifiants de la base sont présents sur chaque PC.", hops:[H('logic','db','SQL direct',C.ko)]},
    {say:"La base répond directement au poste.", hops:[H('db','logic','résultat',C.ok)]},
    {say:"Simple, mais moins sûr et difficile à faire évoluer : d'où le passage au 3-tiers.", hops:[H('logic','ui','✓ affichée',C.ok)]},
   ]},
   update:{label:'▶ Déployer une mise à jour', steps:[
    {say:"Nouvelle version v2.1 publiée sur le serveur de mises à jour.", self:['upd','v2.1 disponible',C.warn]},
    {say:"Elle doit être installée sur CHAQUE poste : c'est la grosse contrainte du client lourd.", hops:[H('upd','logic','installer v2.1',C.warn),H('upd','pc2','installer v2.1',C.warn),H('upd','pc3','installer v2.1',C.warn)]},
    {say:"Tous les postes sont à jour… s'ils étaient allumés et connectés.", self:['pc3','✓ v2.1',C.ok]},
   ]}}},
];

let tab = TABS[0], scenKey, running = false, stepIdx = 0, stockDown = false, queued = 0, flow;
const val = v => typeof v === 'function' ? v() : v;
const steps = () => tab.scen[scenKey].steps;

function renderTabs(){
  $('#tabs').innerHTML = TABS.map(t => `<button type="button" class="${t===tab?'on':''}" data-t="${t.id}" aria-pressed="${t===tab}"><span class="tag" style="align-self:flex-start">${t.lv}</span><b>${t.name}</b><small>${t.desc}</small></button>`).join('');
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !running) select(b.dataset.t); });

function select(id){
  tab = TABS.find(t => t.id === id); scenKey = Object.keys(tab.scen)[0]; stepIdx = 0; stockDown = false; queued = 0;
  flow = new PO.Flow($('#dia'), tab);
  renderTabs(); renderBar(); renderSteps(); caption('Prêt', 'Choisissez un scénario et cliquez sur ▶.'); prog(0);
  $('#legend').innerHTML = '<span><i style="background:#2f6fde"></i>requête</span><span><i style="background:#17914f"></i>réponse / succès</span><span><i style="background:#ef8a00"></i>événement</span><span><i style="background:#e0393e"></i>risque</span>';
  try { history.replaceState(null, '', '#' + id); } catch(e){}
}
function renderBar(){
  const sc = Object.entries(tab.scen).map(([k,s]) => `<button type="button" class="btn ${k===scenKey?'btn-y':'btn-o'} btn-sm" data-s="${k}">${s.label}</button>`).join('');
  const ex = tab.extra ? `<button type="button" class="btn btn-sm ${stockDown?'btn-g':'btn-r'}" id="panne">${stockDown ? '🔧 Rétablir Stock' : '💥 Panne du service Stock'}</button>` : '';
  $('#bar').innerHTML = sc + `<button type="button" class="btn btn-k btn-sm" id="next">⏭ Pas à pas</button>` + ex + `<span class="sp"></span><span class="muted" style="font-size:12px">Vitesse</span><div class="speed" data-speed></div>`;
  PO.speedControl($('[data-speed]', $('#bar')));
}
$('#bar').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || running || b.closest('.speed')) return;
  if (b.dataset.s){ scenKey = b.dataset.s; stepIdx = 0; renderBar(); renderSteps(); await runAll(); }
  else if (b.id === 'next') await runNext();
  else if (b.id === 'panne') await togglePanne();
});
function renderSteps(){
  $('#steps').innerHTML = steps().map((s,i) => `<li data-i="${i}" class="${i<stepIdx?'done':''} ${i===stepIdx && running?'cur':''}">${val(s.say)}</li>`).join('');
}
$('#steps').addEventListener('click', async e => { const li = e.target.closest('li'); if (!li || running) return; running = true; lock(true); await runStep(+li.dataset.i); running = false; lock(false); stepIdx = +li.dataset.i + 1; renderSteps(); });
function caption(n, t){ $('#capN').textContent = n; $('#capT').textContent = t; }
function prog(f){ $('#prog').style.width = (f*100) + '%'; }
function lock(on){ $$('#bar button, #tabs button').forEach(b => { if (!b.closest('.speed')) b.disabled = on; }); }

async function runStep(i){
  const s = steps()[i]; stepIdx = i; running = true; renderSteps();
  caption('Étape ' + (i+1), val(s.say)); prog((i+.5)/steps().length);
  const hops = val(s.hops) || [], self = val(s.self);
  await Promise.all([...hops.map(h => flow.hop(h.f, h.t, h.l, h.c)), self ? flow.say(...self) : null]);
  if (tab.id === 'bac5' && stockDown && i === 7) queued++;
  prog((i+1)/steps().length);
  await PO.sleep(380);
}
async function runAll(){
  running = true; lock(true);
  for (let i = 0; i < steps().length; i++) await runStep(i);
  stepIdx = steps().length; running = false; lock(false); renderSteps();
  caption('✓ Fini', 'Scénario terminé. Essayez un autre scénario ou une autre architecture.');
}
async function runNext(){
  if (stepIdx >= steps().length) stepIdx = 0;
  running = true; lock(true); await runStep(stepIdx); running = false; lock(false);
  stepIdx++; renderSteps(); if (stepIdx >= steps().length) caption('✓ Fini', 'Scénario terminé.');
}
async function togglePanne(){
  if (!stockDown){
    stockDown = true; flow.nodeEl.stock.classList.add('down'); renderBar(); renderSteps();
    caption('💥 Panne', "Le service Stock est en panne. Relancez une commande : le reste de l'application continue de fonctionner !");
    return;
  }
  stockDown = false; flow.nodeEl.stock.classList.remove('down'); renderBar(); renderSteps();
  if (queued){
    running = true; lock(true);
    caption('🔧 Reprise', `Stock redémarre et lit les ${queued} message(s) restés en file : aucune commande n'est perdue.`);
    await flow.hop('bus','stock',`${queued} × CommandeCréée`,C.warn);
    await flow.hop('stock','bus','StockRéservé',C.ok);
    queued = 0; running = false; lock(false);
  } else caption('🔧', 'Le service Stock est de nouveau opérationnel.');
}
const start = location.hash.slice(1);
select(TABS.some(t => t.id === start) ? start : 'bac2');
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (!running && h !== tab.id && TABS.some(t => t.id === h)) select(h); });
})();
