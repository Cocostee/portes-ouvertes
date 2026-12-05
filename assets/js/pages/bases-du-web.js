/**
 * Page : Bases du web
 * HTML, CSS et JS dans un mini éditeur, le DOM, le modèle de boîte
 * et l'accessibilité (lecteur d'écran, clavier, contraste, vision).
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
/* ================= 5. accessibilité ================= */
const FIXES = [
  { id: 'alt', t: 'Image sans texte alternatif', d: 'Le lecteur d\'écran ne peut lire que le nom du fichier.', fix: 'Ajouter alt=""' },
  { id: 'contrast', t: 'Prix peu contrasté', d: 'Gris clair sur blanc : illisible en plein soleil ou avec une vue faible.', fix: 'Foncer la couleur' },
  { id: 'label', t: 'Champ sans étiquette', d: 'On entend « zone d\'édition », sans savoir quoi y taper.', fix: 'Ajouter un <label>' },
  { id: 'button', t: 'Faux bouton en <div>', d: 'Cliquable à la souris, mais impossible à atteindre au clavier.', fix: 'Utiliser <button>' },
];
const fx = { alt: false, contrast: false, label: false, button: false };
const IMG = '../assets/img/photo-3482.svg';
const ALT = 'Bouteille de Château Marc 2020, vin rouge';
const COL = () => (fx.contrast ? '#6b6b6b' : '#c4c4c4');
function cardHTML(forCode) {
  const src = forCode ? 'photo-3482.svg' : IMG;
  return [
    `<article class="prod">`,
    `  <img src="${src}"${fx.alt ? ` alt="${ALT}"` : ''}>`,
    `  <h3>Château Marc 2020</h3>`,
    `  <p class="prix" style="color:${COL()}">18,50 €</p>`,
    ...(fx.label ? [`  <label for="qte">Quantité</label>`] : []),
    `  <input id="qte" type="number" value="1" min="1">`,
    fx.button ? `  <button class="panier">Ajouter au panier</button>` : `  <div class="panier" onclick="ajouter()">Ajouter au panier</div>`,
    `</article>`,
  ].join('\n');
}
/** Rapport de contraste WCAG entre deux couleurs hexadécimales. */
function contrast(a, b) {
  const lum = (hex) => {
    const c = hex.match(/\w\w/g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
let kbIdx = -1, kbSeen = new Set(), srBusy = false;
function renderA11y() {
  $('#a11yFix').innerHTML = FIXES.map((f) => `<div class="fx ${fx[f.id] ? 'done' : ''}"><b>${fx[f.id] ? '✓' : '⚠'} ${esc(f.t)}</b><span>${esc(f.d)}</span><button type="button" class="btn btn-sm ${fx[f.id] ? 'btn-o' : 'btn-y'}" data-fx="${f.id}" aria-pressed="${fx[f.id]}">${fx[f.id] ? 'Annuler' : esc(f.fix)}</button></div>`).join('');
  $('#prodStage').innerHTML = cardHTML(false);
  $('#prodStage').querySelector('.panier').addEventListener('click', addToCart);
  $('#a11yCode').innerHTML = HL.html(cardHTML(true));
  const n = Object.values(fx).filter(Boolean).length;
  const score = [52, 64, 78, 89, 100][n];
  $('#a11yScore').innerHTML = `Score accessibilité <b class="${n === 4 ? 'ok' : n >= 2 ? 'mid' : 'ko'}">${score}</b>`;
  const r = contrast(COL(), '#ffffff');
  $('#contrast').innerHTML = `<span>Contraste du prix</span><b class="${r >= 4.5 ? 'ok' : 'ko'}">${r.toFixed(1).replace('.', ',')} : 1</b><small>minimum conseillé : 4,5 : 1 (norme WCAG)</small>`;
  kbIdx = -1; kbSeen = new Set();
  $('#kbInfo').textContent = 'Pas de souris : naviguez avec Tab, validez avec Entrée.';
  if (n === 4) $('#a11yT').innerHTML = '<b>Fiche accessible !</b> Et pour tout le monde : un bon contraste aide au soleil, un vrai bouton marche au clavier, et Google lit aussi les textes alternatifs.';
}
function addToCart() {
  const st = $('#prodStage .prod');
  st.classList.remove('added'); void st.offsetWidth; st.classList.add('added');
  $('#kbInfo').textContent = '✓ Ajouté au panier !';
}
$('#a11yFix').addEventListener('click', (e) => {
  const b = e.target.closest('[data-fx]'); if (!b || srBusy) return;
  fx[b.dataset.fx] = !fx[b.dataset.fx]; renderA11y();
  const f = FIXES.find((x) => x.id === b.dataset.fx);
  if (Object.values(fx).filter(Boolean).length < 4) $('#a11yT').innerHTML = fx[f.id] ? `<b>Corrigé :</b> ${esc(f.t.toLowerCase())}. Relancez le lecteur d'écran ou le clavier pour voir la différence.` : 'Défaut remis. Comparez avant et après.';
});
$('#vision').addEventListener('change', () => { $('#prodStage').dataset.v = $('#vision').value; });

/* Clavier : seuls les éléments focusables reçoivent le focus. */
$('#kbTab').addEventListener('click', () => {
  const list = $$('#prodStage input, #prodStage button, #prodStage a[href], #prodStage [tabindex]');
  kbIdx++;
  if (kbIdx >= list.length) {
    kbIdx = -1;
    $('#kbInfo').innerHTML = fx.button ? 'Fin de la fiche : retour au début.' : '<b class="ko">Fin de la fiche… et le bouton « Ajouter au panier » n\'a jamais reçu le focus.</b> Sans souris, impossible de commander.';
    if (!fx.button) $('#a11yT').innerHTML = 'Un <code>&lt;div&gt;</code> n\'est pas focusable : la touche Tab le saute. Un vrai <code>&lt;button&gt;</code> est accessible au clavier sans une ligne de code en plus.';
    document.activeElement?.blur?.();
    return;
  }
  const el = list[kbIdx]; el.focus({ preventScroll: true });
  $('#kbInfo').textContent = `Focus sur : ${el.tagName === 'BUTTON' ? 'le bouton « ' + el.textContent + ' »' : 'le champ quantité'}`;
});
$('#kbEnter').addEventListener('click', () => {
  const el = $$('#prodStage input, #prodStage button')[kbIdx];
  if (el?.tagName === 'BUTTON') { el.focus({ preventScroll: true }); addToCart(); }
  else $('#kbInfo').textContent = kbIdx < 0 ? 'Rien n\'a le focus : appuyez d\'abord sur Tab.' : 'Entrée sur le champ quantité : rien ne se passe.';
});

/* Lecteur d'écran : on parcourt le vrai DOM de la fiche et on énonce chaque élément. */
function announce(el) {
  switch (el.tagName) {
    case 'IMG': return el.alt ? { t: `image, ${el.alt}` } : { t: `image, ${el.getAttribute('src').split('/').pop()}`, bad: true, why: 'un nom de fichier, aucune description' };
    case 'H3': return { t: `titre de niveau 3, ${el.textContent}` };
    case 'P': return { t: el.textContent };
    case 'LABEL': return null;
    case 'INPUT': {
      const lab = el.id && $(`#prodStage label[for="${el.id}"]`);
      return lab ? { t: `${lab.textContent}, zone d'édition numérique, ${el.value}` } : { t: `zone d'édition numérique, ${el.value}`, bad: true, why: 'une quantité ? un code promo ? on ne sait pas' };
    }
    case 'BUTTON': return { t: `bouton, ${el.textContent}` };
    default: return { t: `${el.textContent}`, bad: true, why: 'aucun rôle : rien n\'indique que c\'est cliquable' };
  }
}
$('#srPlay').addEventListener('click', async () => {
  if (srBusy) return;
  srBusy = true; $('#srPlay').disabled = true;
  const out = $('#srOut'); out.innerHTML = '';
  const voice = $('#srVoice').checked && 'speechSynthesis' in window;
  let bad = 0;
  for (const el of $('#prodStage .prod').children) {
    const a = announce(el); if (!a) continue;
    if (a.bad) bad++;
    el.classList.add('sr-on');
    out.insertAdjacentHTML('beforeend', `<div class="${a.bad ? 'r' : 'g'}">🔈 « ${esc(a.t)} »${a.bad ? ` <span class="m">← ${esc(a.why || 'incompréhensible')}</span>` : ''}</div>`);
    if (voice) { try { const u = new SpeechSynthesisUtterance(a.t); u.lang = 'fr-FR'; speechSynthesis.speak(u); } catch { /* voix indisponible */ } }
    await PO.sleep(voice ? 1700 : 900);
    el.classList.remove('sr-on');
  }
  $('#a11yT').innerHTML = bad
    ? `<b>${bad} passage${bad > 1 ? 's' : ''} incompréhensible${bad > 1 ? 's' : ''}</b> pour une personne aveugle. Le lecteur d'écran ne voit pas la page : il lit le HTML. C'est le code qui doit tout dire.`
    : '<b>Tout est clair à l\'oreille.</b> Chaque élément dit ce qu\'il est et ce qu\'il contient.';
  srBusy = false; $('#srPlay').disabled = false;
});
renderA11y();
})();
