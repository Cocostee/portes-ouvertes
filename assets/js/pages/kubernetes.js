/**
 * Page : Démo 14 · Kubernetes
 * Un cluster qui se répare tout seul
 */
(function () {
  'use strict';

PO.shell('k8s');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$, esc} = PO, E = PO.svgEl, svg = $('#svg');
const V = {v1:'#2f6fde', v2:'#17914f'};

/* ---------- Décor statique ---------- */
const B = {
  kubectl:{x:20,y:45,w:165,h:90,i:'👩‍💻',t:'kubectl',s:'le développeur',c:'#111'},
  api:{x:245,y:45,w:180,h:90,i:'🚪',t:'API server',s:'porte d\'entrée',c:'#FBE216'},
  etcd:{x:450,y:45,w:180,h:90,i:'🗃️',t:'etcd',s:'état du cluster',c:'#7d70b5'},
  sched:{x:655,y:45,w:180,h:90,i:'🧩',t:'Scheduler',s:'place les pods',c:'#526E7A'},
  ctrl:{x:860,y:45,w:205,h:90,i:'🔁',t:'Controllers',s:'réparent l\'écart',c:'#ef8a00'},
  users:{x:20,y:340,w:165,h:90,i:'🌍',t:'Utilisateurs',s:'navigateurs',c:'#8b9099'},
  svc:{x:20,y:525,w:165,h:110,i:'🔀',t:'Service',s:'+ Gateway HTTPS',c:'#e0393e'},
};
const NB = i => ({x:395 + i*232, y:312, w:215, h:362});
const SLOT = (i, j) => { const n = NB(i); return {x:n.x + 11 + (j%2)*101, y:n.y + 50 + Math.floor(j/2)*104, w:92, h:92}; };
const ctr = r => [r.x + r.w/2, r.y + r.h/2];
const zone = (x,y,w,h,l) => { const g = E('g',{class:'fz'},svg); E('rect',{x,y,width:w,height:h},g); const lg = E('g',{class:'lbl'},g); const t = E('text',{x:x+12,y:y+4},lg); t.textContent = l; const tw = t.getComputedTextLength(); lg.insertBefore(E('rect',{x,y:y-9,width:tw+24,height:20,rx:10}), t); };
const defs = E('defs',{},svg), fl = E('filter',{id:'glow',x:'-50%',y:'-50%',width:'200%',height:'200%'},defs);
E('feGaussianBlur',{stdDeviation:4,result:'b'},fl); const mg = E('feMerge',{},fl); E('feMergeNode',{in:'b'},mg); E('feMergeNode',{in:'SourceGraphic'},mg);
zone(230,22,855,178,'Control plane');
zone(385,288,700,400,'Workers');
const edgeG = E('g',{},svg);
const line = (a,b) => E('path',{class:'fe',d:curve(a,b)},edgeG);
const rail = pts => E('path',{class:'fe',d:poly(pts)},edgeG);
/* tracé orthogonal à coins arrondis : pas de croisement entre les traits */
function poly(pts, r = 10){
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++){
    const [px,py] = pts[i-1], [x,y] = pts[i], [nx,ny] = pts[i+1];
    const l1 = Math.hypot(x-px,y-py), l2 = Math.hypot(nx-x,ny-y), k = Math.min(r, l1/2, l2/2);
    d += ` L${x-(x-px)/l1*k},${y-(y-py)/l1*k} Q${x},${y} ${x+(nx-x)/l2*k},${y+(ny-y)/l2*k}`;
  }
  const [lx,ly] = pts[pts.length-1]; return d + ` L${lx},${ly}`;
}
function curve([x1,y1],[x2,y2]){ const dx = x2-x1, dy = y2-y1, h = Math.abs(dx) >= Math.abs(dy); return `M${x1},${y1} C${h?[x1+dx*.45,y1]:[x1,y1+dy*.45]} ${h?[x2-dx*.45,y2]:[x2,y2-dy*.45]} ${x2},${y2}`; }
const R = id => B[id], right = r => [r.x+r.w+4, r.y+r.h/2], left = r => [r.x-4, r.y+r.h/2], bottom = r => [r.x+r.w/2, r.y+r.h+4], topOf = r => [r.x+r.w/2, r.y-4];
const BUS = 170, TRUNK = 244;
const cx = r => r.x + r.w/2, bot = r => r.y + r.h + 4;
/* routes : toujours des lignes droites horizontales / verticales */
const ROUTE = {
  'kubectl>api': () => [right(B.kubectl), left(B.api)],
  'api>etcd':    () => [right(B.api), left(B.etcd)],
  'api>sched':   () => [[cx(B.api), bot(B.api)], [cx(B.api), BUS], [cx(B.sched), BUS], [cx(B.sched), bot(B.sched)]],
  'api>ctrl':    () => [[cx(B.api), bot(B.api)], [cx(B.api), BUS], [cx(B.ctrl), BUS], [cx(B.ctrl), bot(B.ctrl)]],
  'users>svc':   () => [bottom(B.users), topOf(B.svc)],
};
const toNode = i => [[cx(B.api), bot(B.api)], [cx(B.api), TRUNK], [cx(NB(i)), TRUNK], [cx(NB(i)), NB(i).y - 4]];
const svcY = B.svc.y + B.svc.h/2;
rail(ROUTE['kubectl>api']()); rail(ROUTE['api>etcd']());
rail([[cx(B.api), bot(B.api)], [cx(B.api), BUS], [cx(B.ctrl), BUS]]);
rail([[cx(B.sched), bot(B.sched)], [cx(B.sched), BUS]]); rail([[cx(B.ctrl), bot(B.ctrl)], [cx(B.ctrl), BUS]]);
rail([[cx(B.api), BUS], [cx(B.api), TRUNK], [cx(NB(2)), TRUNK]]);
[0,1,2].forEach(i => rail([[cx(NB(i)), TRUNK], [cx(NB(i)), NB(i).y - 4]]));
rail(ROUTE['users>svc']());
rail([right(B.svc), [NB(0).x - 4, svcY]]);

const boxG = E('g',{},svg), boxEl = {};
for (const [id, n] of Object.entries(B)){
  const g = E('g',{class:'fn',style:`--c:${n.c}`},boxG); boxEl[id] = g;
  E('rect',{class:'box',x:n.x,y:n.y,width:n.w,height:n.h,rx:4},g); E('rect',{class:'band',x:n.x,y:n.y,width:n.w,height:6,fill:n.c},g);
  const cy = n.y + n.h/2 + 3; E('text',{class:'i',x:n.x+14,y:cy+8},g).textContent = n.i;
  E('text',{class:'t',x:n.x+50,y:cy-3},g).textContent = n.t; E('text',{class:'s',x:n.x+50,y:cy+14},g).textContent = n.s;
}
const nodeEl = [0,1,2].map(i => { const n = NB(i), g = E('g',{class:'node'},svg);
  E('rect',{class:'box',x:n.x,y:n.y,width:n.w,height:n.h,rx:4},g);
  E('text',{class:'t',x:n.x+14,y:n.y+24},g).textContent = `🖥️ node-${i+1}`;
  E('text',{class:'k',x:n.x+14,y:n.y+40},g).textContent = 'kubelet · containerd';
  return g; });
const podG = E('g',{},svg), fxG = E('g',{},svg);

/* ---------- Paquets animés ---------- */
function hit(g){ if (!g) return; g.classList.remove('hit'); void g.getBBox(); g.classList.add('hit'); }
function pill(text, color){ const g = E('g',{class:'fpk'},fxG), r = E('rect',{rx:11,height:22,fill:color},g), t = E('text',{class:'lab'},g); t.textContent = text; const w = t.getComputedTextLength()+18; r.setAttribute('width', w);
  g.place = (x,y) => { r.setAttribute('x',x-w/2); r.setAttribute('y',y); t.setAttribute('x',x-w/2+9); t.setAttribute('y',y+15); }; return g; }
function shot(a, b, label, color='#111', target){
  return new Promise(res => {
    const p = E('path',{d:Array.isArray(a[0]) ? poly(a) : curve(a,b),fill:'none',stroke:color,'stroke-width':3,'stroke-linecap':'round',opacity:.9},fxG), L = p.getTotalLength();
    p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
    const dot = E('circle',{r:7,fill:color,stroke:'#fff','stroke-width':2.5,filter:'url(#glow)'},fxG), lab = label ? pill(label, color) : null;
    const dur = 1000 / PO.speed, t0 = performance.now(), ez = q => q<.5 ? 2*q*q : 1-Math.pow(-2*q+2,2)/2;
    const f = now => { const q = PO.reduce ? 1 : Math.min(1,(now-t0)/dur), e = ez(q), pt = p.getPointAtLength(L*e);
      p.style.strokeDashoffset = L*(1-e); dot.setAttribute('cx',pt.x); dot.setAttribute('cy',pt.y); if (lab) lab.place(pt.x, pt.y-36);
      if (q < 1) requestAnimationFrame(f); else { dot.remove(); lab && lab.remove(); p.animate([{opacity:.9},{opacity:0}],{duration:400}).onfinish = () => p.remove(); hit(target); res(); } };
    requestAnimationFrame(f);
  });
}
const go = (a, b, label, color) => { const f = ROUTE[a+'>'+b], r = ROUTE[b+'>'+a];
  const pts = f ? f() : r ? r().slice().reverse() : [ctr(B[a]), ctr(B[b])];
  return shot(pts, null, label, color, boxEl[b] || null); };
function edgeOf(a, b, which){
  const A = B[a], Bb = B[b];
  if (a === 'kubectl' && b === 'api') return which === 'from' ? right(A) : left(Bb);
  if (a === 'api' && b === 'etcd') return which === 'from' ? right(A) : left(Bb);
  if ((a === 'sched' || a === 'ctrl') && b === 'api') return which === 'from' ? bottom(A) : bottom(Bb);
  if (a === 'api' && (b === 'ctrl' || b === 'sched')) return which === 'from' ? bottom(A) : bottom(Bb);
  if (a === 'users' && b === 'svc') return which === 'from' ? bottom(A) : topOf(Bb);
  return which === 'from' ? ctr(A) : ctr(Bb);
}

/* ---------- État du cluster ---------- */
let pods = [], desired = 0, ver = 'v1', busy = false, nodesUp = [true,true,true], seq = 0, cpu = 20, deployed = false;
const rid = () => Math.random().toString(36).slice(2,7);
const live = () => pods.filter(p => p.st !== 'term');
const ready = () => pods.filter(p => p.st === 'run');
function freeSlot(){
  let best = null;
  [0,1,2].forEach(i => { if (!nodesUp[i]) return; const used = pods.filter(p => p.node === i).map(p => p.slot), n = used.length;
    if (n >= 6) return; if (!best || n < best.n) best = {i, n, slot:[0,1,2,3,4,5].find(j => !used.includes(j))}; });
  return best;
}
function drawPods(){
  podG.innerHTML = '';
  pods.forEach(p => {
    const r = SLOT(p.node, p.slot), g = E('g',{class:`pod ${p.st==='pend'?'pending':''} ${p.st==='term'?'term':''} ${p.fresh?'appear':''}`,'data-id':p.id},podG); p.fresh = false; p.g = g;
    E('rect',{class:'b',x:r.x,y:r.y,width:r.w,height:r.h,rx:6,stroke:V[p.ver]},g);
    E('rect',{x:r.x,y:r.y,width:r.w,height:6,rx:2,fill:V[p.ver]},g);
    E('text',{x:r.x+r.w/2,y:r.y+34,'text-anchor':'middle','font-size':20},g).textContent = p.st === 'term' ? '💀' : '🐳';
    E('text',{class:'n',x:r.x+r.w/2,y:r.y+56,'text-anchor':'middle'},g).textContent = 'web-' + p.id;
    E('text',{class:'s',x:r.x+r.w/2,y:r.y+74,'text-anchor':'middle'},g).textContent = (p.st==='pend' ? 'Pending' : p.st==='term' ? 'Terminating' : 'Running') + ' · ' + p.ver;
  });
  $('#sDes').textContent = desired; $('#sRdy').textContent = ready().length; $('#sVer').textContent = ver;
  $('#repN').textContent = desired + ' pod' + (desired > 1 ? 's' : '');
  renderYaml();
}
function cap(n, t){ $('#capN').textContent = n; $('#capT').textContent = t; }
function klog(lines){ const o = $('#klog'); lines.forEach(([t,c]) => { const d = document.createElement('div'); d.className = c || 'c'; d.textContent = t; o.appendChild(d); }); o.scrollTop = 1e6; }
function getPods(){
  const rows = pods.filter(p => p.st !== 'term').map(p => `web-${p.id}   ${p.st==='run'?'1/1':'0/1'}   ${(p.st==='run'?'Running':'Pending').padEnd(9)}  node-${p.node+1}   ${p.ver}`);
  klog([['$ kubectl get pods -o wide','p'],['NAME        READY  STATUS     NODE     IMAGE','yy'], ...rows.map(r => [r,'c'])]);
}
function renderYaml(){
  $('#yaml').innerHTML = `<span class="c"># deployment.yaml : l'état VOULU</span>
<span class="k">apiVersion</span>: apps/v1
<span class="k">kind</span>: <span class="f">Deployment</span>
<span class="k">metadata</span>: { name: web }
<span class="k">spec</span>:
<span class="hl">  <span class="k">replicas</span>: <span class="n">${desired || 3}</span>            <span class="c"># nombre de pods souhaités</span></span>
  <span class="k">strategy</span>: { rollingUpdate: { maxSurge: <span class="n">1</span>, maxUnavailable: <span class="n">0</span> } }
  <span class="k">template</span>:
    <span class="k">spec</span>:
      <span class="k">containers</span>:
<span class="hl">        - <span class="k">image</span>: <span class="s">ghcr.io/cesi/web:${ver}</span></span>
          <span class="k">resources</span>: { requests: { cpu: <span class="s">"250m"</span>, memory: <span class="s">"256Mi"</span> } }
          <span class="k">readinessProbe</span>: { httpGet: { path: <span class="s">/health</span>, port: <span class="n">3000</span> } }
---
<span class="k">kind</span>: <span class="f">Service</span>
<span class="k">spec</span>: { selector: { app: web }, ports: [{ port: <span class="n">80</span>, targetPort: <span class="n">3000</span> }] }
---
<span class="k">kind</span>: <span class="f">HorizontalPodAutoscaler</span>
<span class="k">spec</span>: { minReplicas: <span class="n">3</span>, maxReplicas: <span class="n">12</span>, metrics: [{ cpu: <span class="n">70</span> % }] }`;
}
function setCpu(v){ cpu = v; $('#cpuBar').style.width = v + '%'; $('#cpuBar').style.background = v >= 70 ? 'var(--ko)' : v >= 50 ? 'var(--warn)' : 'var(--ok)'; $('#cpuTxt').textContent = Math.round(v) + ' %'; }

/* ---------- Opérations de base ---------- */
async function createPod(v = ver){
  const s = freeSlot(); if (!s) { cap('⚠', 'Plus de place sur les nodes : il faudrait ajouter une machine au cluster.'); return null; }
  const p = {id:rid(), node:s.i, slot:s.slot, ver:v, st:'pend', fresh:true};
  await go('ctrl','api','+1 pod','#ef8a00');
  pods.push(p); drawPods();
  await go('sched','api',`→ node-${s.i+1}`,'#526E7A');
  await shot(toNode(s.i), null, 'lancer web-' + p.id, '#111', nodeEl[s.i]);
  await PO.sleep(450); p.st = 'run'; drawPods(); return p;
}
async function killPod(p, why){
  p.st = 'term'; drawPods(); await PO.sleep(650);
  pods = pods.filter(x => x !== p); drawPods();
}
async function reconcile(){
  while (live().length < desired){ if (!(await createPod())) break; }
  while (live().length > desired){
    const p = live().slice(-1)[0]; await go('ctrl','api','-1 pod','#ef8a00'); await killPod(p);
  }
}
function lock(on){ busy = on; $$('#acts button').forEach(b => { if (!b.closest('.speed')) b.disabled = on; }); if (!on) refreshBtns(); }
function refreshBtns(){
  $('#apply').disabled = deployed; ['#minus','#plus','#traffic','#hpa','#update','#crash'].forEach(s => $(s).disabled = !deployed);
  $('#minus').disabled = !deployed || desired <= 1; $('#plus').disabled = !deployed || desired >= 12;
  $('#update').textContent = ver === 'v1' ? '⬆️ Mettre à jour en v2' : '⬇️ Revenir en v1';
  $('#crash').textContent = nodesUp[1] ? '💥 Panne du node-2' : '🔧 Réparer le node-2';
  $('#crash').className = 'btn btn-sm ' + (nodesUp[1] ? 'btn-r' : 'btn-g');
}
const run = fn => async () => { if (busy) return; lock(true); try { await fn(); } finally { lock(false); } };

/* ---------- Scénarios ---------- */
$('#apply').addEventListener('click', run(async () => {
  klog([['$ kubectl apply -f deployment.yaml','p']]);
  cap('1/4', 'kubectl envoie le fichier à l\'API server : « je veux 3 pods de web:v1 ».');
  await go('kubectl','api','deployment.yaml','#111');
  cap('2/4', 'L\'API server enregistre cet état voulu dans etcd, la mémoire du cluster.');
  await go('api','etcd','état voulu : 3 pods','#7d70b5');
  klog([['deployment.apps/web created','g'],['service/web created','g'],['horizontalpodautoscaler.autoscaling/web created','g']]);
  cap('3/4', 'Le controller voit qu\'il manque 3 pods, le scheduler choisit une machine pour chacun.');
  await go('api','ctrl','0 / 3 pods','#ef8a00');
  desired = 3; deployed = true;
  await reconcile();
  cap('4/4 ✓', '3 pods tournent, répartis sur 3 machines. Essayez de supprimer un pod (clic) ou de provoquer une panne !');
  getPods();
}));
$('#plus').addEventListener('click', run(async () => { desired++; klog([[`$ kubectl scale deployment web --replicas=${desired}`,'p'],['deployment.apps/web scaled','g']]);
  cap('Scale', `On demande ${desired} pods : Kubernetes en crée un de plus.`); await reconcile(); getPods(); cap('✓', `${desired} pods prêts.`); }));
$('#minus').addEventListener('click', run(async () => { desired--; klog([[`$ kubectl scale deployment web --replicas=${desired}`,'p'],['deployment.apps/web scaled','g']]);
  cap('Scale', `On demande ${desired} pods : Kubernetes en arrête un.`); await reconcile(); getPods(); cap('✓', `${desired} pods prêts.`); }));

async function traffic(n, label){
  const rd = ready(); if (!rd.length) return;
  const jobs = [];
  for (let k = 0; k < n; k++){
    const p = ready()[k % ready().length]; if (!p) break;
    jobs.push((async () => { await PO.sleep(k * 260); await shot(ROUTE['users>svc'](), null, k === 0 ? label : '', '#8b9099', boxEl.svc);
      const r = SLOT(p.node, p.slot); await shot(right(B.svc), [r.x - 2, r.y + r.h/2], '', V[p.ver], p.g); })());
  }
  await Promise.all(jobs);
}
$('#traffic').addEventListener('click', run(async () => {
  cap('Trafic', 'Le Service répartit les requêtes entre les pods prêts, à tour de rôle (load balancing).');
  await traffic(Math.max(6, ready().length * 2), 'GET /');
  cap('✓', 'Chaque pod a reçu sa part. Les utilisateurs ne savent pas combien il y a de pods derrière.');
}));
$('#hpa').addEventListener('click', run(async () => {
  cap('📈 Pic', 'Soldes ! Le trafic explose, le CPU des pods grimpe…');
  for (let v = cpu; v <= 92; v += 9){ setCpu(v); await PO.sleep(180); }
  await traffic(8, 'x10 requêtes');
  const target = Math.min(12, Math.max(desired + 3, 6));
  klog([['# HPA : CPU 92 % > 70 % → replicas ' + desired + ' → ' + target,'yy']]);
  cap('Autoscaling', `Le HPA voit 92 % de CPU (seuil 70 %) : il passe de ${desired} à ${target} pods.`);
  desired = target; await reconcile();
  for (let v = cpu; v >= 45; v -= 8){ setCpu(v); await PO.sleep(140); }
  await traffic(8, 'x10 requêtes'); getPods();
  cap('✓', `Avec ${desired} pods, le CPU redescend à 45 %. Quand le pic sera passé, le HPA réduira (après quelques minutes de stabilisation).`);
  await PO.sleep(1800);
  cap('📉 Calme', 'Fin des soldes : le trafic baisse, le HPA revient au minimum de 3 pods pour économiser.');
  for (let v = cpu; v >= 20; v -= 6){ setCpu(v); await PO.sleep(120); }
  desired = 3; await reconcile(); getPods(); cap('✓', 'Retour à 3 pods. On ne paie que ce qu\'on utilise.');
}));
$('#update').addEventListener('click', run(async () => {
  const to = ver === 'v1' ? 'v2' : 'v1'; ver = to;
  klog([[`$ kubectl set image deployment/web web=ghcr.io/cesi/web:${to}`,'p'],['deployment.apps/web image updated','g']]);
  cap('Rolling update', `Mise à jour progressive vers ${to} : on crée un nouveau pod, on attend qu'il soit prêt, puis on arrête un ancien. Zéro coupure.`);
  await go('kubectl','api',`image → ${to}`,'#111');
  let old;
  while ((old = live().filter(p => p.ver !== to)).length){
    const np = await createPod(to); if (!np) break;
    await traffic(2, '');
    await go('ctrl','api','-1 ancien','#ef8a00'); await killPod(old[0]);
  }
  getPods(); cap('✓', `Tous les pods sont en ${to}, sans aucune interruption de service. En cas de souci : kubectl rollout undo.`);
}));
$('#crash').addEventListener('click', run(async () => {
  if (!nodesUp[1]){ nodesUp[1] = true; nodeEl[1].classList.remove('down'); klog([['$ kubectl get nodes','p'],['node-2   Ready    worker','g']]); cap('🔧', 'node-2 est réparé. Les nouveaux pods pourront de nouveau y être placés.'); return; }
  nodesUp[1] = false; nodeEl[1].classList.add('down');
  const lost = pods.filter(p => p.node === 1);
  lost.forEach(p => p.st = 'term'); drawPods();
  klog([['# node-2 ne répond plus (panne matérielle)','r'],['$ kubectl get nodes','p'],['node-1   Ready      worker','c'],['node-2   NotReady   worker','r'],['node-3   Ready      worker','c']]);
  cap('💥 Panne', `node-2 tombe en panne : ${lost.length} pod(s) perdu(s). Le site continue grâce aux autres pods…`);
  await PO.sleep(900); pods = pods.filter(p => p.node !== 1); drawPods();
  await go('api','ctrl',`${live().length} / ${desired} pods`,'#e0393e');
  cap('Auto-réparation', 'Le controller voit qu\'il manque des pods et les recrée sur les machines encore en vie.');
  await reconcile(); getPods();
  cap('✓', 'Réparé tout seul, sans intervention humaine. C\'est la force de Kubernetes : l\'état voulu est toujours rétabli.');
}));
podG.addEventListener('click', e => { const g = e.target.closest('.pod'); if (!g || busy) return; const p = pods.find(x => x.id === g.dataset.id); if (!p || p.st !== 'run') return;
  run(async () => {
    klog([[`$ kubectl delete pod web-${p.id}`,'p'],[`pod "web-${p.id}" deleted`,'g']]);
    cap('Pod supprimé', `web-${p.id} est supprimé (on simule un crash).`);
    await killPod(p);
    await go('api','ctrl',`${live().length} / ${desired} pods`,'#e0393e');
    cap('Auto-réparation', 'Le controller remarque l\'écart avec l\'état voulu et recrée un pod aussitôt.');
    await reconcile(); getPods(); cap('✓', `De nouveau ${desired} pods. Un pod n'est jamais réparé : il est remplacé.`);
  })();
});
drawPods(); refreshBtns(); setCpu(20);
})();
