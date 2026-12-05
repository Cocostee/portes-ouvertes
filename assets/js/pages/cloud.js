/**
 * Page : Démo 12 · Cloud
 * IaaS, PaaS, SaaS et les géants du marché
 */
(function () {
  'use strict';

PO.shell('cloud');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$, esc} = PO;

/* ---------------- 1. Modèles ---------------- */
const LAYERS = ['🏢 Bâtiment, électricité, climatisation','🌐 Réseau','💾 Stockage','🖥️ Serveurs','🧱 Virtualisation','🐧 Système d\'exploitation','⚙️ Runtime (Node.js, PHP…)','🗄️ Données','📱 Application'];
const MODELS = [
  {id:'onprem', name:'Sur site', sub:'On-premise', prov:0, pz:'🏠', pizza:'Pizza faite maison : vous achetez le four, la farine, vous cuisinez.',
   txt:'L\'entreprise achète ses serveurs et les installe dans sa propre salle. Contrôle total, mais tout est à sa charge : pannes, climatisation, mises à jour, sécurité physique.', ex:'La salle serveurs d\'une banque, d\'un hôpital, ou d\'un campus.'},
  {id:'iaas', name:'IaaS', sub:'Infrastructure as a Service', prov:5, pz:'🛒', pizza:'Pizza à emporter à cuire : la pâte est prête, vous la cuisez chez vous.',
   txt:'On loue des machines virtuelles. Le fournisseur gère le matériel, vous gérez le système, les mises à jour et l\'appli.', ex:'AWS EC2, Azure Virtual Machines, Google Compute Engine, OVHcloud Public Cloud.'},
  {id:'paas', name:'PaaS', sub:'Platform as a Service', prov:7, pz:'🛵', pizza:'Pizza livrée : vous mettez juste la table.',
   txt:'On envoie son code, la plateforme s\'occupe de l\'exécuter, de le mettre à l\'échelle et de le mettre à jour. Vous gérez l\'appli et ses données.', ex:'Azure App Service, Google App Engine, AWS Elastic Beanstalk, Heroku, Vercel.'},
  {id:'saas', name:'SaaS', sub:'Software as a Service', prov:9, pz:'🍽️', pizza:'Pizza au restaurant : vous n\'avez plus qu\'à manger.',
   txt:'On utilise directement un logiciel en ligne, avec un abonnement. Rien à installer, rien à maintenir.', ex:'Gmail, Microsoft 365, Salesforce, Notion, Spotify.'},
];
let model = MODELS[1];
$('#stack').innerHTML = LAYERS.map(l => `<div class="lay"><span>${l}</span><span class="who"></span></div>`).join('');
function renderModel(){
  $('#mtabs').innerHTML = MODELS.map(m => `<button type="button" class="${m===model?'on':''}" data-m="${m.id}"><b>${m.name}</b><small>${m.sub}</small></button>`).join('');
  $$('#stack .lay').forEach((el, i) => setTimeout(() => { const prov = i < model.prov; el.classList.toggle('prov', prov); el.querySelector('.who').textContent = prov ? 'Fournisseur' : 'Vous'; }, PO.reduce ? 0 : i * 70));
  $('#mdesc').innerHTML = `<span class="pz">${model.pz}</span><h3>${model.name}</h3><p style="margin:0">${model.txt}</p><div class="note" style="font-size:13.5px">${model.pizza}</div><p style="margin:0;font-size:13.5px"><b>Exemples :</b> ${model.ex}</p>`;
}
$('#mtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; model = MODELS.find(m => m.id === b.dataset.m); renderModel(); });
renderModel();

/* ---------------- 2. Marché ---------------- */
const MK = [['AWS (Amazon)',26,'#ff9900'],['Microsoft Azure',19,'#0078d4'],['Google Cloud',16,'#34a853'],['Tous les autres',39,'#c9c9c9']];
$('#bars').innerHTML = MK.map(([n,v,c]) => `<div class="br"><span>${n}</span><div class="t"><i style="background:${c}" data-w="${v/40*100}"></i></div><span class="v" data-v="${v}">0 %</span></div>`).join('');
let mkDone = false;
function animMarket(){ if (mkDone) return; mkDone = true;
  $$('#bars i').forEach(i => i.style.width = i.dataset.w + '%');
  $$('#bars .v').forEach(el => { const v = +el.dataset.v, t0 = performance.now(); const f = now => { const q = Math.min(1, (now - t0) / 1400); el.textContent = Math.round(v * q) + ' %'; if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting){ animMarket(); o.disconnect(); } }), {threshold:.3}).observe($('#mk')); else animMarket();

/* ---------------- 3. Comparateur ---------------- */
const PROV = [['AWS','#ff9900'],['Microsoft Azure','#0078d4'],['Google Cloud','#34a853'],['OVHcloud','#123f6d',true],['Scaleway','#4f0599',true]];
const NEEDS = {
  vm:{l:'🖥️ Machine virtuelle', d:'Un serveur virtuel loué à l\'heure.', s:['EC2','Virtual Machines','Compute Engine','Public Cloud Instances','Instances']},
  k8s:{l:'☸️ Kubernetes managé', d:'Le control plane géré pour vous.', s:['EKS','AKS','GKE','Managed Kubernetes','Kapsule']},
  fn:{l:'⚡ Serverless', d:'Du code qui s\'exécute à la demande, facturé à l\'appel.', s:['Lambda','Azure Functions','Cloud Run functions','—','Serverless Functions']},
  obj:{l:'🪣 Stockage de fichiers', d:'Des fichiers (images, sauvegardes…) en quantité illimitée.', s:['S3','Blob Storage','Cloud Storage','Object Storage','Object Storage']},
  sql:{l:'🗄️ Base SQL managée', d:'PostgreSQL ou MySQL sauvegardés et mis à jour pour vous.', s:['RDS','Azure Database','Cloud SQL','Managed Databases','Managed Database']},
};
let need = 'vm';
function renderNeeds(){
  $('#needs').innerHTML = Object.entries(NEEDS).map(([k,n]) => `<button type="button" data-n="${k}" class="${k===need?'on':''}">${n.l}</button>`).join('');
  $('#provs').innerHTML = PROV.map(([n,c,fr], i) => `<div class="pv flip" style="--c:${c};animation-delay:${i*80}ms"><span class="nm">${n}</span><span class="sv">${NEEDS[need].s[i]}</span>${fr?'<span class="fr">🇫🇷 Français</span>':''}<small>${NEEDS[need].s[i] === '—' ? 'Pas d\'équivalent direct' : NEEDS[need].d}</small></div>`).join('');
}
$('#needs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; need = b.dataset.n; renderNeeds(); });
renderNeeds();

/* ---------------- 4. Architecture ---------------- */
const IC = (x,y,k) => ({x,y,w:150,h:56,i:'🖥️',t:'Serveur '+k,s:'0,10 €/h',c:'#FBE216'});
const DEF = {
  zones:[{x:330,y:24,w:655,h:520,l:'Région Paris (eu-west-3)'},{x:345,y:150,w:300,h:380,l:'Zone A'},{x:670,y:150,w:300,h:380,l:'Zone B'}],
  nodes:{
    users:{x:15,y:80,w:150,h:100,i:'🌍',t:'Clients',s:['partout en France'],c:'#8b9099'},
    cdn:{x:15,y:300,w:150,h:100,i:'⚡',t:'CDN',s:['images en cache'],c:'#7d70b5'},
    lb:{x:560,y:50,w:190,h:72,i:'⚖️',t:'Load balancer',s:'répartit le trafic',c:'#e0393e'},
    a1:IC(370,185,'A1'), a2:IC(370,255,'A2'), a3:IC(370,325,'A3'),
    b1:IC(800,185,'B1'), b2:IC(800,255,'B2'), b3:IC(800,325,'B3'),
    dbA:{x:370,y:430,w:250,h:80,i:'🗄️',t:'BD principale',s:'PostgreSQL managé',c:'#17914f'},
    dbB:{x:700,y:430,w:250,h:80,i:'🗄️',t:'BD réplique',s:'copie en temps réel',c:'#17914f'}},
  edges:[['users','lb'],['users','cdn'],['lb','a1'],['lb','b1'],['dbA','dbB']]};
let flow, active, azDown, abusy = false;
function aReset(){ flow = new PO.Flow($('#asvg'), DEF); active = ['a1','a2','b1']; azDown = false; flow.nodeEl.dbB.querySelector('.t').textContent = 'BD réplique'; flow.nodeEl.dbA.querySelector('.t').textContent = 'BD principale'; paint(); $('#cDb').textContent = 'principale A'; }
function paint(){ ['a1','a2','a3','b1','b2','b3'].forEach(k => flow.nodeEl[k].classList.toggle('dim', !active.includes(k))); ['a1','a2','a3','dbA'].forEach(k => flow.nodeEl[k].classList.toggle('down', azDown));
  $('#cN').textContent = active.length; $('#cH').textContent = (active.length * .1).toFixed(2).replace('.', ',') + ' €/h'; }
const dbMain = () => azDown ? 'dbB' : 'dbA';
async function req(i, label){ const s = active[i % active.length]; await flow.hop('users','lb', label, '#8b9099'); await flow.hop('lb', s, '', '#e0393e'); await flow.hop(s, dbMain(), '', '#17914f'); }
function cap(n,t){ $('#aN').textContent = n; $('#aT').textContent = t; }
const SC = {
  async normal(){ cap('Trafic', 'Les images viennent du CDN, au plus près du client ; les pages passent par le load balancer qui répartit entre les serveurs des deux zones.');
    await flow.hop('users','cdn','GET logo.png','#7d70b5'); await flow.hop('cdn','users','depuis le cache','#7d70b5');
    await Promise.all([0,1,2].map(async i => { await PO.sleep(i*350); await req(i, i ? '' : 'GET /produits'); }));
    cap('✓', 'Chaque serveur a reçu une requête, la base de données centralise tout et se copie en continu dans la zone B.');
    await flow.hop('dbA', 'dbB', 'réplication', '#17914f'); },
  async peak(){ cap('📈 Pic', 'Black Friday : le trafic est multiplié par 5, les serveurs saturent…');
    await Promise.all([0,1,2,3].map(async i => { await PO.sleep(i*200); await flow.hop('users','lb', i ? '' : '×5 requêtes', '#e0393e'); }));
    const add = ['a2','a3','b2','b3'].filter(k => !active.includes(k) && !(azDown && k[0] === 'a'));
    cap('Autoscaling', `L'autoscaling démarre ${add.length} serveur(s) de plus, en une minute, sans rien acheter.`);
    for (const k of add){ active.push(k); paint(); flow.say(k, '+ démarré', '#17914f', 700); await PO.sleep(450); }
    await Promise.all(active.map(async (k, i) => { await PO.sleep(i*150); await flow.hop('lb', k, '', '#e0393e'); }));
    cap('✓', `${active.length} serveurs encaissent le pic. Quand il retombe, ils sont arrêtés et la facture redescend.`);
    await PO.sleep(1600); active = active.slice(0, azDown ? 2 : 3).filter(k => !(azDown && k[0] === 'a')); if (!active.length) active = ['b1','b2']; paint(); cap('📉', 'Retour au calme : les serveurs en trop sont éteints.'); },
  async az(){ if (azDown) return;
    cap('🔥 Incendie', 'Le datacenter de la zone A brûle (c\'est arrivé à OVHcloud à Strasbourg en 2021). Tous ses serveurs et sa base tombent.');
    azDown = true; active = active.filter(k => k[0] === 'b'); paint(); await PO.sleep(900);
    cap('Bascule', 'La réplique de la zone B devient la base principale (failover automatique) et le load balancer n\'envoie plus rien vers A.');
    flow.nodeEl.dbB.querySelector('.t').textContent = 'BD principale ✓'; $('#cDb').textContent = 'principale B (failover)'; flow.say('dbB','promue principale','#17914f', 1100); await PO.sleep(1100);
    if (active.length < 2){ for (const k of ['b2','b3']) if (!active.includes(k)){ active.push(k); paint(); flow.say(k,'+ démarré','#17914f',600); await PO.sleep(400); if (active.length >= 3) break; } }
    await Promise.all([0,1,2].map(async i => { await PO.sleep(i*350); await req(i, i ? '' : 'GET /produits'); }));
    cap('✓', 'Le site n\'a jamais cessé de fonctionner. C\'est pour ça qu\'on répartit toujours une appli sur plusieurs zones.'); },
  async reset(){ aReset(); cap('Prêt', 'Lancez un scénario.'); },
};
$('#abar').addEventListener('click', async e => { const b = e.target.closest('button[data-a]'); if (!b || abusy) return; abusy = true; $$('#abar button[data-a]').forEach(x => x.disabled = true);
  try { await SC[b.dataset.a](); } finally { abusy = false; $$('#abar button[data-a]').forEach(x => x.disabled = false); } });
aReset();

/* ---------------- 5. Régions ---------------- */
const REG = [['🇫🇷 Paris','eu-west-3',6],['🇬🇧 Londres','eu-west-2',11],['🇩🇪 Francfort','eu-central-1',16],['🇺🇸 Virginie','us-east-1',82],['🇧🇷 São Paulo','sa-east-1',190],['🇯🇵 Tokyo','ap-northeast-1',235],['🇦🇺 Sydney','ap-southeast-2',290]];
$('#pings').innerHTML = REG.map(([n,c,ms], i) => `<div class="pg" data-i="${i}"><span><b>${n}</b><br><small class="muted mono">${c}</small></span><div class="t"><i></i><s></s></div><span class="ms">– ms</span></div>`).join('');
function ping(i){ const row = $$('#pings .pg')[i], ms = REG[i][2], w = ms / 300 * 100, dot = row.querySelector('s'), bar = row.querySelector('i');
  bar.style.width = '0'; const dur = (500 + ms * 6) / PO.speed;
  return Promise.all([dot.animate([{left:'-14px'},{left:`calc(${w}% - 12px)`},{left:'-14px'}], {duration:dur, easing:'ease-in-out'}).finished,
    bar.animate([{width:'0'},{width:w+'%'}], {duration:dur, fill:'forwards'}).finished]).then(() => { bar.style.width = w + '%'; row.querySelector('.ms').textContent = ms + ' ms'; }); }
$('#pings').addEventListener('click', e => { const r = e.target.closest('.pg'); if (r) ping(+r.dataset.i); });
$('#pingAll').addEventListener('click', () => REG.forEach((_, i) => setTimeout(() => ping(i), i * 150)));
})();
