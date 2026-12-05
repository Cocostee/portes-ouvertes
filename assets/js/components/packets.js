/**
 * Paquets animés entre éléments HTML
 * PO.domPacket(scène, de, vers, label, couleur, {arc}) : paquet en arc entre deux éléments.
 * PO.lanes(scène, [[a, b], ...]) dessine des rails pointillés fixes,
 * PO.lanePacket(scène, a, b, label, couleur, 'req' | 'res') fait glisser un paquet sur un rail.
 * La scène doit être en position: relative. Styles : assets/css/components/packets.css.
 */
(function (PO) {
'use strict';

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
      const q = PO.reduce ? 1 : Math.min(1, (now-t0)/dur), e = ez(q);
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
    {duration: PO.reduce ? 1 : 1300 / PO.speed, easing:'cubic-bezier(.45,0,.25,1)'});
  await an.finished.catch(() => {}); el.remove();
  const t = q(b); t.animate([{boxShadow:`0 0 0 5px ${col}55`}, {boxShadow:'0 0 0 0 transparent'}], {duration:600});
};
})(window.PO);
