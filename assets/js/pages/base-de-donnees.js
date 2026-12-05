/**
 * Page : Démo 05 · Base de données
 * Merise et requêtes SQL à exécuter
 */
(function () {
  'use strict';

PO.shell('bdd');
const {$, $$, esc} = PO, E = PO.svgEl;

/* =================== 1. MERISE =================== */
const ENT = {
  client:{x:30,y:40,w:200,t:'CLIENT',a:[['id_client','pk'],['nom'],['ville']]},
  commande:{x:390,y:40,w:220,t:'COMMANDE',a:[['id_commande','pk'],['date_cde'],['statut']]},
  vin:{x:390,y:320,w:220,t:'VIN',a:[['id_vin','pk'],['nom'],['couleur'],['prix']]},
  domaine:{x:770,y:320,w:200,t:'DOMAINE',a:[['id_domaine','pk'],['nom'],['region']]},
};
const ASSO = {
  passer:{cx:310,cy:90,t:'PASSER'},
  contenir:{cx:500,cy:240,t:'CONTENIR',a:'quantite'},
  produire:{cx:690,cy:385,t:'PRODUIRE'},
};
const ligne = {x:740,y:60,w:240,t:'LIGNE_COMMANDE',a:[['id_commande','pk fk'],['id_vin','pk fk'],['quantite']]};
const RULES = [
  ['MCD','Modèle conceptuel : des entités (rectangles), des associations (ovales) et des cardinalités : « un client passe 0 à n commandes, une commande est passée par 1 et 1 seul client ».'],
  ['Règle 1','Chaque entité devient une table. Son identifiant devient la clé primaire 🔑.'],
  ['Règle 2','Association avec un côté 1,1 (PASSER, PRODUIRE) : la clé de l\'autre côté migre et devient une clé étrangère 🔗.'],
  ['Règle 3','Association n,n (CONTENIR) : elle devient une nouvelle table, avec les deux clés et ses propres attributs (quantite).'],
  ['MPD','Modèle physique : on écrit le script SQL qui crée réellement les tables dans le SGBD (MySQL, PostgreSQL…).'],
];
let mStep = 0, mBusy = false;
const H = e => 44 + e.a.length * 22;
const C = e => [e.x + e.w/2, e.y + H(e)/2];
function entity(g, e, table, fresh){
  const gg = E('g',{class:'ent' + (fresh ? ' fade' : '')},g), h = H(e);
  E('rect',{class:'b',x:e.x,y:e.y,width:e.w,height:h},gg);
  E('rect',{x:e.x,y:e.y,width:e.w,height:32,fill:table ? '#0b0b0c' : '#FBE216'},gg);
  E('text',{class:'hd',x:e.x+12,y:e.y+23,fill:table ? '#FBE216' : '#000'},gg).textContent = e.t;
  e.a.forEach(([n, k = ''], i) => {
    const t = E('text',{class:'at' + (k.includes('pk') && !table ? ' pk' : '') + (k.includes('fk') ? ' fk' : ''),x:e.x+12,y:e.y+52+i*22},gg);
    t.textContent = (table ? (k.includes('pk') ? '🔑 ' : k.includes('fk') ? '🔗 ' : '    ') : '') + n + (table && k.includes('fk') && !k.includes('pk') ? '  (FK)' : '');
  });
  return gg;
}
function asso(g, a, cls = ''){
  const gg = E('g',{class:'asso ' + cls},g);
  E('ellipse',{cx:a.cx,cy:a.cy,rx:62,ry:a.a ? 32 : 24},gg);
  E('text',{x:a.cx,y:a.cy + (a.a ? -2 : 5),'text-anchor':'middle'},gg).textContent = a.t;
  if (a.a) E('text',{class:'at',x:a.cx,y:a.cy+15,'text-anchor':'middle'},gg).textContent = a.a;
  return gg;
}
function card(g, x, y, t){ E('text',{class:'card-t',x,y,'text-anchor':'middle'},g).textContent = t; }
function drawMerise(step, fresh){
  const s = $('#mcd'); s.innerHTML = '';
  const lg = E('g',{},s), ng = E('g',{},s);
  const cl = ENT.client, co = ENT.commande, vi = ENT.vin, dm = ENT.domaine;
  // copies avec clés étrangères selon l'étape
  const coT = {...co, a: step >= 2 ? [...co.a, ['id_client','fk']] : co.a};
  const viT = {...vi, a: step >= 2 ? [...vi.a, ['id_domaine','fk']] : vi.a};
  if (step <= 1){
    const fade = step === 1 ? 'gone' : '';
    [[C(cl),[ASSO.passer.cx,ASSO.passer.cy]],[[ASSO.passer.cx,ASSO.passer.cy],C(co)],[C(co),[ASSO.contenir.cx,ASSO.contenir.cy]],[[ASSO.contenir.cx,ASSO.contenir.cy],C(vi)],[C(vi),[ASSO.produire.cx,ASSO.produire.cy]],[[ASSO.produire.cx,ASSO.produire.cy],C(dm)]]
      .forEach(([a,b]) => E('line',{class:'lnk ' + fade,x1:a[0],y1:a[1],x2:b[0],y2:b[1]},lg));
    if (!step){ card(lg,262,70,'0,n'); card(lg,360,70,'1,1'); card(lg,522,190,'1,n'); card(lg,522,305,'0,n'); card(lg,640,370,'1,1'); card(lg,740,370,'1,n'); }
    Object.values(ASSO).forEach(a => asso(ng, a, fade));
  } else {
    // liens de clés étrangères
    const fk = (x1,y1,x2,y2) => E('path',{class:'lnk fk',d:`M${x1},${y1} C${(x1+x2)/2},${y1} ${(x1+x2)/2},${y2} ${x2},${y2}`},lg);
    fk(co.x, co.y+52+3*22-4, cl.x+cl.w, cl.y+48);
    fk(vi.x+vi.w, vi.y+52+4*22-4, dm.x, dm.y+48);
    if (step >= 3){ fk(ligne.x, ligne.y+48, co.x+co.w, co.y+48); fk(ligne.x, ligne.y+70, vi.x+vi.w, vi.y+48); }
    else asso(ng, ASSO.contenir);
  }
  entity(ng, cl, step >= 1, fresh && step === 1);
  entity(ng, step >= 2 ? coT : co, step >= 1, fresh && step === 1);
  entity(ng, step >= 2 ? viT : vi, step >= 1, fresh && step === 1);
  entity(ng, dm, step >= 1, fresh && step === 1);
  if (step >= 3) entity(ng, ligne, true, fresh && step === 3);
  $('#mTag').textContent = ['MCD','MLD (en cours)','MLD (en cours)','MLD','MPD (SQL)'][step];
  $('#rules').innerHTML = RULES.map(([t,d], i) => `<div class="rule ${i===step?'on':i<step?'done':''}"><b>${i<step?'✓ ':''}${t}</b>${d}</div>`).join('');
  $('#mNext').disabled = step >= 4; $('#mpd').style.display = step >= 4 ? 'block' : 'none';
}
function chip(from, to, label){
  return new Promise(res => {
    const g = E('g',{},$('#mcd')), r = E('rect',{rx:11,height:22,fill:'#7d70b5'},g), t = E('text',{fill:'#fff','font-size':12,'font-family':'JetBrains Mono','font-weight':700},g);
    t.textContent = '🔗 ' + label; const w = t.getComputedTextLength() + 18; r.setAttribute('width', w);
    const t0 = performance.now(), dur = 1300, ez = q => q<.5 ? 2*q*q : 1-Math.pow(-2*q+2,2)/2;
    const f = now => { const q = PO.reduce ? 1 : Math.min(1,(now-t0)/dur), e = ez(q), x = from[0]+(to[0]-from[0])*e, y = from[1]+(to[1]-from[1])*e - Math.sin(Math.PI*e)*60;
      r.setAttribute('x', x-w/2); r.setAttribute('y', y-11); t.setAttribute('x', x-w/2+9); t.setAttribute('y', y+4);
      if (q < 1) requestAnimationFrame(f); else { g.remove(); res(); } };
    requestAnimationFrame(f);
  });
}
$('#mNext').addEventListener('click', async () => {
  if (mBusy || mStep >= 4) return; mBusy = true; $('#mNext').disabled = true;
  const next = mStep + 1;
  if (next === 2){
    await Promise.all([chip([ENT.client.x+100, ENT.client.y+52], [ENT.commande.x+80, ENT.commande.y+52+3*22], 'id_client'), chip([ENT.domaine.x+100, ENT.domaine.y+52], [ENT.vin.x+80, ENT.vin.y+52+4*22], 'id_domaine')]);
  }
  if (next === 3){ await chip([ASSO.contenir.cx, ASSO.contenir.cy], [ligne.x+120, ligne.y+20], 'CONTENIR → table'); }
  mStep = next; drawMerise(mStep, true); mBusy = false;
});
$('#mReset').addEventListener('click', () => { if (mBusy) return; mStep = 0; drawMerise(0, true); });

/* =================== 2. SQL =================== */
const DDL = `CREATE TABLE domaine (
  id_domaine INTEGER PRIMARY KEY,
  nom        VARCHAR(80) NOT NULL,
  region     VARCHAR(50)
);
CREATE TABLE vin (
  id_vin     INTEGER PRIMARY KEY,
  nom        VARCHAR(80) NOT NULL,
  couleur    VARCHAR(10),
  prix       DECIMAL(6,2),
  id_domaine INTEGER NOT NULL REFERENCES domaine(id_domaine)
);
CREATE TABLE client (
  id_client  INTEGER PRIMARY KEY,
  nom        VARCHAR(80) NOT NULL,
  ville      VARCHAR(50)
);
CREATE TABLE commande (
  id_commande INTEGER PRIMARY KEY,
  date_cde    DATE NOT NULL,
  statut      VARCHAR(20),
  id_client   INTEGER NOT NULL REFERENCES client(id_client)
);
CREATE TABLE ligne_commande (
  id_commande INTEGER REFERENCES commande(id_commande),
  id_vin      INTEGER REFERENCES vin(id_vin),
  quantite    INTEGER NOT NULL,
  PRIMARY KEY (id_commande, id_vin)
);`;
const DATA = `INSERT INTO domaine VALUES
 (1,'Château Margaux','Bordeaux'),(2,'Domaine Laroche','Bourgogne'),(3,'Domaine Guigal','Vallée du Rhône'),
 (4,'Domaine Trimbach','Alsace'),(5,'Château d''Esclans','Provence');
INSERT INTO vin VALUES
 (1,'Château Margaux 2015','Rouge',89,1),(2,'Pavillon Rouge 2018','Rouge',45,1),(3,'Chablis 1er Cru 2020','Blanc',32,2),
 (4,'Chablis Saint Martin 2022','Blanc',19.5,2),(5,'Côtes du Rhône 2021','Rouge',14.5,3),(6,'Condrieu 2021','Blanc',58,3),
 (7,'Crozes-Hermitage 2020','Rouge',24,3),(8,'Riesling 2021','Blanc',16,4),(9,'Gewurztraminer 2020','Blanc',21,4),
 (10,'Whispering Angel 2023','Rosé',22,5),(11,'Rock Angel 2022','Rosé',32,5),(12,'Garrus 2021','Rosé',95,5);
INSERT INTO client VALUES
 (1,'Léa Martin','Rouen'),(2,'Hugo Bernard','Le Havre'),(3,'Chloé Petit','Rouen'),(4,'Nathan Durand','Caen'),
 (5,'Emma Leroy','Paris'),(6,'Lucas Moreau','Évreux'),(7,'Inès Fournier','Rouen'),(8,'Tom Girard','Dieppe');
INSERT INTO commande VALUES
 (1042,'2026-09-03','expédiée',1),(1043,'2026-09-12','expédiée',2),(1044,'2026-10-01','expédiée',1),(1045,'2026-10-15','confirmée',3),
 (1046,'2026-10-21','expédiée',5),(1047,'2026-11-02','refusée',4),(1048,'2026-11-09','expédiée',5),(1049,'2026-11-18','confirmée',2),
 (1050,'2026-11-25','en_attente',6),(1051,'2026-11-28','expédiée',3),(1052,'2026-12-01','en_attente',1),(1053,'2026-12-04','confirmée',5);
INSERT INTO ligne_commande VALUES
 (1042,1,1),(1042,3,2),(1043,5,6),(1044,10,3),(1044,8,2),(1045,2,1),(1045,4,3),(1046,12,1),(1046,6,2),(1046,1,2),
 (1047,7,4),(1048,3,6),(1049,5,12),(1049,9,2),(1050,11,2),(1051,10,6),(1051,7,2),(1052,6,1),(1053,1,3),(1053,2,3),(1053,12,2);`;
$('#mpd').innerHTML = DDL.replace(/\b(CREATE TABLE|PRIMARY KEY|REFERENCES|NOT NULL)\b/g, '<span class="k">$1</span>').replace(/\b(INTEGER|VARCHAR|DECIMAL|DATE)\b/g, '<span class="f">$1</span>');
drawMerise(0);

const TABLES = {
  domaine:[['id_domaine','k'],['nom'],['region']],
  vin:[['id_vin','k'],['nom'],['couleur'],['prix'],['id_domaine','f']],
  client:[['id_client','k'],['nom'],['ville']],
  commande:[['id_commande','k'],['date_cde'],['statut'],['id_client','f']],
  ligne_commande:[['id_commande','k'],['id_vin','k'],['quantite']],
};
const PRE = [
  ['Tout voir', 'SELECT * FROM vin;', '<b>SELECT *</b> : toutes les colonnes, toutes les lignes de la table.'],
  ['Filtrer', "SELECT nom, prix\nFROM vin\nWHERE couleur = 'Rouge' AND prix < 30;", '<b>WHERE</b> garde seulement les lignes qui respectent la condition.'],
  ['Trier', 'SELECT nom, prix\nFROM vin\nORDER BY prix DESC\nLIMIT 5;', '<b>ORDER BY … DESC</b> trie du plus cher au moins cher, <b>LIMIT</b> garde les 5 premiers.'],
  ['Compter', 'SELECT couleur, COUNT(*) AS nb_vins, ROUND(AVG(prix), 2) AS prix_moyen\nFROM vin\nGROUP BY couleur;', '<b>GROUP BY</b> regroupe les lignes, <b>COUNT</b> et <b>AVG</b> calculent par groupe.'],
  ['Jointure', 'SELECT v.nom AS vin, d.nom AS domaine, d.region\nFROM vin v\nJOIN domaine d ON d.id_domaine = v.id_domaine;', '<b>JOIN</b> relie deux tables grâce à la clé étrangère id_domaine (la règle 2 de Merise !).'],
  ['Clients de Rouen', "SELECT c.nom, co.id_commande, co.date_cde, co.statut\nFROM client c\nJOIN commande co ON co.id_client = c.id_client\nWHERE c.ville = 'Rouen'\nORDER BY co.date_cde;", 'Jointure + filtre + tri : les commandes des clients rouennais.'],
  ['Meilleurs clients', 'SELECT c.nom, SUM(l.quantite * v.prix) AS total_depense\nFROM client c\nJOIN commande co ON co.id_client = c.id_client\nJOIN ligne_commande l ON l.id_commande = co.id_commande\nJOIN vin v ON v.id_vin = l.id_vin\nGROUP BY c.id_client, c.nom\nORDER BY total_depense DESC;', 'Quatre tables reliées, puis <b>SUM</b> par client : le classement des meilleurs clients.'],
  ['HAVING', 'SELECT v.nom, SUM(l.quantite) AS bouteilles\nFROM vin v\nJOIN ligne_commande l ON l.id_vin = v.id_vin\nGROUP BY v.id_vin, v.nom\nHAVING SUM(l.quantite) >= 5\nORDER BY bouteilles DESC;', '<b>HAVING</b> filtre les groupes (après GROUP BY), alors que WHERE filtre les lignes (avant).'],
  ['Sans commande', 'SELECT c.nom, c.ville\nFROM client c\nLEFT JOIN commande co ON co.id_client = c.id_client\nWHERE co.id_commande IS NULL;', '<b>LEFT JOIN</b> garde aussi les clients sans commande (leurs colonnes de commande valent NULL).'],
  ['Sous-requête', 'SELECT nom, prix\nFROM vin\nWHERE prix > (SELECT AVG(prix) FROM vin)\nORDER BY prix;', 'Une requête dans la requête : les vins plus chers que le prix moyen.'],
];
$('#schema').innerHTML = '<div class="muted" style="font:700 11px var(--fb);text-transform:uppercase;letter-spacing:.06em">Tables de cave.db</div>' +
  Object.entries(TABLES).map(([t, cols]) => `<div class="tb" data-t="${t}"><div class="h" data-ins="${t}">${t}<small id="cnt-${t}"></small></div><ul>${cols.map(([c,k]) => `<li data-ins="${c}">${k==='k'?'<span class="k">🔑</span> ':k==='f'?'<span class="f">🔗</span> ':'&nbsp;&nbsp; '}${c}</li>`).join('')}</ul></div>`).join('');
$('#presets').innerHTML = PRE.map((p, i) => `<button type="button" data-p="${i}">${p[0]}</button>`).join('');
const ta = $('#sql');
$('#schema').addEventListener('click', e => { const el = e.target.closest('[data-ins]'); if (!el) return;
  const s = ta.selectionStart, v = ta.value, ins = el.dataset.ins; ta.value = v.slice(0, s) + ins + v.slice(ta.selectionEnd); ta.focus(); ta.selectionStart = ta.selectionEnd = s + ins.length; });
$('#presets').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const p = PRE[+b.dataset.p];
  $$('#presets button').forEach(x => x.classList.toggle('on', x === b)); ta.value = p[1]; fit(); $('#expl').innerHTML = p[2]; renderPipe(ta.value);
  $('#res').innerHTML = '<div class="empty">Requête prête : cliquez sur <b>▶ Exécuter</b> (ou Ctrl + Entrée) pour la lancer.</div>';
  const r = $('#run'); r.classList.remove('nudge'); void r.offsetWidth; r.classList.add('nudge'); ta.focus(); });
ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); execute(); } });
ta.addEventListener('input', () => { fit(); $$('#presets button').forEach(x => x.classList.remove('on')); });
$('#run').addEventListener('click', () => execute());

const CLAUSES = [['FROM',/\bfrom\b/i],['JOIN',/\bjoin\b/i],['WHERE',/\bwhere\b/i],['GROUP BY',/\bgroup\s+by\b/i],['HAVING',/\bhaving\b/i],['SELECT',/\bselect\b/i],['ORDER BY',/\border\s+by\b/i],['LIMIT',/\blimit\b/i]];
function renderPipe(q){ $('#pipe').innerHTML = CLAUSES.map(([n, r], i) => `<span data-c="${i}" class="${q && r.test(q) ? 'has' : ''}">${n}</span>`).join('<i>→</i>'); }
renderPipe('');

let db = null, running = false;
function guard(q){
  const clean = q.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/;\s*$/, '');
  if (!clean) return [null, 'Écrivez une requête.'];
  if (clean.includes(';')) return [null, 'Une seule requête à la fois.'];
  if (!/^(select|with)\b/i.test(clean)) return [null, 'Ici, seules les requêtes SELECT sont autorisées : on lit les données sans les modifier.'];
  if (/\b(insert|update|delete|drop|alter|create|replace|attach|detach|pragma|vacuum)\b/i.test(clean.replace(/'[^']*'/g, ''))) return [null, 'Ici, seules les requêtes SELECT sont autorisées : on lit les données sans les modifier.'];
  return [clean, null];
}
function frErr(m){
  let r;
  if ((r = m.match(/no such table: (\S+)/))) return `la table « ${r[1]} » n'existe pas`;
  if ((r = m.match(/no such column: (\S+)/))) return `la colonne « ${r[1]} » n'existe pas`;
  if ((r = m.match(/ambiguous column name: (\S+)/))) return `la colonne « ${r[1]} » existe dans plusieurs tables : précisez laquelle (ex : v.${r[1].split('.').pop()})`;
  if ((r = m.match(/near "([^"]*)": syntax error/))) return `erreur de syntaxe près de « ${r[1]} »`;
  if (/incomplete input/.test(m)) return 'la requête est incomplète';
  return m;
}
function fit(){ ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
async function execute(){
  if (running) return;
  const [q, err] = guard(ta.value);
  renderPipe(q || '');
  if (err){ $('#res').innerHTML = `<div class="err">⚠ ${esc(err)}</div>`; return; }
  if (!db){ $('#res').innerHTML = '<div class="err">La base n\'a pas pu se charger (connexion à cdnjs.cloudflare.com nécessaire).</div>'; return; }
  running = true; $('#run').disabled = true;
  let out, error, t0 = performance.now();
  try { out = db.exec(q); } catch(e){ error = e.message; }
  const ms = (performance.now() - t0).toFixed(1);
  const used = Object.keys(TABLES).filter(t => new RegExp('\\b' + t + '\\b', 'i').test(q));
  $('#res').innerHTML = '<div class="empty"><span class="spin"></span> Exécution…</div>';
  // animation : lecture des tables + ordre d'exécution
  used.forEach(t => $(`.tb[data-t="${t}"]`).classList.add('scan'));
  const steps = $$('#pipe span.has');
  for (const s of steps){ s.classList.add('on'); await PO.sleep(320); s.classList.remove('on'); s.classList.add('done'); }
  used.forEach(t => $(`.tb[data-t="${t}"]`).classList.remove('scan'));
  if (error){
    $('#res').innerHTML = `<div class="err">✗ Erreur SQL : ${esc(frErr(error))}<br><span class="muted" style="font-family:var(--fb)">Vérifiez l'orthographe des tables et des colonnes (à gauche) et les virgules.</span></div>`;
  } else if (!out.length){
    $('#res').innerHTML = `<div class="meta"><span>0 ligne</span><span class="mono">${ms} ms</span></div><div class="empty">Aucune ligne ne correspond.</div>`;
  } else {
    const {columns, values} = out[0];
    $('#res').innerHTML = `<div class="meta"><span><b>${values.length}</b> ligne${values.length>1?'s':''} · ${columns.length} colonne${columns.length>1?'s':''}</span><span class="mono">${ms} ms</span></div><div class="wrapT"><table><thead><tr>${columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody></tbody></table></div>`;
    const tb = $('#res tbody');
    values.forEach((r, i) => { const tr = document.createElement('tr'); tr.className = 'in'; tr.style.animationDelay = Math.min(i, 25) * 55 / PO.speed + 'ms';
      tr.innerHTML = r.map(v => v === null ? '<td class="null">NULL</td>' : `<td>${esc(typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : v)}</td>`).join(''); tb.appendChild(tr); });
  }
  $$('#pipe span').forEach(s => s.classList.remove('done'));
  renderPipe(q); running = false; $('#run').disabled = false;
}

if (window.initSqlJs){
  initSqlJs({locateFile: f => 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.17.0/' + f}).then(SQL => {
    db = new SQL.Database(); db.run(DDL); db.run(DATA);
    Object.keys(TABLES).forEach(t => { $('#cnt-' + t).textContent = db.exec(`SELECT COUNT(*) FROM ${t}`)[0].values[0][0] + ' lignes'; });
    ta.value = PRE[0][1]; fit(); $('#expl').innerHTML = 'Base chargée ! Choisissez une requête au-dessus, ou écrivez la vôtre.'; renderPipe(ta.value);
  }).catch(() => { $('#expl').textContent = 'Impossible de charger le moteur SQL (connexion internet nécessaire).'; });
} else $('#expl').textContent = 'Impossible de charger le moteur SQL (connexion internet nécessaire).';
})();
