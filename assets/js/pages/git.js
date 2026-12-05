/**
 * Page : Démo 02 · Git
 * Commits, branches et travail en équipe
 */
(function () {
  'use strict';

PO.shell('git');
const {$, $$, esc} = PO;

/* ================= 1. pourquoi ================= */
const BAD = ['site.html', 'site_v2.html', 'site_v2_corrigé.html', 'site_FINAL.html', 'site_FINAL_v2.html', 'site_FINAL_vraiment.html', 'site_FINAL_Tom_modifs.html', 'site_FINAL_ne_pas_toucher.html'];
const GOOD = [['a1f3', 'Crée la page d\'accueil', 'Marc · lundi'], ['7c2e', 'Ajoute la liste des vins', 'Marc · mardi'], ['b90d', 'Corrige le prix du Chablis', 'Tom · mardi'], ['e44a', 'Ajoute les filtres', 'Léa · jeudi'], ['f01b', 'Version 1 en ligne 🎉', 'Marc · vendredi']];
let whyRun = 0;
$('#whyPlay').addEventListener('click', async () => {
  const run = ++whyRun; $('#flA').innerHTML = ''; $('#flB').innerHTML = '';
  $('#whyN').textContent = '😱'; $('#whyT').textContent = 'Sans Git, on copie le fichier à chaque version… et plus personne ne sait lequel est le bon.';
  for (let i = 0; i < BAD.length; i++){ if (run !== whyRun) return; $('#flA').insertAdjacentHTML('beforeend', `<span class="${i > 4 ? 'bad' : ''}">📄 ${BAD[i]}</span>`); await PO.sleep(420); }
  await PO.sleep(600); if (run !== whyRun) return;
  $('#whyN').textContent = '😎'; $('#whyT').textContent = 'Avec Git : UN seul fichier, et un historique. Chaque « commit » est une photo du projet avec un message, un auteur et une date.';
  for (const [h, m, w] of GOOD){ if (run !== whyRun) return; $('#flB').insertAdjacentHTML('beforeend', `<span><code>${h}</code>${m}<br><small>${w}</small></span>`); await PO.sleep(550); }
  if (run !== whyRun) return;
  $('#whyN').textContent = '⏪'; $('#whyT').textContent = 'Un bug vendredi ? On revient au commit de jeudi en une commande. Et on sait qui a changé quoi, et pourquoi.';
});

/* ================= 2. simulateur ================= */
const FILES = ['index.html', 'style.css', 'script.js'];
const ICON = {'index.html':'📄', 'style.css':'🎨', 'script.js':'⚡'};
const BCOL = {main:'#111', filtres:'#7c5cff'};
let S;
function fresh(){
  S = {init:false, f:{}, maxv:{}, commits:[], br:{}, head:'main', order:['main'], logged:false, statused:false};
  FILES.forEach(f => { S.f[f] = {w:1, s:null, c:null}; S.maxv[f] = 1; });
}
const st = f => { const x = S.f[f]; if (x.s !== null && x.s !== x.c && x.w === x.s) return 'stg'; if (x.c === null && x.s === null) return 'new'; if (x.w !== (x.s ?? x.c)) return 'mod'; if (x.s !== null && x.s !== x.c) return 'stg'; return 'ok'; };
const headC = () => S.br[S.head] ? S.commits.find(c => c.id === S.br[S.head]) : null;
const hash = () => Math.random().toString(16).slice(2, 9);

/* missions */
const MIS = [
  {t:'Créer le dépôt', c:'git init', ok:() => S.init},
  {t:'Voir l\'état des fichiers', c:'git status', ok:() => S.statused},
  {t:'Préparer tous les fichiers', c:'git add .', ok:() => S.commits.length > 0 || FILES.every(f => S.f[f].s !== null)},
  {t:'Faire le premier commit', c:'git commit -m "Premier commit"', ok:() => S.commits.length >= 1},
  {t:'Modifier style.css (bouton ✏️), puis l\'ajouter', c:'git add style.css', ok:() => S.commits.length >= 2 || (S.f['style.css'].s ?? 0) > 1},
  {t:'Enregistrer la modification', c:'git commit -m "Change les couleurs"', ok:() => S.commits.length >= 2},
  {t:'Lire l\'historique', c:'git log --oneline', ok:() => S.logged && S.commits.length >= 2},
  {t:'Créer une branche et y aller', c:'git switch -c filtres', ok:() => !!S.br.filtres},
  {t:'Sur la branche : modifier script.js, add et commit', c:'git commit -am "Ajoute les filtres"', ok:() => S.commits.some(c => c.branch === 'filtres')},
  {t:'Revenir sur main et fusionner', c:'git switch main puis git merge filtres', ok:() => S.commits.some(c => c.merge) || (S.merged)},
];
function renderMiss(){
  let cur = MIS.findIndex(m => !m.ok()); if (cur < 0) cur = MIS.length;
  $('#miss').innerHTML = `<h5><span>🎯 Missions</span><span>${cur} / ${MIS.length}</span></h5>` + MIS.map((m, i) => `<div class="mi ${i < cur ? 'done' : i === cur ? 'cur' : ''}"><span class="ck">${i < cur ? '✅' : i === cur ? '👉' : '⬜'}</span><span>${m.t} : <code>${esc(m.c)}</code></span></div>`).join('');
  $('#simScore').textContent = cur + ' / 10 missions' + (cur === 10 ? ' 🎉' : '');
  return cur;
}

function render(){
  const z = {wk:[], st:[], rp:[]};
  FILES.forEach(f => {
    const x = S.f[f], s = st(f);
    if (x.c !== null) z.rp.push(`<div class="fc ok"><span class="nm">${ICON[f]} ${f}</span><span class="v">v${x.c}</span></div>`);
    if (x.s !== null && x.s !== x.c) z.st.push(`<div class="fc stg"><span class="nm">${ICON[f]} ${f}</span><span class="v">v${x.s}</span></div>`);
    const lab = s === 'new' ? 'nouveau' : s === 'mod' ? 'modifié' : s === 'stg' ? 'prêt' : 'à jour';
    z.wk.push(`<div class="fc ${s === 'ok' ? '' : s}"><span class="nm">${ICON[f]} ${f}</span><span class="v">v${x.w} · ${lab}</span><button type="button" data-e="${f}" title="Modifier ${f}" aria-label="Modifier ${f}">✏️</button></div>`);
  });
  const put = (id, arr, empty) => { const el = $(id); el.querySelectorAll('.fc,.empty').forEach(n => n.remove()); el.insertAdjacentHTML('beforeend', arr.join('') || `<div class="empty">${empty}</div>`); };
  put('#zWk', z.wk, ''); put('#zSt', z.st, 'vide'); put('#zRp', S.init ? z.rp : [], S.init ? 'aucun commit' : 'pas encore de dépôt<br>(git init)');
  $$('#zWk [data-e]').forEach(b => b.addEventListener('click', () => edit(b.dataset.e)));
  drawGraph(); return renderMiss();
}
function flash(id){ const z = $(id); z.classList.remove('flash'); void z.offsetWidth; z.classList.add('flash'); setTimeout(() => z.classList.remove('flash'), 700); }
function edit(f){
  S.f[f].w = ++S.maxv[f]; render(); flash('#zWk');
  print(`<span class="m"># vous avez modifié ${f} dans votre éditeur (v${S.f[f].w})</span>`);
}

/* graphe */
function drawGraph(){
  const svg = $('#gg'), C = S.commits; svg.innerHTML = '';
  if (!C.length){ svg.setAttribute('height', 46); svg.innerHTML = `<text x="0" y="26" fill="#999">${S.init ? 'Aucun commit pour l\'instant' : 'Pas encore de dépôt'}</text>`; return; }
  const lane = b => S.order.indexOf(b), X = i => 30 + i * 74, Y = l => 34 + l * 46;
  const W = X(C.length - 1) + 120, H = Y(S.order.length - 1) + 34;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
  const ns = 'http://www.w3.org/2000/svg', E = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
  const pos = {}; C.forEach((c, i) => pos[c.id] = [X(i), Y(lane(c.branch))]);
  C.forEach(c => [c.p, c.p2].filter(Boolean).forEach(p => { const [x1, y1] = pos[p], [x2, y2] = pos[c.id];
    E('path', {class:'ln', stroke:BCOL[y1 === y2 ? c.branch : (y2 > y1 ? c.branch : C.find(k => k.id === p).branch)] || '#111', d: y1 === y2 ? `M${x1},${y1} L${x2},${y2}` : `M${x1},${y1} C${x1 + 40},${y1} ${x2 - 40},${y2} ${x2},${y2}`}); }));
  C.forEach((c, i) => { const [x, y] = pos[c.id];
    const g = E('g', {class: i === C.length - 1 ? 'new' : '', style:`transform-origin:${x}px ${y}px`});
    const ci = document.createElementNS(ns, 'circle'); ci.setAttribute('cx', x); ci.setAttribute('cy', y); ci.setAttribute('r', 10); ci.setAttribute('class', 'cm'); ci.setAttribute('fill', c.merge ? '#FBE216' : c.branch === 'main' ? '#fff' : '#e8e2ff'); g.append(ci);
    const t = document.createElementNS(ns, 'text'); t.setAttribute('x', x); t.setAttribute('y', y + 26); t.setAttribute('text-anchor', 'middle'); t.textContent = c.id.slice(0, 4); g.append(t); });
  Object.entries(S.br).forEach(([b, id]) => { const [x, y] = pos[id]; const k = Object.entries(S.br).filter(([bb, ii]) => ii === id).map(e => e[0]).indexOf(b);
    const lab = (b === S.head ? 'HEAD → ' : '') + b; const w = lab.length * 7 + 12, lx = x + 16, ly = y - 20 - k * 20;
    E('rect', {x:lx, y:ly - 10, width:w, height:16, rx:8, fill: BCOL[b] || '#111'});
    const t = E('text', {x:lx + 6, y:ly + 2, class:'bl', style:`fill:${b === 'filtres' ? '#fff' : '#FBE216'}`}); t.textContent = lab; });
}

/* terminal */
const out = $('#out');
function print(h){ out.insertAdjacentHTML('beforeend', h + '\n'); out.scrollTop = 1e9; }
const tip = t => print(`<span class="tip">💡 ${t}</span>`);
function commit(msg, all){
  if (!S.init) return print('<span class="r">fatal: not a git repository</span>'), tip('Il faut d\'abord créer le dépôt avec git init.');
  if (all) FILES.forEach(f => { if (S.f[f].c !== null && S.f[f].w !== S.f[f].c) S.f[f].s = S.f[f].w; });
  const ch = FILES.filter(f => S.f[f].s !== null && S.f[f].s !== S.f[f].c);
  if (!ch.length) return print('nothing to commit, working tree clean'), tip('Rien dans la zone de préparation. Modifiez un fichier (✏️) puis faites git add.');
  if (!msg) return print('<span class="r">error: un message est obligatoire</span>'), tip('Ajoutez un message : git commit -m "ce que j\'ai fait"');
  const p = headC(); const snap = {...(p ? p.snap : {})};
  ch.forEach(f => { S.f[f].c = S.f[f].s; snap[f] = S.f[f].s; S.f[f].s = null; });
  const c = {id:hash(), msg, p:p?.id, branch:S.head, snap}; S.commits.push(c); S.br[S.head] = c.id;
  print(`[${S.head} ${c.id.slice(0, 7)}] ${esc(msg)}\n ${ch.length} file${ch.length > 1 ? 's' : ''} changed`);
  tip(`Commit créé : une photo de ${ch.join(', ')}. Le code « ${c.id.slice(0, 7)} » l'identifie pour toujours.`); flash('#zRp');
}
function run(line){
  line = line.trim(); if (!line) return;
  print(`<span class="cmd"><b>$</b> ${esc(line)}</span>`);
  const m = line.match(/^git\s+(\S+)\s*(.*)$/);
  if (line === 'clear'){ out.innerHTML = ''; return render(); }
  if (line === 'ls'){ print(FILES.join('   ')); return render(); }
  if (line === 'help' || line === 'git' || line === 'git help'){ print('Commandes : git init · status · add · commit -m · log · branch · switch · merge · diff · clear'); return render(); }
  if (!m){ print(`<span class="r">${esc(line.split(' ')[0])}: command not found</span>`); tip('Ici on s\'entraîne avec Git : les commandes commencent par « git ».'); return render(); }
  const [, c, a] = m;
  if (c !== 'init' && !S.init){ print('<span class="r">fatal: not a git repository (or any of the parent directories): .git</span>'); tip('Ce dossier n\'est pas encore suivi par Git. Commencez par git init.'); return render(); }
  switch (c){
    case 'init':
      if (S.init){ print('Reinitialized existing Git repository'); break; }
      S.init = true; print('Initialized empty Git repository in /home/marc/site/.git/'); tip('Git crée un dossier caché .git : c\'est là qu\'il rangera tout l\'historique.'); flash('#zRp'); break;
    case 'status': {
      S.statused = true; print(`On branch ${S.head}`);
      const sg = FILES.filter(f => S.f[f].s !== null && S.f[f].s !== S.f[f].c), md = FILES.filter(f => S.f[f].c !== null && S.f[f].w !== (S.f[f].s ?? S.f[f].c)), nw = FILES.filter(f => S.f[f].c === null && S.f[f].s === null);
      if (sg.length) print('Changes to be committed:\n' + sg.map(f => `<span class="g">        ${S.f[f].c === null ? 'new file' : 'modified'}:   ${f}</span>`).join('\n'));
      if (md.length) print('Changes not staged for commit:\n' + md.map(f => `<span class="r">        modified:   ${f}</span>`).join('\n'));
      if (nw.length) print('Untracked files:\n' + nw.map(f => `<span class="r">        ${f}</span>`).join('\n'));
      if (!sg.length && !md.length && !nw.length) print('nothing to commit, working tree clean');
      tip(sg.length ? 'En vert : prêt pour le prochain commit. En rouge : pas encore ajouté.' : nw.length || md.length ? 'En rouge : les fichiers que Git voit, mais qui ne sont pas encore préparés. Utilisez git add.' : 'Tout est enregistré, rien à faire.');
      break; }
    case 'add': {
      const t = a.trim(); if (!t){ print('Nothing specified, nothing added.'); tip('Précisez quoi ajouter : git add index.html, ou git add . pour tout.'); break; }
      const fs = t === '.' || t === '-A' ? FILES : t.split(/\s+/);
      const bad = fs.find(f => !FILES.includes(f)); if (bad){ print(`<span class="r">fatal: pathspec '${esc(bad)}' did not match any files</span>`); tip('Ce fichier n\'existe pas. Tapez ls pour voir les fichiers.'); break; }
      const moved = fs.filter(f => S.f[f].w !== (S.f[f].s ?? S.f[f].c)); moved.forEach(f => S.f[f].s = S.f[f].w);
      if (moved.length){ tip(`${moved.join(', ')} ${moved.length > 1 ? 'passent' : 'passe'} dans la zone de préparation : on choisit ce qui ira dans le prochain commit.`); flash('#zSt'); }
      else tip('Rien de nouveau à ajouter : ces fichiers n\'ont pas changé.');
      break; }
    case 'commit': {
      const am = /(^|\s)-am?\b/.test(a) && /-a/.test(a.split(/\s/)[0] || '');
      const mm = a.match(/-a?m\s+(["'])(.*?)\1/) || a.match(/-a?m\s+(\S+)/);
      commit(mm ? mm[2] ?? mm[1] : '', /-am\b|-a\b/.test(a)); break; }
    case 'log': {
      S.logged = true; let c = headC(); if (!c){ print('<span class="r">fatal: your current branch \'main\' does not have any commits yet</span>'); break; }
      const rows = []; const seen = new Set(); const q = [c];
      while (q.length){ const k = q.shift(); if (!k || seen.has(k.id)) continue; seen.add(k.id); rows.push(k); [k.p, k.p2].filter(Boolean).forEach(p => q.push(S.commits.find(x => x.id === p))); }
      rows.sort((x, y) => S.commits.indexOf(y) - S.commits.indexOf(x));
      print(rows.map((k, i) => `<span class="y">${k.id.slice(0, 7)}</span>${i === 0 ? ` <span class="g">(HEAD -> ${S.head})</span>` : ''} ${esc(k.msg)}`).join('\n'));
      tip('L\'historique, du plus récent au plus ancien. Avec git switch ou git checkout + ce code, on peut revenir à n\'importe quelle photo.'); break; }
    case 'branch': {
      const n = a.trim(); if (!n){ print(Object.keys(S.br).map(b => b === S.head ? `<span class="g">* ${b}</span>` : `  ${b}`).join('\n') || '(aucune branche avant le premier commit)'); break; }
      if (!headC()){ print('<span class="r">fatal: not a valid object name: \'main\'</span>'); tip('Faites d\'abord un premier commit.'); break; }
      S.br[n] = S.br[S.head]; if (!S.order.includes(n)) S.order.push(n); tip(`Branche « ${esc(n)} » créée. Pour y aller : git switch ${esc(n)}`); break; }
    case 'switch': case 'checkout': {
      const cm = a.match(/^(-c|-b)\s+(\S+)/), n = cm ? cm[2] : a.trim();
      if (cm){ if (!headC()){ print('<span class="r">fatal: you must make a commit first</span>'); break; } S.br[n] = S.br[S.head]; if (!S.order.includes(n)) S.order.push(n); }
      if (!S.br[n]){ print(`<span class="r">fatal: invalid reference: ${esc(n)}</span>`); tip('Cette branche n\'existe pas. Créez-la avec git switch -c ' + esc(n || 'nom')); break; }
      if (FILES.some(f => S.f[f].c !== null && (S.f[f].w !== S.f[f].c || S.f[f].s !== null))){ print('<span class="r">error: Your local changes would be overwritten. Please commit them first.</span>'); tip('Enregistrez (commit) vos modifications avant de changer de branche.'); break; }
      S.head = n; const snap = headC().snap; Object.entries(snap).forEach(([f, v]) => { S.f[f].w = v; S.f[f].c = v; S.f[f].s = null; });
      print(`Switched to ${cm ? 'a new ' : ''}branch '${esc(n)}'`);
      tip(n === 'main' ? 'Retour sur main : les fichiers reprennent leur version de main.' : `Vous êtes sur « ${esc(n)} » : une copie parallèle où l'on peut tester sans risque pour main.`); break; }
    case 'merge': {
      const n = a.trim(); if (!S.br[n]){ print(`<span class="r">merge: ${esc(n)} - not something we can merge</span>`); break; }
      if (n === S.head){ print('Already up to date.'); break; }
      const ours = headC(), theirs = S.commits.find(c => c.id === S.br[n]);
      const anc = id => { const s = new Set(), q = [id]; while (q.length){ const k = q.shift(); if (!k || s.has(k)) continue; s.add(k); const c = S.commits.find(x => x.id === k); q.push(c.p, c.p2); } return s; };
      if (anc(ours.id).has(theirs.id)){ print('Already up to date.'); break; }
      if (anc(theirs.id).has(ours.id)){
        S.br[S.head] = theirs.id; Object.entries(theirs.snap).forEach(([f, v]) => { S.f[f].w = v; S.f[f].c = v; }); S.merged = true;
        print(`Updating ${ours.id.slice(0, 7)}..${theirs.id.slice(0, 7)}\nFast-forward`); tip(`Fusion réussie : le travail de « ${esc(n)} » est maintenant dans ${S.head}. Git a simplement avancé l'étiquette main (« fast-forward »).`); flash('#zRp'); break; }
      const snap = {...ours.snap}; Object.entries(theirs.snap).forEach(([f, v]) => { if (v !== ours.snap[f]) snap[f] = Math.max(v, ours.snap[f] || 0); });
      const c = {id:hash(), msg:`Merge branch '${n}'`, p:ours.id, p2:theirs.id, branch:S.head, snap, merge:true}; S.commits.push(c); S.br[S.head] = c.id;
      Object.entries(snap).forEach(([f, v]) => { S.f[f].w = v; S.f[f].c = v; });
      print(`Merge made by the 'ort' strategy.`); tip('Fusion réussie : un commit de fusion (jaune) réunit les deux branches.'); flash('#zRp'); break; }
    case 'diff': {
      const md = FILES.filter(f => S.f[f].c !== null && S.f[f].w !== (S.f[f].s ?? S.f[f].c));
      print(md.length ? md.map(f => `diff --git a/${f} b/${f}\n<span class="r">- version ${S.f[f].s ?? S.f[f].c}</span>\n<span class="g">+ version ${S.f[f].w}</span>`).join('\n') : '<span class="m">(aucune différence)</span>');
      tip('git diff montre les lignes enlevées (rouge) et ajoutées (vert) depuis le dernier commit.'); break; }
    default: print(`<span class="r">git: '${esc(c)}' is not a git command. See 'git help'.</span>`);
  }
  return render();
}
const hist = []; let hi = 0;
$('#cmd').addEventListener('keydown', e => {
  if (e.key === 'Enter'){ const v = e.target.value; e.target.value = ''; if (v.trim()){ hist.push(v); hi = hist.length; } run(v); }
  if (e.key === 'ArrowUp' && hi > 0){ e.preventDefault(); e.target.value = hist[--hi]; }
  if (e.key === 'ArrowDown'){ e.preventDefault(); hi = Math.min(hist.length, hi + 1); e.target.value = hist[hi] || ''; }
});
const QUICK = ['git init', 'git status', 'git add .', 'git commit -m "Premier commit"', 'git log --oneline', 'git switch -c filtres', 'git switch main', 'git merge filtres', 'git diff'];
$('#quick').innerHTML = QUICK.map(q => `<button type="button">${esc(q)}</button>`).join('');
$$('#quick button').forEach(b => b.addEventListener('click', () => { const v = b.textContent; if (v.startsWith('git commit')){ const n = S.commits.length; const msg = ['Premier commit', 'Change les couleurs', 'Ajoute les filtres'][Math.min(n, 2)]; return run(`git commit -m "${msg}"`); } run(v); }));
function boot(){ fresh(); out.innerHTML = ''; print('<span class="m">Dossier ~/site : le site de la cave de Marc (3 fichiers).\nTapez help pour la liste des commandes.</span>'); render(); }
boot();
$('#simReset').addEventListener('click', () => { autoRun++; boot(); });
let autoRun = 0;
$('#simAuto').addEventListener('click', async () => {
  const r = ++autoRun; boot();
  const seq = [['git init'], ['git status'], ['git add .'], ['git commit -m "Premier commit"'], ['✏️style.css'], ['git add style.css'], ['git commit -m "Change les couleurs"'], ['git log --oneline'], ['git switch -c filtres'], ['✏️script.js'], ['git commit -am "Ajoute les filtres"'], ['git switch main'], ['git merge filtres'], ['git log --oneline']];
  for (const [c] of seq){
    if (r !== autoRun) return;
    if (c.startsWith('✏️')){ edit(c.slice(2)); await PO.sleep(1100); continue; }
    const inp = $('#cmd'); inp.value = '';
    for (let i = 0; i <= c.length; i++){ if (r !== autoRun) return; inp.value = c.slice(0, i); await PO.sleep(28); }
    inp.value = ''; run(c); await PO.sleep(1700);
  }
});

/* ================= 3. équipe ================= */
const T = {L:[], G:[], T:[]};
function chain(){ for (const k of ['L', 'G', 'T']) $('#c' + k).innerHTML = T[k].map(c => `<span class="cc ${c[1]}">${c[0]}</span>`).join(''); }
async function fly(from, to, label){
  const a = $('#p' + from).getBoundingClientRect(), b = $('#p' + to).getBoundingClientRect();
  if (PO.reduce) return;
  const p = document.createElement('div'); p.className = 'pkt'; p.textContent = label; document.body.append(p);
  const x1 = a.left + a.width / 2 - 30, y1 = a.top + 50, x2 = b.left + b.width / 2 - 30, y2 = b.top + 50;
  p.style.left = x1 + 'px'; p.style.top = y1 + 'px';
  await p.animate([{transform:'none'}, {transform:`translate(${(x2 - x1) / 2}px,${(y2 - y1) / 2 - 40}px)`}, {transform:`translate(${x2 - x1}px,${y2 - y1}px)`}], {duration:900 / PO.speed, easing:'ease-in-out'}).finished;
  p.remove();
}
const act = (...ks) => ['L', 'G', 'T'].forEach(k => $('#p' + k).classList.toggle('act', ks.includes(k)));
const cmdTxt = (k, t) => { $('#k' + k).innerHTML = t ? '$ ' + esc(t) : ''; };
const cap = (n, t) => { $('#tmN').textContent = n; $('#tmT').textContent = t; };
const STEPS = [
  async () => { T.G = [['a1f3', '']]; T.L = [['a1f3', '']]; chain(); act('L', 'G'); cmdTxt('L', 'git push'); cap('1 · Partager', 'Léa a créé le projet et l\'envoie sur GitHub avec git push. Le dépôt est maintenant en ligne, accessible à toute l\'équipe.'); },
  async () => { act('G', 'T'); cmdTxt('L', ''); cmdTxt('T', 'git clone github.com/cave/site'); await fly('G', 'T', 'a1f3'); T.T = [['a1f3', '']]; chain(); cap('2 · Récupérer', 'Tom arrive dans l\'équipe : git clone télécharge tout le projet ET tout son historique sur son ordinateur.'); },
  async () => { act('L', 'G'); cmdTxt('T', ''); T.L.push(['e44a', 'l']); chain(); cmdTxt('L', 'git commit + git push'); await PO.sleep(500); await fly('L', 'G', 'e44a'); T.G.push(['e44a', 'l']); chain(); cap('3 · Léa avance', 'Léa ajoute les filtres, fait un commit, puis git push. GitHub a maintenant 2 commits… mais Tom ne le sait pas encore.'); },
  async () => { act('T', 'G'); cmdTxt('L', ''); T.T.push(['b90d', 't']); chain(); cmdTxt('T', 'git push → ❌ rejected'); cap('4 · Refusé !', 'Tom a aussi fait un commit (il a changé le titre). Son push est refusé : GitHub contient un travail qu\'il n\'a pas. Règle d\'or : toujours git pull avant de pousser.'); },
  async () => { act('G', 'T'); cmdTxt('T', 'git pull → ⚠️ CONFLICT'); await fly('G', 'T', 'e44a'); cap('5 · Conflit', 'Léa et Tom ont modifié la MÊME ligne du titre. Git ne peut pas deviner laquelle garder : il marque le conflit dans le fichier. Choisissez !');
    $('#confCode').innerHTML = `<span class="s">&lt;h1&gt;</span>\n<span class="a">&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD (Tom)\nLa Cave de Marc · Rouen</span>\n<span class="s">=======</span>\n<span class="b">La Cave de Marc · vins et spiritueux\n&gt;&gt;&gt;&gt;&gt;&gt;&gt; e44a (Léa)</span>\n<span class="s">&lt;/h1&gt;</span>`;
    $('#conf').classList.add('on'); $('#tmNext').disabled = true; },
  async (r) => { $('#conf').classList.remove('on'); const ti = {l:'La Cave de Marc · vins et spiritueux', t:'La Cave de Marc · Rouen', b:'La Cave de Marc · vins et spiritueux à Rouen'}[r];
    T.T = [['a1f3', ''], ['e44a', 'l'], ['b90d', 't'], ['m7c1', 'm']]; chain(); cmdTxt('T', 'git commit + git push'); act('T', 'G');
    await fly('T', 'G', 'm7c1'); T.G = [...T.T]; chain(); await PO.sleep(300); act('G', 'L'); cmdTxt('L', 'git pull'); await fly('G', 'L', 'm7c1'); T.L = [...T.T]; chain(); act();
    cap('6 · Réglé ✅', `Titre final : « ${ti} ». Tom enregistre la résolution (commit de fusion, en jaune) et pousse. Léa fait git pull : les trois ont exactement le même historique.`); },
];
let tm = 0;
$('#tmNext').addEventListener('click', async () => { if (tm >= 5) return; $('#tmNext').disabled = true; await STEPS[tm](); tm++; $('#tmStep').textContent = `Étape ${tm} / 6`; if (tm < 5) $('#tmNext').disabled = false; });
$$('#conf [data-r]').forEach(b => b.addEventListener('click', async () => { if (tm !== 5) return; await STEPS[5](b.dataset.r); tm = 6; $('#tmStep').textContent = 'Étape 6 / 6'; }));
$('#tmReset').addEventListener('click', () => { tm = 0; T.L = []; T.G = []; T.T = []; chain(); act(); ['L', 'G', 'T'].forEach(k => cmdTxt(k, '')); $('#conf').classList.remove('on'); $('#tmNext').disabled = false; $('#tmStep').textContent = 'Étape 0 / 6'; cap('👥', 'Cliquez sur « Étape suivante » pour suivre une journée de travail en équipe.'); });

/* ================= 4. antisèche ================= */
const CH = [
  ['Démarrer', 'git init', 'Transforme le dossier courant en dépôt Git.'],
  ['Démarrer', 'git clone <url>', 'Télécharge un projet existant (depuis GitHub par exemple).'],
  ['Au quotidien', 'git status', 'Montre ce qui a changé. À taper sans modération !'],
  ['Au quotidien', 'git add <fichier>', 'Prépare un fichier pour le prochain commit (git add . pour tout).'],
  ['Au quotidien', 'git commit -m "message"', 'Enregistre une photo du projet. Le message dit ce qu\'on a fait.'],
  ['Au quotidien', 'git log --oneline', 'Affiche l\'historique des commits, un par ligne.'],
  ['Au quotidien', 'git diff', 'Montre les lignes modifiées depuis le dernier commit.'],
  ['Branches', 'git switch -c <nom>', 'Crée une branche et va dessus, pour travailler sans toucher à main.'],
  ['Branches', 'git merge <nom>', 'Fusionne une branche dans la branche courante.'],
  ['Équipe', 'git pull', 'Récupère le travail des autres depuis GitHub. Toujours avant de commencer !'],
  ['Équipe', 'git push', 'Envoie vos commits sur GitHub.'],
  ['Secours', 'git restore <fichier>', 'Annule les modifications non enregistrées d\'un fichier.'],
];
$('#cheat').innerHTML = CH.map(([w, c, d]) => `<div class="ch"><span class="w">${w}</span><code><span>${esc(c)}</span><button type="button" data-c="${esc(c)}">Copier</button></code><span>${d}</span></div>`).join('');
$$('#cheat button').forEach(b => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.c); b.textContent = 'Copié ✓'; } catch { b.textContent = '—'; } setTimeout(() => b.textContent = 'Copier', 1300); }));
})();
