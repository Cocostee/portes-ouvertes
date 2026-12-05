/**
 * Page : Big Data
 * 1. MapReduce réel sur 200 000 ventes générées, réparti sur N machines (avec panne possible).
 * 2. Traitement par lots contre traitement en flux.
 * 3. Partitionnement : effet de la clé sur l'équilibre et sur les lectures.
 */
(function () {
  'use strict';

PO.shell('bigdata');
PO.$$('[data-speed]').forEach(PO.speedControl);
const {$, $$, esc} = PO;

/* ---------- jeu de données déterministe ---------- */
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const REG = ['Île-de-France', 'Auvergne-Rhône-Alpes', 'Hauts-de-France', 'Occitanie', 'Normandie', 'Bretagne'];
const REG_W = [0.38, 0.16, 0.12, 0.12, 0.12, 0.10];
const MONTH_W = [0.05, 0.05, 0.06, 0.06, 0.07, 0.07, 0.06, 0.05, 0.07, 0.09, 0.12, 0.25];
const pick = (r, w) => { let x = r(), i = 0; while (x > w[i] && i < w.length - 1) x -= w[i++]; return i; };
const N = 200000;
const R = rng(42);
const SALES = Array.from({ length: N }, () => ({ reg: pick(R, REG_W), month: pick(R, MONTH_W), client: 1 + Math.floor(R() * 40000), amount: Math.round((8 + R() * 60) * 100) / 100 }));
const fmtE = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2).replace('.', ',') + ' M€' : Math.round(n / 1000) + ' k€');

/* =====================================================================
   1. MAPREDUCE
   ===================================================================== */
const CHUNKS = 12, SIZE = Math.ceil(N / CHUNKS), CHUNK_S = 1.5, OVERHEAD_S = 0.3;
let running = false;
const mapChunk = (k) => { const out = new Array(REG.length).fill(0); for (let i = k * SIZE; i < Math.min(N, (k + 1) * SIZE); i++) out[SALES[i].reg] += SALES[i].amount; return out; };
function renderIdle() {
  const W = +$('#workers').value;
  $('#workersO').textContent = W;
  $('#chunks').innerHTML = Array.from({ length: CHUNKS }, (_, k) => `<i data-k="${k}">${k + 1}</i>`).join('');
  $('#wk').innerHTML = Array.from({ length: W }, (_, w) => `<div class="w" data-w="${w}"><b>Machine ${w + 1}</b><div class="prog"><i></i></div><small>en attente</small></div>`).join('');
  $('#crash').disabled = W < 3;
  if (W < 3) $('#crash').checked = false;
}
function bars(el, vals, max) {
  el.innerHTML = vals.map((v, i) => `<div class="br"><span>${REG[i]}</span><div><i style="width:${max ? (100 * v) / max : 0}%"></i></div><b>${v ? fmtE(v) : '—'}</b></div>`).join('');
}
$('#workers').addEventListener('input', () => { if (!running) renderIdle(); });
$('#mrGo').addEventListener('click', async () => {
  if (running) return;
  running = true; $('#mrGo').disabled = $('#workers').disabled = $('#crash').disabled = true;
  renderIdle();
  const W = +$('#workers').value, crash = $('#crash').checked;
  const queue = Array.from({ length: CHUNKS }, (_, k) => k), partial = [], dead = new Set();
  let simT = 0, crashed = false;
  const wDone = new Array(W).fill(0);
  const total = new Array(REG.length).fill(0);
  const grand = SALES.reduce((s, x) => s + x.amount, 0);
  bars($('#mrBars'), total, 0);
  const wEl = (w) => $(`#wk [data-w="${w}"]`), cEl = (k) => $(`#chunks [data-k="${k}"]`);
  $('#mrT').innerHTML = '<b>Map</b> : chaque machine prend un paquet et calcule le total par région, seulement sur son paquet.';
  // chaque « tour » : chaque machine vivante prend un paquet ; le temps simulé avance d'un paquet par tour
  while (queue.length) {
    const alive = Array.from({ length: W }, (_, w) => w).filter((w) => !dead.has(w));
    const round = alive.map((w) => [w, queue.shift()]).filter(([, k]) => k !== undefined);
    round.forEach(([w, k]) => { cEl(k).className = 'go'; wEl(w).querySelector('small').textContent = `paquet ${k + 1}`; wEl(w).classList.add('busy'); });
    const steps = 10;
    for (let s = 1; s <= steps; s++) {
      await PO.sleep(90);
      round.forEach(([w, k]) => {
        if (dead.has(w)) return;
        wEl(w).querySelector('.prog i').style.width = `${s * 10}%`;
        if (crash && !crashed && w === 2 && partial.length >= 1 && s === 6) {
          crashed = true; dead.add(w);
          wEl(w).classList.remove('busy'); wEl(w).classList.add('dead');
          wEl(w).querySelector('small').textContent = '💥 en panne';
          cEl(k).className = 'retry'; queue.push(k);
          $('#mrT').innerHTML = `<b>La machine 3 tombe en panne</b> au milieu du paquet ${k + 1}. Pas de panique : le coordinateur remet ce paquet dans la file, une autre machine le refera. Rien n'est perdu.`;
        }
      });
    }
    simT += CHUNK_S;
    round.forEach(([w, k]) => {
      if (dead.has(w) && !partial.some((p) => p.k === k)) { if (!queue.includes(k)) queue.push(k); return; }
      if (dead.has(w)) return;
      const out = mapChunk(k); partial.push({ k, out });
      out.forEach((v, i) => { total[i] += v; });
      cEl(k).className = 'done';
      wEl(w).classList.remove('busy'); wEl(w).querySelector('.prog i').style.width = '0';
      wDone[w]++;
      wEl(w).querySelector('small').textContent = `${wDone[w]} paquet${wDone[w] > 1 ? 's' : ''} traité${wDone[w] > 1 ? 's' : ''}`;
    });
    bars($('#mrBars'), total, Math.max(...total) || 1);
  }
  simT += OVERHEAD_S * W;
  $('#mrT').innerHTML = `<b>Reduce</b> : on additionne les ${CHUNKS} résultats partiels. Total : ${fmtE(grand)} de ventes sur 200 000 lignes, calculé pour de vrai dans votre navigateur.${crashed ? ' Malgré la panne d\'une machine.' : ''}`;
  const ref = CHUNKS * CHUNK_S + OVERHEAD_S;
  $('#mrTime').textContent = simT.toFixed(1).replace('.', ',') + ' s';
  $('#mrRef').textContent = ref.toFixed(1).replace('.', ',') + ' s';
  $('#mrGain').textContent = '×' + (ref / simT).toFixed(1).replace('.', ',');
  if (W === 8) $('#mrT').innerHTML += ' Remarquez : 8 machines ne vont pas 8 fois plus vite. Il faut coordonner, et 12 paquets ne se partagent pas bien en 8.';
  running = false; $('#mrGo').disabled = $('#workers').disabled = false; $('#crash').disabled = +$('#workers').value < 3;
});
renderIdle();
bars($('#mrBars'), new Array(REG.length).fill(0), 0);

/* =====================================================================
   2. LOTS CONTRE FLUX
   ===================================================================== */
const BATCH_S = 10, ALERT = 40;
let stOn = false, rate = 6, flashUntil = 0, count = 0, batchCount = 0, lastBatch = 0, tick = 0;
const sHist = [], bHist = [];
const spark = (el, h) => { const m = Math.max(ALERT * 1.6, ...h); el.innerHTML = h.map((v) => `<i class="${v >= ALERT ? 'hot' : ''}" style="height:${(100 * v) / m}%"></i>`).join(''); };
$('#stGo').addEventListener('click', () => {
  if (stOn) return;
  stOn = true; $('#stGo').disabled = true; $('#stFlash').disabled = false; lastBatch = Date.now();
  $('#stT').innerHTML = 'Les ventes arrivent dans la file d\'événements. À droite, le compteur bouge à chaque vente. À gauche, il attend le prochain lot.';
  setInterval(() => {
    tick++;
    const now = Date.now(), flash = now < flashUntil;
    const r = Math.round((flash ? 70 : rate) * (0.8 + Math.random() * 0.4));
    $('#stRate').textContent = `${r} vente${r > 1 ? 's' : ''}/s`;
    count += r; sHist.push(r); if (sHist.length > 30) sHist.shift();
    // flux : mise à jour immédiate
    $('#sN').textContent = count.toLocaleString('fr-FR'); spark($('#sSpark'), sHist);
    const sHot = r >= ALERT;
    if (sHot && $('#sAlert').hidden) { $('#sAlert').hidden = false; $('#stT').innerHTML = '<b>En flux, l\'alerte tombe en 1 seconde.</b> On peut réagir tout de suite : réapprovisionner, ajouter des serveurs… Le tableau par lots, lui, ne voit encore rien.'; }
    if (!sHot) $('#sAlert').hidden = true;
    // événements visibles dans la file
    const ev = $('#evts'); for (let i = 0; i < Math.min(r, 8); i++) { const d = document.createElement('i'); d.style.animationDelay = `${Math.random() * 0.8}s`; ev.appendChild(d); setTimeout(() => d.remove(), 1600); }
    // lots : recalcul toutes les BATCH_S secondes
    const since = Math.round((now - lastBatch) / 1000);
    $('#bWhen').textContent = `dernier calcul il y a ${since} s · prochain dans ${Math.max(0, BATCH_S - since)} s`;
    if (since >= BATCH_S) {
      lastBatch = now; batchCount = count;
      const window = sHist.slice(-BATCH_S); bHist.push(Math.round(window.reduce((a, b) => a + b, 0) / window.length)); if (bHist.length > 30) bHist.shift();
      $('#bN').textContent = batchCount.toLocaleString('fr-FR'); spark($('#bSpark'), bHist);
      const bHot = window.some((v) => v >= ALERT);
      if (bHot && $('#bAlert').hidden) { $('#bAlert').hidden = false; $('#stT').innerHTML = `Le tableau par lots voit enfin le pic… <b>jusqu'à ${BATCH_S} secondes après</b>. Pour un rapport mensuel, c'est parfait (et moins cher). Pour détecter une fraude ou une panne, c'est trop tard.`; }
      if (!bHot) $('#bAlert').hidden = true;
      $('#dBatch').classList.remove('flash'); void $('#dBatch').offsetWidth; $('#dBatch').classList.add('flash');
    }
  }, 1000 / PO.speed);
});
$('#stFlash').addEventListener('click', () => { flashUntil = Date.now() + 6000; $('#stT').innerHTML = '⚡ <b>Vente flash !</b> Le nombre de ventes par seconde explose…'; });

/* =====================================================================
   3. PARTITIONNEMENT
   ===================================================================== */
const P = 6, MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const KEYS = {
  region: { t: 'Par région', s: 'une machine par région', part: (x) => x.reg, label: (p) => REG[p],
    text: 'L\'Île-de-France représente 38 % des ventes : sa machine fait presque 4 fois plus de travail que la Bretagne. Les autres attendent qu\'elle finisse. En revanche, « ventes en Normandie » ne lit <b>qu\'une seule machine</b>.' },
  month: { t: 'Par mois', s: '2 mois par machine', part: (x) => Math.floor(x.month / 2), label: (p) => `${MONTHS[p * 2]} – ${MONTHS[p * 2 + 1]}`,
    text: 'Décembre (Noël !) pèse un quart des ventes : la machine « nov. – déc. » est saturée. Et pour « ventes en Normandie », il faut interroger <b>les 6 machines</b>.' },
  hash: { t: 'Par client (hachage)', s: 'numéro client mélangé', part: (x) => (Math.imul(x.client, 2654435761) >>> 0) % P, label: (p) => `groupe ${p + 1}`,
    text: 'Un hachage du numéro client répartit les ventes <b>presque parfaitement</b>. Mais une question par région doit lire les 6 machines. Il n\'y a pas de clé parfaite : on la choisit selon les questions qu\'on posera le plus souvent.' },
};
let key = 'region';
$('#pkeys').innerHTML = Object.entries(KEYS).map(([k, v]) => `<button type="button" role="tab" data-p="${k}"><b>${v.t}</b><small>${v.s}</small></button>`).join('');
function renderParts() {
  const K = KEYS[key], cnt = new Array(P).fill(0), norm = new Set();
  for (const x of SALES) { const p = K.part(x); cnt[p]++; if (x.reg === 4) norm.add(p); }
  const max = Math.max(...cnt), avg = N / P;
  $$('#pkeys button').forEach((b) => { const on = b.dataset.p === key; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('#parts').innerHTML = cnt.map((c, p) => `<div class="pt ${c === max && max > avg * 1.3 ? 'hot' : ''} ${norm.has(p) ? 'read' : ''}"><div class="pcol"><i style="height:${(100 * c) / max}%"></i></div><b>${c.toLocaleString('fr-FR')}</b><span>Machine ${p + 1}</span><small>${esc(K.label(p))}</small></div>`).join('');
  $('#pMax').textContent = `${Math.round((100 * max) / N)} %`;
  const skew = max / avg;
  $('#pSkew').textContent = `×${skew.toFixed(2).replace('.', ',')}`;
  $('#pSkew').className = skew > 1.3 ? 'ko' : 'ok';
  $('#pRead').textContent = `${norm.size} / ${P}`;
  $('#pRead').className = norm.size === 1 ? 'ok' : 'ko';
  $('#pT').innerHTML = K.text;
}
$('#pkeys').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { key = b.dataset.p; renderParts(); } });
renderParts();
})();
