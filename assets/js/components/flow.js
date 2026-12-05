/**
 * Moteur Flow : schémas SVG animés
 * new PO.Flow(svg, {nodes: {id: {x, y, w, h, i, t, s, c}}, zones: [{x, y, w, h, l}], edges: [[a, b]]})
 *   flow.hop(a, b, label, couleur) -> Promise : un paquet voyage de a vers b
 *   flow.say(id, texte, couleur)   -> Promise : bulle au-dessus d'un nœud
 *   flow.hit(id), flow.clearFx()
 */
(function (PO) {
'use strict';

const el = PO.svgEl;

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
        const q = PO.reduce ? 1 : Math.min(1, (now-t0)/dur), e = ez(q), pt = p.getPointAtLength(L*e);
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
})(window.PO);
