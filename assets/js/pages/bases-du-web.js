/**
 * Page : Démo 01 · Bases du web
 * HTML, CSS et JS dans un mini éditeur
 */
(function () {
  'use strict';

PO.shell('web');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$, esc} = PO;

/* ================= coloration ================= */
function tok(src, re, cls){ let out = '', last = 0; for (const m of src.matchAll(re)){ out += esc(src.slice(last, m.index)); const g = m.slice(1).findIndex(x => x !== undefined); out += `<span class="${cls[g]}">${esc(m[0])}</span>`; last = m.index + m[0].length; } return out + esc(src.slice(last)); }
const HL = {
  html: s => tok(s, /(<!--[\s\S]*?-->)|(<\/?[a-zA-Z0-9]+)|("[^"]*")|(\/?>)|(\b[a-z-]+(?==))/g, ['c', 't', 's', 't', 'a']),
  css: s => tok(s, /(\/\*[\s\S]*?\*\/)|(#[0-9a-fA-F]{3,6}\b)|([a-z-]+(?=\s*:))|(\d+(?:px|%|em|rem|s)?)|(^[^{\n]+(?=\{))/gm, ['c', 'n', 'p', 'n', 'f']),
  js: s => tok(s, /(\/\/[^\n]*)|('[^']*'|`[^`]*`)|\b(let|const|function|if|else|return|new)\b|\b(document|console)\b|(\d+)/g, ['c', 's', 'k', 'f', 'n']),
};
const page = (h, c, j, extra = '') => `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><style>${c}</style></head><body>${h}${extra}<script>${(j || '').replace(/<\/script/gi, '<\\/script')}<\/script></body></html>`;

/* ================= 1. trois couches ================= */
const L_HTML = `<h1>La cave de Marc</h1>

<div class="vin">
  <h2>Chablis 1er cru</h2>
  <p>Bourgogne · 31 €</p>
  <button id="like">❤️ J'aime</button>
  <span id="n">0</span>
</div>`;
const L_CSS = `body {
  font-family: sans-serif;
  background: #f5f5f5;
}
h1 {
  background: #FBE216;
  padding: 8px 14px;
}
.vin {
  background: white;
  border-left: 6px solid #FBE216;
  padding: 16px;
  max-width: 260px;
}
button {
  background: #111;
  color: white;
  border: none;
  border-radius: 50px;
  padding: 10px 16px;
  cursor: pointer;
}`;
const L_JS = `// quand on clique sur le bouton…
let n = 0;
document.querySelector('#like')
  .addEventListener('click', () => {
    n = n + 1;
    document.querySelector('#n').textContent = n;
  });`;
const LAY = [
  {f:'html', src:L_HTML, n:'🦴 HTML', t:'Le HTML décrit le contenu avec des balises : <h1> pour un titre, <p> pour un paragraphe, <button> pour un bouton. Brut, mais tout y est.'},
  {f:'css', src:L_CSS, n:'🎨 CSS', t:'Le CSS cible des éléments (h1, .vin, button) et leur donne un style. Même HTML, page totalement différente !'},
  {f:'js', src:L_JS, n:'⚡ JS', t:'Le JavaScript écoute les clics et modifie la page. Cliquez sur « J\'aime » dans l\'aperçu : le compteur augmente.'},
];
let layer = -1, lRun = 0;
function showLayer(i, typed){
  layer = i;
  $$('#layers button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); });
  $$('#ftab span').forEach((s, k) => { s.classList.toggle('on', k === i); s.style.display = k <= i ? '' : 'none'; });
  if (!typed) $('#code3').innerHTML = HL[LAY[i].f](LAY[i].src);
  $('#pv3').srcdoc = page(L_HTML, i >= 1 ? L_CSS : '', i >= 2 ? L_JS : '');
  $('#l3N').textContent = LAY[i].n; $('#l3T').textContent = LAY[i].t;
}
async function typeLayer(i, run){
  const src = LAY[i].src, f = LAY[i].f; const step = Math.max(2, Math.round(src.length / 70));
  for (let k = 0; k <= src.length; k += step){ if (run !== lRun) return false; $('#code3').innerHTML = HL[f](src.slice(0, k)) + '<span class="cursor"></span>'; await PO.sleep(22); }
  $('#code3').innerHTML = HL[f](src); return true;
}
$$('#layers button').forEach(b => b.addEventListener('click', () => { lRun++; showLayer(+b.dataset.l); }));
$$('#ftab span').forEach((s, k) => s.addEventListener('click', () => { $$('#ftab span').forEach(x => x.classList.toggle('on', x === s)); $('#code3').innerHTML = HL[LAY[k].f](LAY[k].src); }));
$('#buildPlay').addEventListener('click', async () => {
  const run = ++lRun;
  for (let i = 0; i < 3; i++){
    $$('#layers button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); });
    $$('#ftab span').forEach((s, k) => { s.classList.toggle('on', k === i); s.style.display = k <= i ? '' : 'none'; });
    $('#l3N').textContent = LAY[i].n; $('#l3T').textContent = 'On écrit le fichier ' + $$('#ftab span')[i].textContent + '…';
    if (!await typeLayer(i, run)) return;
    showLayer(i, true); await PO.sleep(2600); if (run !== lRun) return;
  }
});
showLayer(0);
$$('#ftab span').forEach(s => s.style.cursor = 'pointer');

/* ================= 2. éditeur ================= */
const START = {
  html: `<h1>La cave de Marc</h1>

<ul id="vins">
  <li>Chablis</li>
  <li>Saint-Émilion</li>
  <li>Crémant d'Alsace</li>
</ul>

<button id="plus">❤️ J'aime</button>
<p>Likes : <span id="n">0</span></p>`,
  css: `body {
  font-family: sans-serif;
  padding: 16px;
}
h1 {
  color: #111;
}
li {
  padding: 4px 0;
}
button {
  background: #dddddd;
  border: none;
  border-radius: 50px;
  padding: 10px 16px;
  font-size: 16px;
  cursor: pointer;
}`,
  js: `let n = 0;

document.querySelector('#plus')
  .addEventListener('click', () => {
    n = n + 1;
    document.querySelector('#n').textContent = n;
    console.log('Likes :', n);
  });`,
};
let code = {...START}, cur = 'html';
const DEF = [
  {f:'html', t:'Changez le titre en « Ma cave »', h:'Dans l\'onglet HTML, ligne 1 :\n<h1>Ma cave</h1>'},
  {f:'html', t:'Ajoutez un 4ᵉ vin à la liste', h:'Ajoutez une ligne dans <ul> :\n  <li>Champagne</li>'},
  {f:'css', t:'Rendez le bouton jaune', h:'Dans l\'onglet CSS, bloc button :\n  background: #FBE216;'},
  {f:'js', t:'Chaque clic doit ajouter 2 likes', h:'Dans l\'onglet JS :\n    n = n + 2;'},
];
$('#defis').innerHTML = DEF.map((d, i) => `<div class="df" id="df${i}"><span class="h">Défi ${i + 1} · ${d.f.toUpperCase()}<span class="st">⬜</span></span><b>${d.t}</b><button type="button" class="hint">💡 Indice</button><code>${esc(d.h)}</code></div>`).join('');
$$('#defis .hint').forEach((b, i) => b.addEventListener('click', () => { $('#df' + i).classList.toggle('showh'); setTab(DEF[i].f); }));
const CHECK = `<script>
window.onerror = (m, s, l) => { parent.postMessage({po:'err', m:String(m), l}, '*'); };
const _log = console.log; console.log = (...a) => { parent.postMessage({po:'log', m:a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')}, '*'); _log(...a); };
addEventListener('message', e => {
  if (e.data !== 'check') return;
  const r = [false, false, false, false];
  try { const h = document.querySelector('h1'); r[0] = !!h && /ma cave/i.test(h.textContent) && !/marc/i.test(h.textContent); } catch(_){}
  try { r[1] = document.querySelectorAll('li').length >= 4; } catch(_){}
  try { const b = document.querySelector('button'); const c = getComputedStyle(b).backgroundColor.match(/\\d+/g).map(Number); r[2] = c[0] > 200 && c[1] > 170 && c[2] < 140; } catch(_){}
  try { const s = document.querySelector('#n'), b = document.querySelector('#plus'); const a = parseInt(s.textContent) || 0; b.click(); const z = parseInt(s.textContent) || 0; r[3] = z - a === 2; } catch(_){}
  parent.postMessage({po:'res', r}, '*');
});
<\/script>`;
let tmr;
function render(){ $('#pv').srcdoc = page(code.html, code.css, code.js, CHECK); $('#cons').innerHTML = '<span class="m">// Console</span>'; drawTree(); }
function setTab(f){ code[cur] = $('#src').value; cur = f; $('#src').value = code[f]; $$('#etabs button').forEach(b => b.classList.toggle('on', b.dataset.f === f)); }
$$('#etabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.f)));
$('#src').addEventListener('input', () => { code[cur] = $('#src').value; clearTimeout(tmr); tmr = setTimeout(render, 350); });
$('#src').addEventListener('keydown', e => { if (e.key === 'Tab'){ e.preventDefault(); const t = e.target, s = t.selectionStart; t.setRangeText('  ', s, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input')); } });
addEventListener('message', e => {
  if (e.source !== $('#pv').contentWindow || !e.data || !e.data.po) return;
  const d = e.data, c = $('#cons');
  if (d.po === 'log'){ c.insertAdjacentHTML('beforeend', `<div>› ${esc(d.m)}</div>`); c.scrollTop = 1e9; }
  if (d.po === 'err'){ c.insertAdjacentHTML('beforeend', `<div class="e">✖ ${esc(d.m)}</div>`); c.scrollTop = 1e9; }
  if (d.po === 'res'){
    d.r.forEach((ok, i) => { $('#df' + i).classList.toggle('ok', ok); $('#df' + i + ' .st').textContent = ok ? '✅' : '❌'; });
    const n = d.r.filter(Boolean).length; $('#edScore').textContent = n + ' / 4 défis' + (n === 4 ? ' 🎉' : '');
    setTimeout(render, 900);
  }
});
$('#edCheck').addEventListener('click', () => $('#pv').contentWindow.postMessage('check', '*'));
$('#edReset').addEventListener('click', () => { code = {...START}; $('#src').value = code[cur]; render(); $$('.df').forEach(d => { d.classList.remove('ok', 'showh'); d.querySelector('.st').textContent = '⬜'; }); $('#edScore').textContent = '0 / 4 défis'; });

/* ================= 3. DOM ================= */
function drawTree(){
  const doc = new DOMParser().parseFromString(`<body>${code.html}</body>`, 'text/html');
  let count = 0;
  const walk = node => {
    const kids = [...node.childNodes].filter(n => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()));
    return kids.length ? `<ul>${kids.map(n => { count++;
      if (n.nodeType === 3) return `<li><span class="nd tx">"${esc(n.textContent.trim())}"</span></li>`;
      const id = n.id ? `<small>#${esc(n.id)}</small>` : n.className ? `<small>.${esc(n.className)}</small>` : '';
      return `<li><span class="nd el">${n.tagName.toLowerCase()}${id}</span>${walk(n)}</li>`; }).join('')}</ul>` : '';
  };
  const t = walk(doc.body); count++;
  $('#tree').innerHTML = `<ul><li><span class="nd el">body</span>${t}</li></ul>`;
  $('#domCount').textContent = count;
}
$('#src').value = code.html; render();

/* ================= 4. boîte CSS ================= */
let bs = 'content-box';
function box(){
  const w = +$('#bW').value, p = +$('#bP').value, b = +$('#bB').value, m = +$('#bM').value;
  $('#oW').textContent = w + 'px'; $('#oP').textContent = p + 'px'; $('#oB').textContent = b + 'px'; $('#oM').textContent = m + 'px';
  const inner = bs === 'border-box' ? Math.max(0, w - 2*p - 2*b) : w;
  $('#xM').style.padding = m + 'px'; $('#xB').style.padding = b + 'px'; $('#xP').style.padding = p + 'px'; $('#xC').style.width = inner + 'px';
  const tot = bs === 'border-box' ? w : w + 2*p + 2*b;
  $('#bCss').innerHTML = HL.css(`.vin {\n  box-sizing: ${bs};\n  width: ${w}px;\n  padding: ${p}px;\n  border: ${b}px solid #3b3f46;\n  margin: ${m}px;\n}`);
  $('#bSum').innerHTML = bs === 'content-box'
    ? `Largeur visible = <span class="mono">${w} + 2×${p} + 2×${b}</span> = <b>${tot} px</b>, et non ${w} px ! Avec <span class="mono">content-box</span> (le réglage par défaut), padding et bordure s'ajoutent à la largeur. La marge ajoute encore ${2*m} px d'espace autour.`
    : `Largeur visible = <b>${w} px</b> pile : avec <span class="mono">border-box</span>, le padding et la bordure sont pris à l'intérieur (contenu : ${inner} px). C'est pour ça que presque tous les sites commencent par <span class="mono">* { box-sizing: border-box }</span>.`;
}
['#bW', '#bP', '#bB', '#bM'].forEach(s => $(s).addEventListener('input', box));
$$('#bsz button').forEach(b => b.addEventListener('click', () => { bs = b.dataset.v; $$('#bsz button').forEach(x => x.classList.toggle('on', x === b)); box(); }));
box();
})();
