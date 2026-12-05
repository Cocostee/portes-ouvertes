/* =========================================================================
   Portes ouvertes CESI Rouen : JS commun
   - PO.shell()   : barre de navigation + pied de page
   - PO.sleep()   : pause qui tient compte de la vitesse choisie
   - PO.Flow      : moteur de schémas SVG animés (nœuds, zones, paquets)
   - PO.type()    : écriture animée dans un terminal
   ========================================================================= */
(function(){
const PAGES = [
  {id:'accueil', href:'index.html', label:'Accueil'},
  {id:'archi', href:'architectures_logicielles.html', label:'Architectures', n:'01'},
  {id:'simu', href:'simulateur_commande_vin.html', label:'Simulateur', n:'02'},
  {id:'mobile', href:'mobile_docker.html', label:'Mobile & Docker', n:'03'},
  {id:'cicd', href:'cicd.html', label:'CI/CD', n:'04'},
  {id:'deploy', href:'mise_en_ligne.html', label:'Mise en ligne', n:'05'},
  {id:'plan', href:'plan_campus.html', label:'Plan du campus', n:'06'},
];
const PO = window.PO = {PAGES, speed:1};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
PO.reduce = reduce;
PO.$ = (s, r=document) => r.querySelector(s);
PO.$$ = (s, r=document) => [...r.querySelectorAll(s)];
PO.esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
PO.sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms / PO.speed));

PO.shell = function(active){
  const top = document.createElement('header'); top.className = 'top';
  top.innerHTML = `<div class="wrap"><a class="logo" href="index.html" aria-label="Accueil"><b>CESI</b><span>Portes ouvertes<small>Campus de Rouen</small></span></a>
    <nav class="nav" aria-label="Démos">${PAGES.map(p => `<a href="${p.href}" class="${p.id===active?'on':''}" ${p.id===active?'aria-current="page"':''}>${p.n?`<span class="n">${p.n}</span>`:''}${p.label}</a>`).join('')}</nav></div>`;
  document.body.prepend(top);
  const f = document.createElement('footer'); f.className = 'foot';
  f.innerHTML = `<div class="wrap"><span><b>Journée portes ouvertes</b> · démos pédagogiques</span><span>Exemples et données fictifs, sauf mention contraire</span><span style="flex:1"></span>${(() => { const i = PAGES.findIndex(p => p.id===active), nx = PAGES[i+1]; return nx ? `<a class="btn btn-k btn-sm" href="${nx.href}">Démo suivante : ${nx.label} →</a>` : `<a class="btn btn-k btn-sm" href="index.html">← Retour à l'accueil</a>`; })()}</div>`;
  document.body.appendChild(f);
  // apparition au défilement
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold:.12}) : null;
  PO.$$('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));
};

// sélecteur de vitesse : <div class="speed" data-speed></div>
PO.speedControl = function(el){
  el.innerHTML = [['0.5','×0,5'],['1','×1'],['2','×2']].map(([v,l]) => `<button type="button" data-v="${v}" class="${+v===PO.speed?'on':''}" aria-label="Vitesse ${l}">${l}</button>`).join('');
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; PO.speed = +b.dataset.v; PO.$$('[data-speed] button').forEach(x => x.classList.toggle('on', +x.dataset.v === PO.speed)); });
};

// écriture animée de lignes dans un terminal (lignes = [{t:'texte', c:'classe', d:délai, type:true}])
PO.type = async function(out, lines, opt={}){
  for (const l of lines){
    if (opt.stop && opt.stop()) return;
    const row = document.createElement('div'); if (l.c) row.className = l.c; out.appendChild(row);
    if (l.type && !reduce){
      row.classList.add('cursor');
      for (let i = 0; i < l.t.length; i++){ row.textContent = l.t.slice(0, i+1); if (i % 2 === 0) await PO.sleep(18); }
      row.classList.remove('cursor');
    } else row.innerHTML = l.h ?? PO.esc(l.t);
    out.scrollTop = out.scrollHeight;
    await PO.sleep(l.d ?? 140);
  }
};

/* ---------------- Moteur Flow : schémas SVG animés ----------------
   new PO.Flow(svg, {nodes:{id:{x,y,w,h,i,t,s,c}}, zones:[{x,y,w,h,l}], edges:[[a,b]]})
   flow.hop(a, b, label, color) -> Promise    flow.say(id, texte, couleur) -> Promise  */
const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs, parent){ const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
PO.svgEl = el;
class Flow{
  constructor(svg, def){ this.svg = svg; this.def = def; this.draw(); }
  draw(){
    const {svg, def} = this; svg.innerHTML = ''; this.nodeEl = {};
    const defs = el('defs', {}, svg);
    const f = el('filter', {id:'glow', x:'-50%', y:'-50%', width:'200%', height:'200%'}, defs);
    el('feGaussianBlur', {stdDeviation:'4', result:'b'}, f);
    const m = el('feMerge', {}, f); el('feMergeNode', {in:'b'}, m); el('feMergeNode', {in:'SourceGraphic'}, m);
    (def.zones||[]).forEach(z => {
      const g = el('g', {class:'fz'}, svg); el('rect', {x:z.x, y:z.y, width:z.w, height:z.h}, g);
      const lg = el('g', {class:'lbl'}, g); const t = el('text', {x:z.x+12, y:z.y+4}, lg); t.textContent = z.l;
      const w = t.getComputedTextLength ? t.getComputedTextLength() : z.l.length*7;
      const r = el('rect', {x:z.x, y:z.y-9, width:w+24, height:20, rx:10}, lg); lg.insertBefore(r, t);
    });
    this.edgeG = el('g', {}, svg);
    (def.edges||[]).forEach(([a,b]) => el('path', {class:'fe', d:this.path(a,b)}, this.edgeG));
    this.nodeG = el('g', {}, svg);
    for (const [id, n] of Object.entries(def.nodes)){
      const g = el('g', {class:'fn', style:`--c:${n.c}`}, this.nodeG); this.nodeEl[id] = g;
      el('rect', {class:'box', x:n.x, y:n.y, width:n.w, height:n.h, rx:4}, g);
      el('rect', {class:'band', x:n.x, y:n.y, width:n.w, height:6, fill:n.c}, g);
      const subs = [].concat(n.s||[]).filter(Boolean);
      if (n.h >= 100){
        const cx = n.x + n.w/2, block = 30 + 20 + subs.length*15, top = n.y + 3 + (n.h - block)/2;
        el('text', {class:'i', x:cx, y:top+24, 'text-anchor':'middle'}, g).textContent = n.i;
        el('text', {class:'t', x:cx, y:top+46, 'text-anchor':'middle'}, g).textContent = n.t;
        subs.forEach((s,k) => el('text', {class:'s', x:cx, y:top+64+k*15, 'text-anchor':'middle'}, g).textContent = s);
      } else {
        const cy = n.y + 3 + n.h/2;
        el('text', {class:'i', x:n.x+14, y:cy+8}, g).textContent = n.i;
        el('text', {class:'t', x:n.x+48, y:subs.length ? cy-3 : cy+5}, g).textContent = n.t;
        if (subs.length) el('text', {class:'s', x:n.x+48, y:cy+14}, g).textContent = subs[0];
      }
    }
    this.fxG = el('g', {}, svg);
  }
  center(n){ return [n.x + n.w/2, n.y + n.h/2]; }
  border(n, tx, ty){ const [cx,cy] = this.center(n), dx = tx-cx, dy = ty-cy; const k = Math.min(Math.abs((n.w/2+5)/(dx||1e-6)), Math.abs((n.h/2+5)/(dy||1e-6))); return [cx+dx*k, cy+dy*k]; }
  path(a, b){
    const A = this.def.nodes[a], B = this.def.nodes[b];
    const [x1,y1] = this.border(A, ...this.center(B)), [x2,y2] = this.border(B, ...this.center(A));
    const dx = x2-x1, dy = y2-y1, hor = Math.abs(dx) >= Math.abs(dy);
    const c1 = hor ? [x1+dx*.45, y1] : [x1, y1+dy*.45], c2 = hor ? [x2-dx*.45, y2] : [x2, y2-dy*.45];
    return `M${x1},${y1} C${c1} ${c2} ${x2},${y2}`;
  }
  hit(id){ const g = this.nodeEl[id]; if (!g) return; g.classList.remove('hit'); void g.getBBox(); g.classList.add('hit'); }
  pill(x, y, text, color){
    const g = el('g', {class:'fpk'}, this.fxG); const r = el('rect', {rx:11, height:22, fill:color}, g);
    const t = el('text', {class:'lab'}, g); t.textContent = text; const w = t.getComputedTextLength() + 18;
    r.setAttribute('width', w); g.place = (px,py) => { r.setAttribute('x', px-w/2); r.setAttribute('y', py); t.setAttribute('x', px-w/2+9); t.setAttribute('y', py+15); };
    g.place(x,y); return g;
  }
  hop(a, b, label, color='#111'){
    return new Promise(res => {
      const p = el('path', {d:this.path(a,b), fill:'none', stroke:color, 'stroke-width':3, 'stroke-linecap':'round', opacity:.9}, this.fxG);
      const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      const halo = el('circle', {r:14, fill:color, opacity:.25}, this.fxG);
      const dot = el('circle', {r:8, fill:color, stroke:'#fff', 'stroke-width':2.5, filter:'url(#glow)'}, this.fxG);
      const lab = label ? this.pill(0,0,label,color) : null;
      const dur = 1250 / PO.speed, t0 = performance.now(), ez = q => q<.5 ? 2*q*q : 1-Math.pow(-2*q+2,2)/2;
      const frame = now => {
        const q = reduce ? 1 : Math.min(1, (now-t0)/dur), e = ez(q), pt = p.getPointAtLength(L*e);
        p.style.strokeDashoffset = L*(1-e);
        dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); halo.setAttribute('cx', pt.x); halo.setAttribute('cy', pt.y); halo.setAttribute('r', 12 + 4*Math.sin(now/90));
        if (lab) lab.place(pt.x, pt.y - 38);
        if (q < 1) requestAnimationFrame(frame);
        else { dot.remove(); halo.remove(); if (lab) lab.remove(); p.animate([{opacity:.9},{opacity:0}], {duration:500}).onfinish = () => p.remove(); this.hit(b); res(); }
      };
      requestAnimationFrame(frame);
    });
  }
  async say(id, text, color='#111', ms=1300){
    const n = this.def.nodes[id]; this.hit(id);
    const p = this.pill(n.x + n.w/2, n.y - 30, text, color);
    await PO.sleep(ms); p.remove();
  }
  clearFx(){ this.fxG.innerHTML = ''; }
}
PO.Flow = Flow;

/* Paquets entre éléments HTML (overlay absolu dans un conteneur position:relative) */
PO.domPacket = function(stage, fromEl, toEl, label, color='#111', opt={}){
  return new Promise(res => {
    const S = stage.getBoundingClientRect(), A = fromEl.getBoundingClientRect(), B = toEl.getBoundingClientRect();
    const ax = A.left + A.width/2 - S.left, ay = A.top + A.height/2 - S.top, bx = B.left + B.width/2 - S.left, by = B.top + B.height/2 - S.top;
    // départ / arrivée au bord des éléments
    const edge = (R, ox, oy, tx, ty) => { const cx = R.left + R.width/2 - S.left, cy = R.top + R.height/2 - S.top, dx = tx-cx, dy = ty-cy; const k = Math.min(Math.abs((R.width/2)/(dx||1e-6)), Math.abs((R.height/2)/(dy||1e-6))); return [cx+dx*k, cy+dy*k]; };
    const [x1,y1] = edge(A, ax, ay, bx, by), [x2,y2] = edge(B, bx, by, ax, ay);
    const pk = document.createElement('div'); pk.className = 'dpk';
    pk.innerHTML = `<i style="background:${color}"></i>${label ? `<span style="background:${color}">${PO.esc(label)}</span>` : ''}`;
    stage.appendChild(pk);
    const lift = opt.arc ?? -40, dur = 1250 / PO.speed, t0 = performance.now(), ez = q => q<.5 ? 2*q*q : 1-Math.pow(-2*q+2,2)/2;
    const frame = now => {
      const q = reduce ? 1 : Math.min(1, (now-t0)/dur), e = ez(q);
      const x = x1 + (x2-x1)*e, y = y1 + (y2-y1)*e + Math.sin(Math.PI*e)*lift;
      pk.style.transform = `translate(${x}px,${y}px)`; pk.style.opacity = q < .06 ? q/.06 : q > .94 ? (1-q)/.06 : 1;
      if (q < 1) requestAnimationFrame(frame); else { pk.remove(); toEl.animate([{boxShadow:`0 0 0 6px ${color}66`},{boxShadow:'0 0 0 0 transparent'}], {duration:600}); res(); }
    };
    requestAnimationFrame(frame);
  });
};

/* Paquets « sur rails » : lignes pointillées fixes entre panneaux, le paquet glisse en ligne droite.
   PO.lanes(stage, [[a,b],...])  puis  PO.lanePacket(stage, a, b, label, couleur, 'req'|'res') */
const q = (x) => typeof x === 'string' ? document.querySelector(x) : x;
function lanePts(stage, a, b, lane){
  const S = stage.getBoundingClientRect(), r = R => ({l:R.left-S.left, r:R.right-S.left, t:R.top-S.top, b:R.bottom-S.top});
  const A = r(q(a).getBoundingClientRect()), B = r(q(b).getBoundingClientRect());
  if (B.l >= A.r || A.l >= B.r){
    const top = Math.max(A.t, B.t), bot = Math.min(A.b, B.b);
    const y = bot > top ? top + (bot - top) * (lane === 'req' ? .3 : .62) : B.t + (B.b - B.t) / 2;
    return B.l >= A.r ? [[A.r, y], [B.l, y]] : [[A.l, y], [B.r, y]];
  }
  const L = Math.max(A.l, B.l), Rr = Math.min(A.r, B.r), x = (L + Rr) / 2 + (lane === 'req' ? -40 : 40);
  return B.t >= A.b ? [[x, A.b], [x, B.t]] : [[x, A.t], [x, B.b]];
}
PO.lanes = function(stage, pairs){ stage._lanes = pairs; PO.drawLanes(stage); if (!stage._lr){ stage._lr = 1; addEventListener('resize', () => PO.drawLanes(stage)); } };
PO.drawLanes = function(stage){
  stage.querySelectorAll(':scope > .lane').forEach(e => e.remove());
  (stage._lanes || []).forEach(([a, b]) => ['req', 'res'].forEach(l => {
    if (!q(a) || !q(b) || !q(a).offsetParent || !q(b).offsetParent) return;
    const [[x1, y1], [x2, y2]] = lanePts(stage, a, b, l), d = document.createElement('div'); d.className = 'lane';
    if (y1 === y2) Object.assign(d.style, {left:Math.min(x1, x2) + 'px', top:y1 + 'px', width:Math.abs(x2 - x1) + 'px'});
    else Object.assign(d.style, {left:x1 + 'px', top:Math.min(y1, y2) + 'px', height:Math.abs(y2 - y1) + 'px', borderTop:0, borderLeft:'2px dashed #d0d0d0'});
    stage.appendChild(d);
  }));
};
PO.lanePacket = async function(stage, a, b, label, col='#111', lane='req'){
  PO.drawLanes(stage);
  const [[x1, y1], [x2, y2]] = lanePts(stage, a, b, lane);
  const el = document.createElement('div'); el.className = 'pk';
  el.innerHTML = `<i style="background:${col};color:${col}"></i>${label ? `<span style="background:${col}">${PO.esc(label)}</span>` : ''}`;
  stage.appendChild(el);
  const an = el.animate([
    {transform:`translate(${x1}px,${y1}px) translate(-7px,-50%)`, opacity:0},
    {opacity:1, offset:.1}, {opacity:1, offset:.9},
    {transform:`translate(${x2}px,${y2}px) translate(-7px,-50%)`, opacity:0}],
    {duration: reduce ? 1 : 1300 / PO.speed, easing:'cubic-bezier(.45,0,.25,1)'});
  await an.finished.catch(() => {}); el.remove();
  const t = q(b); t.animate([{boxShadow:`0 0 0 5px ${col}55`}, {boxShadow:'0 0 0 0 transparent'}], {duration:600});
};
const st = document.createElement('style');
st.textContent = `.dpk{position:absolute;left:0;top:0;z-index:30;pointer-events:none;display:flex;align-items:center;gap:6px;will-change:transform}
.dpk i{width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:2.5px solid #fff;box-shadow:0 0 0 4px rgba(0,0,0,.12),0 0 16px rgba(0,0,0,.35);flex:none}
.lane{position:absolute;border-top:2px dashed #d0d0d0;pointer-events:none;z-index:1}
.pk{position:absolute;left:0;top:0;z-index:30;pointer-events:none;display:flex;align-items:center;gap:6px;will-change:transform}
.pk i{width:14px;height:14px;border-radius:50%;flex:none;box-shadow:0 0 0 4px #fff,0 0 12px currentColor}
.pk span{color:#fff;font:700 11.5px var(--fm);padding:3px 10px;border-radius:50px;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.2)}
.dpk span{position:absolute;left:0;top:-38px;transform:translateX(-50%);color:#fff;font:700 11.5px var(--fm);padding:4px 10px;border-radius:50px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.2)}`;
document.head.appendChild(st);
})();
