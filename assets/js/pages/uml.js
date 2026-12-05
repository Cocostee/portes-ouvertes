/**
 * Page : Démo 06 · UML
 * Classes, séquences et programmation objet
 */
(function () {
  'use strict';

PO.shell('uml');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$, esc} = PO, E = PO.svgEl;

function poly(pts, r = 8){
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++){
    const [px,py] = pts[i-1], [x,y] = pts[i], [nx,ny] = pts[i+1];
    const l1 = Math.hypot(x-px,y-py), l2 = Math.hypot(nx-x,ny-y), k = Math.min(r, l1/2, l2/2);
    d += ` L${x-(x-px)/l1*k},${y-(y-py)/l1*k} Q${x},${y} ${x+(nx-x)/l2*k},${y+(ny-y)/l2*k}`;
  }
  const [lx,ly] = pts[pts.length-1]; return d + ` L${lx},${ly}`;
}
const T = (p, attrs, txt) => { const t = E('text', attrs, p); t.textContent = txt; return t; };

/* ================= 1. Cas d'utilisation ================= */
const uc = $('#uc');
const UC = {
  cat:{x:420,y:95,t:'Consulter le catalogue',a:['client']},
  cmd:{x:420,y:185,t:'Passer commande',a:['client']},
  pay:{x:665,y:185,t:'Payer en ligne',a:['client','banque']},
  suivi:{x:420,y:285,t:'Suivre sa commande',a:['client']},
  avis:{x:420,y:395,t:'Laisser un avis',a:['client']},
  vins:{x:665,y:320,t:'Gérer les vins',a:['admin']},
  stock:{x:665,y:405,t:'Gérer le stock',a:['admin']},
};
const ACT = {client:{x:85,y:240,i:'🧑',t:'Client'}, admin:{x:920,y:362,i:'🧑‍💼',t:'Admin'}, banque:{x:920,y:185,i:'🏦',t:'Banque'}};
let ucG = {}, ucL = [], actG = {};
function drawUC(anim){
  uc.innerHTML = ''; ucG = {}; ucL = []; actG = {};
  const defs = E('defs', {}, uc), mk = E('marker', {id:'oa', viewBox:'0 0 10 10', refX:9, refY:5, markerWidth:9, markerHeight:9, orient:'auto'}, defs);
  E('path', {d:'M0,0 L10,5 L0,10', fill:'none', stroke:'#111', 'stroke-width':1.6}, mk);
  E('rect', {class:'sysb', x:250, y:30, width:520, height:430, rx:4}, uc);
  T(uc, {class:'sysl', x:266, y:56}, 'Application cave à vin');
  const lineG = E('g', {}, uc);
  const ell = (k, u) => { const g = E('g', {class:'uc'}, uc); E('ellipse', {cx:u.x, cy:u.y, rx:92, ry:26}, g); T(g, {x:u.x, y:u.y+4}, u.t); ucG[k] = g; };
  Object.entries(UC).forEach(([k,u]) => ell(k, u));
  for (const [k, a] of Object.entries(ACT)){
    const g = E('g', {class:'act'}, uc); g.dataset.a = k;
    T(g, {class:'ic', x:a.x, y:a.y+8}, a.i); T(g, {x:a.x, y:a.y+34}, a.t); actG[k] = g;
    g.addEventListener('click', () => filt(k));
  }
  const links = [];
  for (const [k, u] of Object.entries(UC)) for (const a of u.a){
    if (k === 'pay' && a === 'client') continue;   // le client paie via « include »
    const A = ACT[a], left = A.x < u.x, x1 = A.x + (left ? 28 : -28), x2 = u.x + (left ? -92 : 92);
    links.push({d:`M${x1},${A.y} L${x2},${u.y}`, a:[a], u:[k]});
  }
  links.push({d:`M${UC.cmd.x+92},${UC.cmd.y} L${UC.pay.x-94},${UC.pay.y}`, a:['client','banque'], u:['cmd','pay'], inc:'« include »', lx:(UC.cmd.x+UC.pay.x)/2, ly:UC.cmd.y-10});
  links.push({d:`M${UC.avis.x+70},${UC.avis.y-17} C${UC.avis.x+170},${UC.avis.y-70} ${UC.cmd.x+170},${UC.cmd.y+70} ${UC.cmd.x+55},${UC.cmd.y+22}`, a:['client'], u:['avis','cmd'], inc:'« extend »', lx:UC.avis.x+118, ly:UC.avis.y-62, anc:'end'});
  links.forEach((l, i) => {
    const p = E('path', {class:'ul' + (l.inc ? ' inc' : ''), d:l.d, 'marker-end':l.inc ? 'url(#oa)' : ''}, lineG);
    p.dataset.a = l.a.join(' '); p.dataset.u = l.u.join(' ');
    if (l.inc){ const t = T(lineG, {class:'ster', x:l.lx, y:l.ly, 'text-anchor':l.anc || 'middle'}, l.inc); t.dataset.a = l.a.join(' '); ucL.push(t); }
    if (anim && !PO.reduce){ const L = p.getTotalLength(); p.style.setProperty('--L', L); p.style.animationDelay = (i * .12) + 's'; p.classList.add('draw'); }
    ucL.push(p);
  });
  if (anim && !PO.reduce) Object.values(ucG).forEach((g, i) => g.animate([{opacity:0, transform:'scale(.85)'},{opacity:1, transform:'none'}], {duration:400, delay:i*90, fill:'both', easing:'ease-out'}));
}
function filt(a){
  $$('#ucF button').forEach(b => b.classList.toggle('on', b.dataset.a === a));
  Object.entries(actG).forEach(([k, g]) => g.classList.toggle('on', k === a));
  Object.entries(ucG).forEach(([k, g]) => { const on = a !== 'all' && UC[k].a.includes(a); g.classList.toggle('on', on); g.classList.toggle('dim', a !== 'all' && !on); });
  ucL.forEach(p => p.classList.toggle('dim', a !== 'all' && !p.dataset.a.split(' ').includes(a)));
  const txt = {all:'« include » = obligatoire (commander inclut toujours payer). « extend » = optionnel (laisser un avis, seulement si on le souhaite).',
    client:'Le client consulte, commande, paie, suit sa commande et peut laisser un avis.',
    admin:'L\'administrateur de la cave gère le catalogue de vins et les stocks.',
    banque:'Un acteur n\'est pas forcément humain : la banque est un système externe qui valide le paiement.'};
  $('#ucN').textContent = {all:'💡', client:'🧑', admin:'🧑‍💼', banque:'🏦'}[a]; $('#ucT').textContent = txt[a];
}
$('#ucF').addEventListener('click', e => { const b = e.target.closest('button'); if (b) filt(b.dataset.a); });
$('#ucPlay').addEventListener('click', () => { drawUC(true); filt('all'); });
drawUC(false);

/* ================= 2. Diagramme de classes ================= */
const cd = $('#cd');
const CL = {
  Utilisateur:{x:150,y:20,w:230,st:'«abstract»',a:['# id: number','# email: string','− motDePasseHash: string'],m:['+ seConnecter(mdp): boolean']},
  Client:{x:20,y:250,w:240,a:['− ville: string'],m:['+ passerCommande(): Commande']},
  Admin:{x:290,y:250,w:215,a:[],m:['+ ajouterVin(v: Vin): void']},
  Commande:{x:300,y:430,w:250,a:['− date: Date','− statut: Statut','− lignes: LigneCommande[]'],m:['+ total(): number','+ valider(): void']},
  LigneCommande:{x:740,y:430,w:230,a:['− quantite: number'],m:['+ sousTotal(): number']},
  Vin:{x:740,y:230,w:230,a:['− nom: string','− couleur: Couleur','− prix: number'],m:['+ estDisponible(): boolean']},
  Domaine:{x:740,y:20,w:230,a:['− nom: string','− region: string'],m:[]},
};
const LH = 17;
for (const c of Object.values(CL)){ c.ha = c.st ? 44 : 30; c.hb = Math.max(1, c.a.length) * LH + 10; c.hc = Math.max(1, c.m.length) * LH + 10; c.h = c.ha + c.hb + c.hc; }
const CODE = {
Utilisateur:`// Classe abstraite : on ne peut pas créer
// un « Utilisateur » tout court
export abstract class Utilisateur {
  constructor(
    protected id: number,
    protected email: string,
    private motDePasseHash: string,
  ) {}

  seConnecter(mdp: string): boolean {
    return argon2.verify(this.motDePasseHash, mdp);
  }
}`,
Client:`// Héritage : un Client EST un Utilisateur
export class Client extends Utilisateur {
  private ville: string;
  private commandes: Commande[] = [];   // 1 client → 0..* commandes

  passerCommande(): Commande {
    const c = new Commande(this);
    this.commandes.push(c);
    return c;
  }
}`,
Admin:`// Héritage : un Admin EST un Utilisateur
export class Admin extends Utilisateur {
  ajouterVin(v: Vin): void {
    catalogue.push(v);
  }
}`,
Commande:`type Statut = 'brouillon' | 'payée' | 'expédiée';

export class Commande {
  private date = new Date();
  private statut: Statut = 'brouillon';
  // Composition : les lignes n'existent pas sans la commande
  private lignes: LigneCommande[] = [];

  constructor(private client: Client) {}

  total(): number {
    return this.lignes.reduce((s, l) => s + l.sousTotal(), 0);
  }

  valider(): void {
    if (this.lignes.length === 0) throw new Error('Panier vide');
    this.statut = 'payée';
  }
}`,
LigneCommande:`export class LigneCommande {
  constructor(
    private vin: Vin,            // * lignes → 1 vin
    private quantite: number,
  ) {}

  sousTotal(): number {
    return this.vin.getPrix() * this.quantite;
  }
}`,
Vin:`type Couleur = 'Rouge' | 'Blanc' | 'Rosé';

export class Vin {
  constructor(
    private nom: string,
    private couleur: Couleur,
    private prix: number,
    private domaine: Domaine,    // * vins → 1 domaine
    private stock = 0,
  ) {}

  getPrix(): number { return this.prix; }

  estDisponible(): boolean {
    return this.stock > 0;
  }
}`,
Domaine:`export class Domaine {
  constructor(
    private nom: string,
    private region: string,
  ) {}
}`};
const TOK = /(\/\/.*$)|('[^']*'|`[^`]*`)|\b(export|abstract|class|extends|constructor|private|protected|public|readonly|return|new|this|throw|if|const|type|import|from|set|get)\b|\b(number|string|boolean|void|Date)\b|\b([A-Z][A-Za-z]+)\b|(\d+(?:\.\d+)?)/g;
function hl(src){
  return src.split('\n').map(line => {
    let out = '', last = 0, m; TOK.lastIndex = 0;
    while ((m = TOK.exec(line))){
      out += esc(line.slice(last, m.index));
      const c = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : m[5] ? 'y' : 'n';
      out += `<span class="${c}">${esc(m[0])}</span>`; last = TOK.lastIndex;
      if (m[0] === '') TOK.lastIndex++;
    }
    return out + esc(line.slice(last));
  });
}
const clsG = {}, relEls = [];
function drawCD(){
  const defs = E('defs', {}, cd);
  const tri = E('marker', {id:'tri', viewBox:'0 0 14 14', refX:13, refY:7, markerWidth:14, markerHeight:14, orient:'auto', markerUnits:'userSpaceOnUse'}, defs);
  E('path', {d:'M1,1 L13,7 L1,13 Z', fill:'#fff', stroke:'#111', 'stroke-width':1.4}, tri);
  const dia = E('marker', {id:'dia', viewBox:'0 0 20 12', refX:1, refY:6, markerWidth:20, markerHeight:12, orient:'auto', markerUnits:'userSpaceOnUse'}, defs);
  E('path', {d:'M1,6 L10,1 L19,6 L10,11 Z', fill:'#111'}, dia);
  const relG = E('g', {}, cd);
  const C = CL, cx = c => c.x + c.w/2, bt = c => c.y + c.h;
  const rel = (pts, cls, a, b, opts = {}) => { const p = E('path', {class:'rel', d:poly(pts)}, relG); if (opts.end) p.setAttribute('marker-end', opts.end); if (opts.start) p.setAttribute('marker-start', opts.start); p.dataset.c = a + ' ' + b; relEls.push(p); return p; };
  // héritage
  const hy = 215;
  rel([[cx(C.Client), C.Client.y], [cx(C.Client), hy], [cx(C.Utilisateur), hy], [cx(C.Utilisateur), bt(C.Utilisateur)]], '', 'Client', 'Utilisateur', {end:'url(#tri)'});
  rel([[cx(C.Admin), C.Admin.y], [cx(C.Admin), hy], [cx(C.Utilisateur), hy]], '', 'Admin', 'Utilisateur');
  // Client 1 — 0..* Commande
  const cy1 = C.Commande.y + 40;
  rel([[cx(C.Client), bt(C.Client)], [cx(C.Client), cy1], [C.Commande.x, cy1]], '', 'Client', 'Commande');
  T(relG, {class:'mul', x:cx(C.Client)+8, y:bt(C.Client)+18}, '1'); T(relG, {class:'mul', x:C.Commande.x-40, y:cy1-8}, '0..*');
  T(relG, {class:'rlab', x:cx(C.Client)+40, y:cy1-8}, 'passe ▸');
  // Commande ◆ 1..* LigneCommande
  const cy2 = C.Commande.y + 60;
  rel([[C.Commande.x + C.Commande.w, cy2], [C.LigneCommande.x, cy2]], '', 'Commande', 'LigneCommande', {start:'url(#dia)'});
  T(relG, {class:'mul', x:C.LigneCommande.x-42, y:cy2-8}, '1..*'); T(relG, {class:'mul', x:C.Commande.x+C.Commande.w+24, y:cy2+18}, '1');
  T(relG, {class:'rlab', x:(C.Commande.x+C.Commande.w+C.LigneCommande.x)/2, y:cy2-8, 'text-anchor':'middle'}, 'contient');
  // LigneCommande * — 1 Vin
  rel([[cx(C.LigneCommande), C.LigneCommande.y], [cx(C.Vin), bt(C.Vin)]], '', 'LigneCommande', 'Vin');
  T(relG, {class:'mul', x:cx(C.Vin)+8, y:C.LigneCommande.y-10}, '*'); T(relG, {class:'mul', x:cx(C.Vin)+8, y:bt(C.Vin)+18}, '1');
  // Vin * — 1 Domaine
  rel([[cx(C.Vin), C.Vin.y], [cx(C.Domaine), bt(C.Domaine)]], '', 'Vin', 'Domaine');
  T(relG, {class:'mul', x:cx(C.Vin)+8, y:C.Vin.y-10}, '*'); T(relG, {class:'mul', x:cx(C.Vin)+8, y:bt(C.Domaine)+18}, '1');
  T(relG, {class:'rlab', x:cx(C.Vin)-12, y:(C.Vin.y+bt(C.Domaine))/2+4, 'text-anchor':'end'}, 'produit par');
  // classes
  for (const [n, c] of Object.entries(CL)){
    const g = E('g', {class:'cls', tabindex:0, role:'button', 'aria-label':'Classe ' + n}, cd); clsG[n] = g;
    E('rect', {class:'b', x:c.x, y:c.y, width:c.w, height:c.h}, g);
    E('rect', {class:'h', x:c.x, y:c.y, width:c.w, height:c.ha}, g);
    if (c.st) T(g, {class:'st', x:c.x+c.w/2, y:c.y+15}, c.st);
    T(g, {class:'nm', x:c.x+c.w/2, y:c.y+(c.st ? 34 : 20), 'font-style':c.st ? 'italic' : 'normal'}, n);
    E('line', {x1:c.x, x2:c.x+c.w, y1:c.y+c.ha+c.hb, y2:c.y+c.ha+c.hb}, g);
    c.a.forEach((a, i) => T(g, {class:'ln', x:c.x+10, y:c.y+c.ha+17+i*LH}, a));
    c.m.forEach((m, i) => T(g, {class:'ln m', x:c.x+10, y:c.y+c.ha+c.hb+17+i*LH}, m));
    const pick = () => showClass(n);
    g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); pick(); } });
  }
}
let codeTok = 0;
async function showClass(n){
  const tok = ++codeTok;
  Object.entries(clsG).forEach(([k, g]) => g.classList.toggle('on', k === n));
  relEls.forEach(p => p.classList.toggle('hot', p.dataset.c.split(' ').includes(n)));
  $('#codeF').textContent = n + '.ts';
  const out = $('#code'); out.innerHTML = '';
  const lines = hl(CODE[n]);
  for (const l of lines){
    if (tok !== codeTok) return;
    const d = document.createElement('div'); d.className = 'ln-in'; d.innerHTML = l || ' '; out.appendChild(d);
    await PO.sleep(35);
  }
}
drawCD();
showClass('Vin');

/* ================= 3. Séquence ================= */
const sq = $('#sq');
const LL = [
  {k:'cli', t:'Client', i:'🧑'}, {k:'app', t:'App mobile', i:'📱'}, {k:'api', t:'API', i:'🚪'},
  {k:'srv', t:'CommandeService', i:'⚙️'}, {k:'db', t:'Base de données', i:'🗄️'}, {k:'bank', t:'Banque', i:'🏦'}];
const LX = {}; LL.forEach((l, i) => LX[l.k] = 85 + i * 166);
const Y0 = 92, DY = 40;
const OK = [
  ['cli','app','« Commander »','','Le client valide son panier dans l\'appli.'],
  ['app','api','POST /commandes','','L\'appli envoie une requête HTTP à l\'API.'],
  ['api','srv','creer(panier)','','L\'API confie le travail au service métier.'],
  ['srv','db','SELECT stock','','Le service vérifie que les vins sont en stock.'],
  ['db','srv','stock = 12','ret','La base répond : il en reste 12.'],
  ['srv','bank','payer(48,50 €)','','Le service demande le paiement à la banque.'],
  ['bank','srv','paiement accepté','ret','La banque accepte.'],
  ['srv','db','INSERT commande','','La commande est enregistrée.'],
  ['srv','api','Commande #42','ret','Le service renvoie la commande créée.'],
  ['api','app','201 Created','ret','L\'API répond « créé » à l\'appli.'],
  ['app','cli','« Confirmée ! »','ret','Le client voit la confirmation. 🎉'],
];
const KO = [
  ...OK.slice(0, 4),
  ['db','srv','stock = 0','ret ko','La base répond : plus une seule bouteille !'],
  ['srv','api','erreur stock','ret ko','Le service refuse : pas de paiement, rien n\'est enregistré.'],
  ['api','app','409 Conflict','ret ko','L\'API renvoie une erreur 409.'],
  ['app','cli','« Vin épuisé »','ret ko','L\'appli affiche un message clair au client.'],
];
function drawSqBase(){
  sq.innerHTML = '';
  const defs = E('defs', {}, sq);
  const mk = (id, col, open) => { const m = E('marker', {id, viewBox:'0 0 10 10', refX:9, refY:5, markerWidth:9, markerHeight:9, orient:'auto', markerUnits:'userSpaceOnUse'}, defs);
    E('path', open ? {d:'M0,0 L10,5 L0,10', fill:'none', stroke:col, 'stroke-width':1.6} : {d:'M0,0 L10,5 L0,10 Z', fill:col}, m); };
  mk('ar', '#111'); mk('arR', '#6a6f78', true); mk('arK', '#e0393e', true);
  for (const l of LL){
    E('line', {class:'life', x1:LX[l.k], x2:LX[l.k], y1:60, y2:585}, sq);
    const g = E('g', {class:'lh'}, sq);
    E('rect', {x:LX[l.k]-77, y:14, width:154, height:46, rx:4}, g);
    T(g, {class:'ic', x:LX[l.k]-68, y:45}, l.i); T(g, {x:LX[l.k]-38, y:42, class:l.t.length > 12 ? 'sm' : ''}, l.t);
  }
  return {act:E('g', {}, sq), msg:E('g', {}, sq)};
}
let sqTok = 0, sqLayer = drawSqBase();
async function playSeq(list, ko){
  const tok = ++sqTok; sqLayer = drawSqBase(); $('#sqOk').disabled = $('#sqKo').disabled = true;
  const active = {};
  const bar = (k, y1, y2) => E('rect', {class:'actv', x:LX[k]-6, y:y1, width:12, height:y2-y1}, sqLayer.act);
  if (ko){ // fragment « alt »
    const y1 = Y0 + 4*DY - 18, y2 = Y0 + 8*DY - 10, g = E('g', {class:'frag'}, sqLayer.act);
    E('rect', {x:LX.app-30, y:y1, width:LX.bank-LX.app+110, height:y2-y1}, g);
    E('path', {class:'tg', d:`M${LX.app-30},${y1} h44 v14 l-8,8 h-36 Z`}, g); T(g, {x:LX.app-24, y:y1+15}, 'alt');
    T(g, {class:'g', x:LX.app-30+52, y:y1+15}, '[stock = 0]');
  }
  for (let i = 0; i < list.length; i++){
    if (tok !== sqTok) return;
    const [a, b, txt, kind, ex] = list[i], y = Y0 + i * DY + 30, x1 = LX[a], x2 = LX[b], dir = Math.sign(x2 - x1);
    // barres d'activation
    bar(b, y - 4, y + (kind.includes('ret') ? 6 : DY + 6));
    const p = E('path', {class:'msg ' + kind, d:`M${x1 + dir*6},${y} L${x2 - dir*8},${y}`, 'marker-end':kind.includes('ko') ? 'url(#arK)' : kind.includes('ret') ? 'url(#arR)' : 'url(#ar)'}, sqLayer.msg);
    const L = p.getTotalLength();
    const lab = T(sqLayer.msg, {class:'mt ' + kind, x:(x1+x2)/2, y:y-8}, txt);
    const lw = lab.getComputedTextLength(), n = E('g', {}, sqLayer.msg), cxn = (x1+x2)/2 - lw/2 - 16;
    E('circle', {cx:cxn, cy:y-12, r:9, fill:kind.includes('ko') ? '#e0393e' : '#111'}, n); T(n, {class:'mnum', x:cxn, y:y-8.5, 'text-anchor':'middle'}, String(i+1));
    if (!PO.reduce){
      p.style.strokeDasharray = kind.includes('ret') ? '' : L; p.style.strokeDashoffset = kind.includes('ret') ? 0 : L;
      if (kind.includes('ret')){ p.animate([{opacity:0},{opacity:1}], {duration:500/PO.speed, fill:'both'}); }
      else p.animate([{strokeDashoffset:L},{strokeDashoffset:0}], {duration:550/PO.speed, fill:'both', easing:'ease-out'});
      lab.animate([{opacity:0, transform:'translateY(6px)'},{opacity:1, transform:'none'}], {duration:400/PO.speed, fill:'both'});
      n.animate([{opacity:0},{opacity:1}], {duration:300/PO.speed, fill:'both'});
    }
    $('#sqN').textContent = (i+1) + ' / ' + list.length; $('#sqT').textContent = ex;
    await PO.sleep(1050);
  }
  if (tok !== sqTok) return;
  $('#sqN').textContent = ko ? '📦 Fin' : '✅ Fin';
  $('#sqT').textContent = ko ? 'Le cadre « alt » montre un scénario alternatif : si le stock est à 0, on s\'arrête avant le paiement.' : 'Commande créée en 11 messages. Ce schéma sert ensuite de plan pour coder l\'API et les tests.';
  $('#sqOk').disabled = $('#sqKo').disabled = false;
}
$('#sqOk').addEventListener('click', () => playSeq(OK, false));
$('#sqKo').addEventListener('click', () => playSeq(KO, true));

/* ================= 4. Piliers POO (code réellement exécuté) ================= */
class Vin { #prix; constructor(nom, prix){ this.nom = nom; this.prix = prix; }
  get prix(){ return this.#prix; }
  set prix(v){ if (typeof v !== 'number' || v < 0) throw new Error('Prix invalide : ' + v); this.#prix = v; } }
class Utilisateur { constructor(email){ if (new.target === Utilisateur) throw new Error('Utilisateur est abstraite : créez un Client ou un Admin'); this.email = email; }
  seConnecter(){ return `✅ ${this.email} est connecté`; } }
class Client extends Utilisateur { passerCommande(){ return `🛒 ${this.email} passe commande`; } }
class Admin extends Utilisateur { ajouterVin(n){ return `🍷 ${this.email} ajoute « ${n} »`; } }
class Livraison { frais(kg){ throw new Error('à redéfinir'); } }
class Colissimo extends Livraison { frais(kg){ return 4.9 + kg * 0.8; } }
class Chronopost extends Livraison { frais(kg){ return 12 + kg * 1.5; } }
class Retrait extends Livraison { frais(){ return 0; } }
const PIL = [
  {t:'Encapsulation', s:'Protéger les données', ex:'Les attributs sont <b>privés</b> : on ne peut les modifier qu\'en passant par des méthodes qui vérifient les valeurs. Impossible de mettre un prix négatif.',
   code:`class Vin {
  #prix;                       // # = privé en JavaScript
  set prix(v) {
    if (v < 0) throw new Error('Prix invalide');
    this.#prix = v;
  }
}
const v = new Vin('Chablis 2022', 21);`,
   runs:[['v.prix = 25', () => { const v = new Vin('Chablis 2022', 21); v.prix = 25; return `Prix modifié : ${v.prix} €`; }], ['v.prix = -5', () => { const v = new Vin('Chablis 2022', 21); v.prix = -5; }], ['v.#prix = 0', () => { throw new SyntaxError('Champ privé #prix inaccessible hors de la classe'); }]]},
  {t:'Héritage', s:'Réutiliser du code', ex:'Client et Admin <b>héritent</b> de Utilisateur : ils récupèrent seConnecter() sans le réécrire, et ajoutent leurs propres méthodes.',
   code:`class Utilisateur {
  seConnecter() { return \`\${this.email} est connecté\`; }
}
class Client extends Utilisateur {
  passerCommande() { /* … */ }
}
class Admin extends Utilisateur {
  ajouterVin(nom) { /* … */ }
}`,
   runs:[['client.seConnecter()', () => new Client('lea@mail.fr').seConnecter()], ['client.passerCommande()', () => new Client('lea@mail.fr').passerCommande()], ['admin.ajouterVin(…)', () => new Admin('admin@cave.fr').ajouterVin('Pommard 2019')], ['client.ajouterVin(…)', () => new Client('lea@mail.fr').ajouterVin('Pommard')]]},
  {t:'Polymorphisme', s:'Même appel, résultats différents', ex:'On appelle la même méthode <b>frais()</b> sur trois livraisons différentes : chacune répond à sa façon. Le panier n\'a pas besoin de savoir laquelle c\'est.',
   code:`class Colissimo  extends Livraison { frais(kg) { return 4.9 + kg * 0.8; } }
class Chronopost extends Livraison { frais(kg) { return 12 + kg * 1.5; } }
class Retrait    extends Livraison { frais()   { return 0; } }

const options = [new Colissimo(), new Chronopost(), new Retrait()];
options.map(l => l.frais(4.5));   // 6 bouteilles ≈ 4,5 kg`,
   runs:[['options.map(l => l.frais(4.5))', () => [new Colissimo(), new Chronopost(), new Retrait()].map(l => `${l.constructor.name.padEnd(10)} → ${l.frais(4.5).toFixed(2)} €`).join('\n')]]},
  {t:'Abstraction', s:'Cacher la complexité', ex:'Une classe <b>abstraite</b> décrit un concept général. On ne peut pas l\'instancier directement : on passe par ses classes concrètes.',
   code:`abstract class Utilisateur { … }   // TypeScript

new Utilisateur('x@mail.fr');   // ❌ interdit
new Client('lea@mail.fr');      // ✅ autorisé`,
   runs:[['new Utilisateur(…)', () => new Utilisateur('x@mail.fr')], ['new Client(…)', () => { const c = new Client('lea@mail.fr'); return `Objet créé : Client { email: "${c.email}" }`; }]]},
];
$('#ptabs').innerHTML = PIL.map((p, i) => `<button type="button" data-i="${i}"><b>${p.t}</b><small>${p.s}</small></button>`).join('');
function codeHtml(src){ return hl(src).join('\n'); }
function pick(i){
  const p = PIL[i];
  $$('#ptabs button').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  $('#pexpl').innerHTML = p.ex; $('#pcode').innerHTML = codeHtml(p.code);
  $('#pbtns').innerHTML = p.runs.map((r, j) => `<button type="button" class="btn btn-k btn-sm" data-j="${j}">▶ ${esc(r[0])}</button>`).join('');
  $('#pbtns').onclick = e => { const b = e.target.closest('button'); if (!b) return; const [lbl, fn] = p.runs[+b.dataset.j], out = $('#pout');
    const add = (t, c) => { const d = document.createElement('div'); d.className = c; d.textContent = t; out.appendChild(d); d.animate([{opacity:0, transform:'translateX(-6px)'},{opacity:1, transform:'none'}], {duration:250}); };
    add('> ' + lbl, 'p');
    try { const r = fn(); add(r === undefined ? 'undefined' : String(r), 'g'); } catch (err){ add('❌ ' + (err.name === 'TypeError' ? 'TypeError : client.ajouterVin n\'est pas une fonction (un Client n\'est pas un Admin)' : err.name + ' : ' + err.message), 'r'); }
    out.scrollTop = 1e6; };
}
$('#ptabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
pick(0);
})();
