/**
 * Page : Programmation
 * 1. Robot programmé par blocs (séquence, boucle, condition), avec le JavaScript équivalent.
 * 2. Exécution pas à pas d'un programme et de ses variables.
 * 3. Mini-jeu 2D : boucle de jeu, évènements clavier / souris, collisions.
 */
(function () {
  'use strict';

PO.shell('prog');
const {$, $$, esc} = PO;

/* =====================================================================
   1. ROBOT
   ===================================================================== */
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // est, sud, ouest, nord
const ARROWS = ['→', '↓', '←', '↑'];

/** Blocs disponibles : libellé, code généré, conteneur ou non. */
const BLOCKS = {
  fwd:   { label: 'Avancer',              cls: 'mv' },
  left:  { label: 'Tourner à gauche ↺',   cls: 'mv' },
  right: { label: 'Tourner à droite ↻',   cls: 'mv' },
  rep:   { label: 'Répéter … fois',        cls: 'lp', box: true },
  wh:    { label: 'Tant que pas arrivé',  cls: 'lp', box: true },
  iff:   { label: 'Si mur devant … sinon', cls: 'cd', box: true },
};

const corridor = (len) => ['S' + '.'.repeat(len - 1) + 'F'];

const LEVELS = [
  { name: 'Séquence', palette: ['fwd', 'left', 'right'], max: 4,
    maps: () => [['S...F']],
    goal: 'Amenez le robot sur le drapeau. Les instructions s\'exécutent dans l\'ordre, une par une.',
    hint: '4 blocs « Avancer » à la suite.',
    win: 'Une séquence : quatre instructions, dans l\'ordre. C\'est la base de tout programme.' },
  { name: 'Boucle', palette: ['fwd', 'left', 'right', 'rep'], max: 2,
    maps: () => [['S........F']],
    goal: '9 cases à parcourir… mais 2 blocs maximum. Il va falloir répéter.',
    hint: 'Ajoutez « Répéter », réglez-le sur 9, puis mettez « Avancer » à l\'intérieur.',
    win: 'Une boucle « for » : on écrit l\'instruction une fois, l\'ordinateur la répète.' },
  { name: 'Escalier', palette: ['fwd', 'left', 'right', 'rep'], max: 5,
    maps: () => [['####F', '###..', '##..#', '#..##', 'S.###']],
    goal: 'Montez l\'escalier en 5 blocs maximum. Repérez le motif qui se répète.',
    hint: 'Répéter 4 fois : Avancer, Tourner à gauche, Avancer, Tourner à droite.',
    win: 'Trouver le motif qui se répète, c\'est exactement le travail d\'un développeur.' },
  { name: 'Tant que', palette: ['fwd', 'left', 'right', 'rep', 'wh'], max: 2,
    maps: () => { const l = [4, 6, 9].sort(() => Math.random() - 0.5); return l.map(corridor); },
    goal: 'La longueur du couloir change à chaque essai. Votre programme doit marcher dans tous les cas.',
    hint: '« Tant que pas arrivé » avec « Avancer » à l\'intérieur.',
    win: 'Une boucle « while » : on ne sait pas combien de fois répéter, on répète tant que la condition est vraie.' },
  { name: 'Labyrinthe', palette: ['fwd', 'left', 'right', 'rep', 'wh', 'iff'], max: 4,
    maps: () => [['S....', '####.', '..F#.', '.###.', '.....']],
    goal: 'Le robot doit trouver seul son chemin dans la spirale. 4 blocs maximum.',
    hint: 'Tant que pas arrivé → Si mur devant : tourner à droite, sinon : avancer.',
    win: 'Boucle + condition : le programme ne suit plus un chemin écrit d\'avance, il réagit à ce qu\'il voit. C\'est un algorithme.' },
];

let lvl = 0;
const solved = new Set();
let prog = [];            // liste racine des blocs
let target = prog;        // liste où s'ajoutent les nouveaux blocs
let uid = 0;
let running = 0;          // jeton d'exécution (0 = arrêté)
let world = null;         // état courant du plateau

const newBlock = (t) => {
  const b = { id: ++uid, t };
  if (t === 'rep') { b.n = 3; b.body = []; }
  if (t === 'wh') b.body = [];
  if (t === 'iff') { b.body = []; b.alt = []; }
  return b;
};
const count = (list) => list.reduce((s, b) => s + 1 + (b.body ? count(b.body) : 0) + (b.alt ? count(b.alt) : 0), 0);

/** Retrouve la liste et la position d'un bloc. */
function locate(id, list = prog) {
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (b.id === id) return { list, i, b };
    for (const sub of [b.body, b.alt]) { const r = sub && locate(id, sub); if (r) return r; }
  }
  return null;
}
/** Retrouve une liste (racine, corps ou sinon) à partir de son identifiant d'affichage. */
function listById(key) {
  if (key === 'root') return prog;
  const [id, part] = key.split(':');
  const r = locate(+id);
  return r && (part === 'alt' ? r.b.alt : r.b.body);
}

/** La liste est-elle encore dans le programme ? */
function reachable(l, list = prog) {
  return l === list || list.some((b) => (b.body && reachable(l, b.body)) || (b.alt && reachable(l, b.alt)));
}

/* ---------- affichage du programme ---------- */
function slot(list, key, ph) {
  return `<div class="slot ${list === target ? 'tg' : ''}" data-l="${key}">${list.map(blockHtml).join('')}<span class="ph">${list === target ? '＋ les nouveaux blocs arrivent ici' : ph}</span></div>`;
}
function blockHtml(b) {
  const x = `<button type="button" class="x" data-del="${b.id}" aria-label="Supprimer le bloc">×</button>`;
  const head = {
    fwd: 'Avancer', left: 'Tourner à gauche ↺', right: 'Tourner à droite ↻',
    rep: `Répéter <button type="button" class="nb" data-dec="${b.id}" aria-label="Moins">−</button><b>${b.n}</b><button type="button" class="nb" data-inc="${b.id}" aria-label="Plus">+</button> fois`,
    wh: 'Tant que pas arrivé', iff: 'Si mur devant',
  }[b.t];
  let inner = '';
  if (b.t === 'rep' || b.t === 'wh') inner = slot(b.body, b.id + ':body', 'cliquez ici puis ajoutez des blocs');
  if (b.t === 'iff') inner = slot(b.body, b.id + ':body', 'alors…') + '<span class="else">sinon</span>' + slot(b.alt, b.id + ':alt', 'sinon…');
  return `<div class="blk ${BLOCKS[b.t].cls}" data-b="${b.id}"><span class="bh">${head}${x}</span>${inner}</div>`;
}

function codeLines(list, ind = 0, out = []) {
  const pad = '  '.repeat(ind);
  for (const b of list) {
    if (b.t === 'fwd') out.push([pad + '<span class="f">avancer</span>();', b.id]);
    if (b.t === 'left') out.push([pad + '<span class="f">tournerGauche</span>();', b.id]);
    if (b.t === 'right') out.push([pad + '<span class="f">tournerDroite</span>();', b.id]);
    if (b.t === 'rep') { out.push([`${pad}<span class="k">for</span> (<span class="k">let</span> i = <span class="n">0</span>; i &lt; <span class="n">${b.n}</span>; i++) {`, b.id]); codeLines(b.body, ind + 1, out); out.push([pad + '}', b.id]); }
    if (b.t === 'wh') { out.push([`${pad}<span class="k">while</span> (!<span class="f">surLeDrapeau</span>()) {`, b.id]); codeLines(b.body, ind + 1, out); out.push([pad + '}', b.id]); }
    if (b.t === 'iff') {
      out.push([`${pad}<span class="k">if</span> (<span class="f">murDevant</span>()) {`, b.id]); codeLines(b.body, ind + 1, out);
      out.push([`${pad}} <span class="k">else</span> {`, b.id]); codeLines(b.alt, ind + 1, out); out.push([pad + '}', b.id]);
    }
  }
  return out;
}

function renderProg() {
  $('#ws').innerHTML = slot(prog, 'root', 'Votre programme est vide : cliquez sur un bloc à gauche.');
  const lines = codeLines(prog);
  $('#js').innerHTML = '<span class="c">// Le même programme, en JavaScript</span>\n' +
    (lines.length ? lines.map(([t, id]) => `<span class="ln" data-id="${id}">${t}</span>`).join('\n') : '<span class="c">// (vide)</span>');
  const n = count(prog), max = LEVELS[lvl].max;
  const b = $('#budget');
  b.textContent = `${n} / ${max} blocs`;
  b.classList.toggle('over', n > max);
}

function renderPalette() {
  $('#palette').innerHTML = LEVELS[lvl].palette.map((t) =>
    `<button type="button" class="blk pal ${BLOCKS[t].cls}" data-add="${t}"><span class="bh">${BLOCKS[t].label}</span></button>`).join('');
}

function renderLevels() {
  $('#lvls').innerHTML = LEVELS.map((l, i) =>
    `<button type="button" role="tab" aria-selected="${i === lvl}" class="${i === lvl ? 'on' : ''} ${solved.has(i) ? 'ok' : ''}" data-lv="${i}"><span class="n">${solved.has(i) ? '✓' : i + 1}</span>${l.name}</button>`).join('');
}

/* ---------- plateau ---------- */
function makeWorld(map) {
  const w = { map, rows: map.length, cols: map[0].length, d: 0, steps: 0 };
  map.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'S') { w.x = x; w.y = y; } if (c === 'F') { w.fx = x; w.fy = y; } }));
  return w;
}
const isWall = (w, x, y) => x < 0 || y < 0 || x >= w.cols || y >= w.rows || w.map[y][x] === '#';
const ahead = (w) => [w.x + DIRS[w.d][0], w.y + DIRS[w.d][1]];
const onFlag = (w) => w.x === w.fx && w.y === w.fy;

function renderBoard(w) {
  const board = $('#board');
  board.style.setProperty('--cols', w.cols);
  board.style.setProperty('--rows', w.rows);
  board.innerHTML = w.map.map((row) => [...row].map((c) =>
    `<i class="${c === '#' ? 'w' : ''}">${c === 'F' ? '🏁' : ''}</i>`).join('')).join('') +
    `<span class="bot" id="bot"><b>🤖</b><em id="dir">${ARROWS[w.d]}</em></span>`;
  placeBot(w);
}
function placeBot(w) {
  const bot = $('#bot');
  bot.style.transform = `translate(${w.x * 100}%, ${w.y * 100}%)`;
  $('#dir').textContent = ARROWS[w.d];
}

/* ---------- interpréteur (générateur : un pas = un évènement) ---------- */
class Crash extends Error {}
class Loop extends Error {}
const MAX_STEPS = 200;

function* runList(list, w) { for (const b of list) yield* runBlock(b, w); }
function* runBlock(b, w) {
  if (++w.steps > MAX_STEPS) throw new Loop();
  yield { hl: b.id };
  switch (b.t) {
    case 'fwd': {
      const [nx, ny] = ahead(w);
      if (isWall(w, nx, ny)) throw new Crash();
      w.x = nx; w.y = ny; yield { move: true }; break;
    }
    case 'left': w.d = (w.d + 3) % 4; yield { move: true }; break;
    case 'right': w.d = (w.d + 1) % 4; yield { move: true }; break;
    case 'rep': for (let i = 0; i < b.n; i++) yield* runList(b.body, w); break;
    case 'wh':
      while (!onFlag(w)) {
        if (++w.steps > MAX_STEPS) throw new Loop();
        yield { hl: b.id };
        yield* runList(b.body, w);
      }
      break;
    case 'iff': { const [nx, ny] = ahead(w); yield* runList(isWall(w, nx, ny) ? b.body : b.alt, w); break; }
  }
}
/** Exécution silencieuse (sans animation), pour vérifier les autres variantes du niveau. */
function simulate(map) {
  const w = makeWorld(map);
  try { for (const _ of runList(prog, w)); } catch (e) { return { ok: false, why: e instanceof Loop ? 'loop' : 'crash', w }; }
  return { ok: onFlag(w), why: 'end', w };
}

function cap(icon, text) { $('#capN').textContent = icon; $('#capT').innerHTML = text; }
function highlight(id) {
  $$('#ws .blk.run, #js .ln.run').forEach((e) => e.classList.remove('run'));
  if (id == null) return;
  $(`#ws .blk[data-b="${id}"]`)?.classList.add('run');
  $$(`#js .ln[data-id="${id}"]`).forEach((e) => e.classList.add('run'));
}
function lock(on) {
  $$('#palette button, #ws button, #lvls button, #hint').forEach((b) => { b.disabled = on; });
  $('#ws').classList.toggle('locked', on);
  $('#run').textContent = on ? '■ Arrêter' : '▶ Exécuter';
}

async function run() {
  if (running) { running = 0; return; }
  const L = LEVELS[lvl];
  if (!prog.length) return cap('🤔', 'Le programme est vide : ajoutez des blocs à gauche.');
  if (count(prog) > L.max) return cap('✋', `Trop de blocs : ${count(prog)} pour ${L.max} autorisés. Cherchez ce qui se répète.`);
  const maps = L.maps();
  world = makeWorld(maps[0]);
  renderBoard(world);
  const token = running = Date.now();
  lock(true);
  cap('▶', 'Exécution…');
  await PO.sleep(250);
  let result = 'end';
  try {
    for (const ev of runList(prog, world)) {
      if (running !== token) { result = 'stop'; break; }
      if (ev.hl) { highlight(ev.hl); await PO.sleep(140); }
      if (ev.move) { placeBot(world); await PO.sleep(330); }
    }
  } catch (e) {
    result = e instanceof Loop ? 'loop' : 'crash';
  }
  highlight(null);
  const bot = $('#bot');
  if (result === 'crash') { bot.classList.add('crash'); cap('💥', 'Le robot a foncé dans un mur ! Regardez la ligne surlignée en dernier : c\'est là que ça coince.'); }
  else if (result === 'loop') cap('♾️', '<b>Boucle infinie</b> : le robot tourne en rond sans jamais atteindre le drapeau. L\'ordinateur, lui, ne s\'arrêterait jamais.');
  else if (result === 'stop') cap('■', 'Exécution arrêtée.');
  else if (!onFlag(world)) cap('🤏', 'Le programme est terminé… mais le robot n\'est pas sur le drapeau.');
  else {
    // le programme doit aussi marcher sur les autres variantes du niveau
    const fail = maps.slice(1).map((m) => ({ m, r: simulate(m) })).find((x) => !x.r.ok);
    if (fail) cap('🤨', `Bravo pour ce couloir… mais avec un couloir de ${fail.m[0].length} cases, votre programme ${fail.r.why === 'crash' ? 'fonce dans le mur' : 's\'arrête avant le drapeau'}. Il faut une boucle qui s'adapte.`);
    else {
      bot.classList.add('win'); solved.add(lvl); renderLevels();
      cap('🏆', `<b>Réussi !</b> ${L.win}${lvl < LEVELS.length - 1 ? ' Passez au niveau suivant.' : ' Vous avez écrit votre premier algorithme.'}`);
    }
  }
  running = 0;
  lock(false);
}

function loadLevel(i) {
  lvl = i; prog = []; target = prog; uid = 0;
  renderLevels(); renderPalette(); renderProg();
  world = makeWorld(LEVELS[i].maps()[0]);
  renderBoard(world);
  cap('🎯', LEVELS[i].goal);
}
function resetBoard() {
  running = 0;
  world = makeWorld(LEVELS[lvl].maps()[0]);
  renderBoard(world); highlight(null);
  cap('🎯', LEVELS[lvl].goal);
}

$('#palette').addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]'); if (!b || running) return;
  const blk = newBlock(b.dataset.add);
  target.push(blk);
  if (blk.body) target = blk.body;      // on « entre » dans le conteneur qu'on vient de poser
  renderProg(); resetBoard();
});
$('#ws').addEventListener('click', (e) => {
  if (running) return;
  const del = e.target.closest('[data-del]'), inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]');
  if (del) {
    const r = locate(+del.dataset.del);
    if (r) r.list.splice(r.i, 1);
    if (!reachable(target)) target = r ? r.list : prog;   // la cible était dans le bloc supprimé
  } else if (inc || dec) {
    const r = locate(+(inc || dec).dataset[inc ? 'inc' : 'dec']);
    if (r) r.b.n = Math.min(12, Math.max(1, r.b.n + (inc ? 1 : -1)));
  } else {
    const s = e.target.closest('.slot');
    if (s) target = listById(s.dataset.l) || prog;
  }
  renderProg(); resetBoard();
});
$('#lvls').addEventListener('click', (e) => { const b = e.target.closest('[data-lv]'); if (b && !running) loadLevel(+b.dataset.lv); });
$('#run').addEventListener('click', run);
$('#reset').addEventListener('click', () => { if (!running) { prog.length = 0; target = prog; renderProg(); resetBoard(); } else running = 0; });
$('#hint').addEventListener('click', () => cap('💡', LEVELS[lvl].hint));
$$('[data-speed]').forEach(PO.speedControl);
loadLevel(0);

/* =====================================================================
   2. EXÉCUTION PAS À PAS
   ===================================================================== */
const PRIX = [12, 25, 8, 60];
function source(promo) {
  return [
    `<span class="k">const</span> codePromo = <span class="s">"${promo ? 'CESI' : ''}"</span>;`,
    `<span class="k">const</span> prix = [<span class="n">${PRIX.join('</span>, <span class="n">')}</span>];`,
    `<span class="k">let</span> total = <span class="n">0</span>;`,
    `<span class="k">for</span> (<span class="k">const</span> p <span class="k">of</span> prix) {`,
    `  total = total + p;`,
    `}`,
    `<span class="k">if</span> (codePromo === <span class="s">"CESI"</span>) {`,
    `  total = total * <span class="n">0.9</span>;   <span class="c">// -10 %</span>`,
    `}`,
    `<span class="k">if</span> (total &gt; <span class="n">100</span>) {`,
    `  console.<span class="f">log</span>(<span class="s">"Livraison offerte !"</span>);`,
    `} <span class="k">else</span> {`,
    `  console.<span class="f">log</span>(<span class="s">"Livraison : 5 €"</span>);`,
    `}`,
    `console.<span class="f">log</span>(<span class="s">"Total : "</span> + total + <span class="s">" €"</span>);`,
  ];
}
const fmt = (v) => (typeof v === 'string' ? `"${v}"` : Array.isArray(v) ? `[${v.join(', ')}]` : String(+v.toFixed(2)));

/** Construit la trace d'exécution : une entrée par ligne exécutée. */
function buildTrace(promo) {
  const T = [], vars = {}, out = [];
  const step = (line, expl, changed) => T.push({ line, vars: { ...vars }, out: [...out], expl, changed });
  vars.codePromo = promo ? 'CESI' : '';
  step(1, `On crée la variable <b>codePromo</b>. ${promo ? 'Le client a saisi « CESI ».' : 'Le client n\'a pas de code promo.'}`, 'codePromo');
  vars.prix = PRIX; step(2, 'Un <b>tableau</b> : une seule variable qui contient les 4 prix du panier.', 'prix');
  vars.total = 0; step(3, '<b>total</b> démarre à 0. <span class="mono">let</span> veut dire qu\'il pourra changer.', 'total');
  for (const p of PRIX) {
    vars.p = p; step(4, `La boucle prend l'élément suivant du tableau : <b>p</b> vaut ${p}.`, 'p');
    vars.total += p; step(5, `total = ${fmt(vars.total - p)} + ${p} = <b>${fmt(vars.total)}</b>`, 'total');
  }
  delete vars.p;
  step(4, 'Plus d\'élément dans le tableau : on sort de la boucle. La variable p n\'existe plus.', null);
  step(7, `Condition : codePromo vaut « ${vars.codePromo} »… ${promo ? 'c\'est <b>vrai</b>, on entre dans le bloc.' : 'c\'est <b>faux</b>, on saute le bloc.'}`, null);
  if (promo) { vars.total *= 0.9; step(8, `Remise de 10 % : total = <b>${fmt(vars.total)}</b>`, 'total'); }
  const big = vars.total > 100;
  step(10, `Condition : ${fmt(vars.total)} &gt; 100 ? ${big ? '<b>Vrai</b>.' : '<b>Faux</b>, on va dans le « else ».'}`, null);
  if (big) { out.push('Livraison offerte !'); step(11, 'On affiche un message dans la console.', null); }
  else { out.push('Livraison : 5 €'); step(13, 'On affiche un message dans la console.', null); }
  out.push(`Total : ${fmt(vars.total)} €`);
  step(15, promo ? 'Surprise : avec la remise, le total passe sous 100 € et la livraison devient payante. Un vrai bug métier, trouvé en suivant les variables !' : 'Fin du programme. Cochez « Code promo » et relancez : le résultat va vous surprendre.', null);
  return T;
}

let trace = [], ti = -1, autoRun = 0;
function renderTrace() {
  const promo = $('#promo').checked, cur = trace[ti];
  $('#tcode').innerHTML = source(promo).map((l, i) =>
    `<span class="ln${cur && cur.line === i + 1 ? ' run' : ''}"><span class="no">${String(i + 1).padStart(2, ' ')}</span>${l}</span>`).join('\n');
  const vars = cur ? cur.vars : {};
  $('#vars tbody').innerHTML = Object.keys(vars).length
    ? Object.entries(vars).map(([k, v]) => `<tr class="${cur.changed === k ? 'chg' : ''}"><td class="mono">${k}</td><td class="mono">${esc(fmt(v))}</td></tr>`).join('')
    : '<tr><td colspan="2" class="muted">Aucune variable pour l\'instant</td></tr>';
  $('#tout').textContent = cur && cur.out.length ? cur.out.map((o) => '> ' + o).join('\n') : ' ';
  $('#trN').textContent = cur ? `L${cur.line}` : '—';
  $('#trT').innerHTML = cur ? cur.expl : 'Le programme n\'a pas encore démarré. Cliquez sur « Ligne suivante ».';
  $('#stepNext').disabled = ti >= trace.length - 1;
}
function resetTrace() { autoRun = 0; trace = buildTrace($('#promo').checked); ti = -1; renderTrace(); }
$('#stepNext').addEventListener('click', () => { autoRun = 0; if (ti < trace.length - 1) { ti++; renderTrace(); } });
$('#stepReset').addEventListener('click', resetTrace);
$('#promo').addEventListener('change', resetTrace);
$('#stepAuto').addEventListener('click', async () => {
  if (ti >= trace.length - 1) resetTrace();
  const tok = autoRun = Date.now();
  while (autoRun === tok && ti < trace.length - 1) { ti++; renderTrace(); await PO.sleep(900); }
});
resetTrace();

/* =====================================================================
   3. MINI-JEU 2D
   ===================================================================== */
const cv = $('#cv'), ctx = cv.getContext('2d');
const W = cv.width, H = cv.height;
const G = { on: false, objs: [], x: W / 2, score: 0, lives: 3, spawn: 0, keys: {}, pointer: null, last: 0, fps: 60, frames: 0, fpsT: 0 };
const BASKET = { w: 90, h: 34, y: H - 48 };
const opt = () => ({ grav: +$('#gGrav').value, rate: +$('#gRate').value, spd: +$('#gSpd').value, col: $('#gCol').checked, box: $('#gBox').checked });

function gameCode() {
  const o = opt();
  const col = o.col
    ? `    <span class="k">if</span> (<span class="f">touche</span>(panier, objet)) {\n      objet.bombe ? vies-- : score++;\n      <span class="f">supprimer</span>(objet);\n    }`
    : `    <span class="c">// if (touche(panier, objet)) { … }   ← désactivé</span>`;
  $('#gCode').innerHTML =
`<span class="k">function</span> <span class="f">boucle</span>() {        <span class="c">// ~${Math.round(G.fps)} fois par seconde</span>
  panier.x += touches.droite ? <span class="n">${o.spd}</span> : <span class="n">0</span>;
  <span class="k">for</span> (<span class="k">const</span> objet <span class="k">of</span> objets) {
    objet.vitesse += <span class="n">${o.grav}</span>;   <span class="c">// gravité</span>
    objet.y += objet.vitesse;
${col}
  }
  <span class="f">dessiner</span>();
  <span class="f">requestAnimationFrame</span>(boucle);
}`;
}

function spawn() {
  const bomb = Math.random() < 0.28;
  G.objs.push({ x: 30 + Math.random() * (W - 60), y: -20, vy: 40 + Math.random() * 40, bomb, r: 17 });
}
const hit = (o) => Math.abs(o.x - G.x) < BASKET.w / 2 + o.r * 0.7 && Math.abs(o.y - (BASKET.y + BASKET.h / 2)) < BASKET.h / 2 + o.r * 0.7;

function draw() {
  const o = opt();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fffbe0'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e6e6e6'; ctx.fillRect(0, H - 12, W, 12);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '32px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  for (const b of G.objs) {
    ctx.fillText(b.bomb ? '💣' : '🍇', b.x, b.y);
    if (o.box) { ctx.strokeStyle = b.bomb ? '#e0393e' : '#17914f'; ctx.lineWidth = 2; ctx.strokeRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); }
  }
  ctx.fillStyle = '#0b0b0c'; ctx.fillRect(G.x - BASKET.w / 2, BASKET.y, BASKET.w, BASKET.h);
  ctx.fillStyle = '#FBE216'; ctx.fillRect(G.x - BASKET.w / 2 + 6, BASKET.y + 6, BASKET.w - 12, 6);
  if (o.box) { ctx.strokeStyle = '#2f6fde'; ctx.lineWidth = 2; ctx.strokeRect(G.x - BASKET.w / 2, BASKET.y, BASKET.w, BASKET.h); }
  if (!G.on) {
    ctx.fillStyle = 'rgba(11,11,12,.72)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = '700 26px Outfit, Arial, sans-serif';
    ctx.fillText(G.lives <= 0 ? `Partie terminée · score ${G.score}` : 'Attrapez les 🍇, évitez les 💣', W / 2, H / 2 - 14);
    ctx.font = '500 16px Outfit, Arial, sans-serif'; ctx.fillStyle = '#FBE216';
    ctx.fillText('Cliquez sur « Jouer »', W / 2, H / 2 + 22);
  }
}

function hud() {
  $('#gScore').textContent = 'Score ' + G.score;
  $('#gLives').textContent = G.lives > 0 ? '❤️'.repeat(G.lives) : '💀';
}

function frame(t) {
  if (!G.on) return;
  const dt = Math.min(0.05, (t - (G.last || t)) / 1000); G.last = t;
  const o = opt();
  // 1. entrées
  const dir = (G.keys.ArrowRight ? 1 : 0) - (G.keys.ArrowLeft ? 1 : 0);
  if (dir) G.x += dir * o.spd * 60 * dt;
  else if (G.pointer != null) G.x += Math.max(-o.spd * 60 * dt, Math.min(o.spd * 60 * dt, G.pointer - G.x));
  G.x = Math.max(BASKET.w / 2, Math.min(W - BASKET.w / 2, G.x));
  // 2. apparition
  G.spawn += dt * o.rate; while (G.spawn >= 1) { G.spawn--; spawn(); }
  // 3. physique et collisions
  for (const b of G.objs) {
    b.vy += o.grav * 260 * dt;
    b.y += b.vy * dt;
    if (o.col && !b.gone && hit(b)) { b.gone = true; if (b.bomb) G.lives--; else G.score++; hud(); }
    if (b.y > H + 30) { b.gone = true; }
  }
  G.objs = G.objs.filter((b) => !b.gone);
  if (G.lives <= 0) { G.on = false; $('#gPlay').textContent = '▶ Rejouer'; $('#gCap').textContent = `Partie terminée : ${G.score} raisins. Essayez avec une gravité plus faible ou plus forte…`; }
  // 4. dessin
  draw();
  G.frames++; if (t - G.fpsT > 1000) { G.fps = G.frames * 1000 / (t - G.fpsT); G.frames = 0; G.fpsT = t; $('#gFps').textContent = `${Math.round(G.fps)} images / seconde · ${G.objs.length} objet(s) à l'écran`; gameCode(); }
  requestAnimationFrame(frame);
}

$('#gPlay').addEventListener('click', () => {
  Object.assign(G, { on: true, objs: [], score: 0, lives: 3, spawn: 0.7, last: 0, frames: 0, fpsT: performance.now() });
  hud(); $('#gPlay').textContent = '↺ Recommencer';
  requestAnimationFrame(frame);
});
addEventListener('keydown', (e) => {
  if (!G.on || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const r = cv.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  G.keys[e.key] = true; G.pointer = null; e.preventDefault();
});
addEventListener('keyup', (e) => { G.keys[e.key] = false; });
cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); G.pointer = (e.clientX - r.left) * W / r.width; });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); G.pointer = (e.clientX - r.left) * W / r.width; });

[['gGrav', 'gGravV'], ['gRate', 'gRateV'], ['gSpd', 'gSpdV']].forEach(([i, o]) => $('#' + i).addEventListener('input', () => { $('#' + o).textContent = $('#' + i).value; gameCode(); if (!G.on) draw(); }));
$('#gCol').addEventListener('change', () => {
  gameCode();
  $('#gCap').textContent = $('#gCol').checked
    ? 'Collisions réactivées : chaque image, le jeu compare la boîte du panier avec celle de chaque objet.'
    : 'Sans test de collision, les objets traversent le panier : le jeu ne « voit » rien, il ne fait que ce qu\'on lui a écrit.';
});
$('#gBox').addEventListener('change', () => { if (!G.on) draw(); });
gameCode(); draw(); hud();
})();
