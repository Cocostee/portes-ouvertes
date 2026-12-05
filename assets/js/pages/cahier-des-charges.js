/**
 * Page : Démo 03 · Cahier des charges
 * User stories, MoSCoW, maquette et recette
 */
(function () {
  'use strict';

PO.shell('cdc');
const {$, $$} = PO;

/* ================= données ================= */
const US = {
  s1:{t:'Consulter le stock', who:'client', want:'voir les vins disponibles', why:'savoir s\'il en reste sans appeler', p:3},
  s2:{t:'Réserver une bouteille', who:'client', want:'réserver un vin depuis mon téléphone', why:'venir le chercher en boutique', p:5},
  s3:{t:'Filtrer', who:'client', want:'trier par région et par prix', why:'trouver vite ce que je cherche', p:3},
  s4:{t:'Être notifié', who:'caviste', want:'être prévenu à chaque réservation', why:'préparer la bouteille à temps', p:3},
  s5:{t:'Fidélité', who:'client', want:'cumuler des points à chaque achat', why:'obtenir des réductions', p:8},
  s6:{t:'Simple et lisible', nf:1, txt:'Gros caractères (16 px minimum), bons contrastes, 3 clics maximum pour réserver.', p:2},
  s7:{t:'Paiement en ligne', who:'client', want:'payer par carte dans l\'appli', why:'ne pas payer en boutique', p:8, extra:1},
};
const usHTML = (k) => { const u = US[k];
  return `<div class="usc${u.nf ? ' nf' : ''}"><div class="lb"><span>${k.toUpperCase()} · ${u.nf ? 'Exigence non fonctionnelle' : 'User story'}</span><span class="pts">${u.p} pts</span></div>${u.nf ? `<em>${u.t} :</em> ${u.txt}` : `En tant que <em>${u.who}</em>, je veux <em>${u.want}</em> afin de <em>${u.why}</em>.`}</div>`; };

/* ================= 1. interview ================= */
const got = new Set();
const ITW_MSG = {
  s1:'Premier besoin, le plus important : savoir ce qu\'il reste en stock.',
  s2:'Le cœur du projet : réserver à distance, retirer en boutique. Attention, Marc n\'a pas parlé de payer en ligne !',
  s3:'Un besoin de confort pour le client. Utile, mais l\'appli marcherait sans.',
  s4:'Un besoin du caviste lui-même : il y a deux types d\'utilisateurs (on les appelle des acteurs, voir la démo UML).',
  s5:'« Plus tard » : un indice précieux pour la priorisation.',
  s6:'Ce n\'est pas une fonctionnalité mais une qualité attendue : une exigence non fonctionnelle. On la rend mesurable : taille du texte, nombre de clics.',
};
function addStory(k, el){
  if (got.has(k)) return; got.add(k);
  el.classList.add('got');
  const box = $('#stories'); box.querySelector('.ph')?.remove();
  const r = el.getBoundingClientRect(), dst = box.getBoundingClientRect();
  if (!PO.reduce){
    const f = document.createElement('div'); f.className = 'fly'; f.textContent = el.textContent.slice(0, 40) + (el.textContent.length > 40 ? '…' : '');
    f.style.left = r.left + 'px'; f.style.top = r.top + 'px'; document.body.append(f);
    const tx = dst.left - r.left + 10, ty = dst.top + Math.min(box.children.length * 70, 300) - r.top;
    f.animate([{transform:'none', opacity:1}, {transform:`translate(${tx}px,${ty}px) scale(.8)`, opacity:.2}], {duration:550, easing:'ease-in'}).finished.then(() => f.remove());
  }
  setTimeout(() => { box.insertAdjacentHTML('beforeend', usHTML(k)); }, PO.reduce ? 0 : 500);
  $('#itwC').textContent = got.size + ' / 6 besoins';
  $('#itwN').textContent = k.toUpperCase(); $('#itwT').textContent = ITW_MSG[k];
  if (got.size === 6) setTimeout(() => { $('#itwN').textContent = '✅ 6 / 6'; $('#itwT').textContent = 'Tous les besoins sont écrits. 5 user stories + 1 exigence de qualité : place à la priorisation.'; }, 2600);
}
$$('.frag').forEach(f => f.addEventListener('click', () => addStory(f.dataset.s, f)));
let itwRun = 0;
$('#itwAuto').addEventListener('click', async () => {
  const run = ++itwRun;
  for (const f of $$('.frag')){ if (run !== itwRun) return; if (got.has(f.dataset.s)) continue; addStory(f.dataset.s, f); await PO.sleep(1500); }
});
$('#itwReset').addEventListener('click', () => { itwRun++; got.clear(); $$('.frag').forEach(f => f.classList.remove('got'));
  $('#stories').innerHTML = '<div class="ph">Les user stories apparaîtront ici 👇<br>Jaune = fonctionnalité · violet = exigence non fonctionnelle (qualité attendue)</div>';
  $('#itwC').textContent = '0 / 6 besoins'; $('#itwN').textContent = '💡'; $('#itwT').textContent = 'Le client parle avec ses mots. Notre travail : repérer chaque besoin et l\'écrire de façon précise, sans rien inventer.'; });

/* ================= 2. MoSCoW ================= */
const COLS = [['M', 'Must', 'indispensable'], ['S', 'Should', 'important'], ['C', 'Could', 'si on a le temps'], ['W', 'Won\'t', 'pas cette fois']];
const SOL = {s1:'M', s2:'M', s4:'M', s6:'M', s3:'S', s5:'C', s7:'W'};
const WHY = {
  s1:'Sans voir le stock, l\'appli ne sert à rien : Must.',
  s2:'C\'est la raison d\'être du projet : Must.',
  s4:'Une réservation que le caviste ne voit pas = un client déçu : Must.',
  s6:'Si les clients de Marc n\'arrivent pas à s\'en servir, l\'appli échoue : Must.',
  s3:'Pratique, mais avec 40 vins on s\'en sort sans : Should.',
  s5:'Marc a dit « plus tard » : Could, pour une prochaine version.',
  s7:'Marc n\'a jamais demandé le paiement en ligne. On ne l\'ajoute pas « parce que ce serait bien » : Won\'t.',
};
const CAP = 14;
let place = {};
function renderMsc(){
  $('#pool').innerHTML = Object.keys(US).filter(k => !place[k]).map(card).join('') || '<span class="muted" style="font-size:13px;padding:4px 0">Toutes les cartes sont rangées 👍</span>';
  $('#msc').innerHTML = COLS.map(([c, n, s]) => `<div class="mcol" data-c="${c}"><h4>${n}<small>${s}</small></h4><div class="lst">${Object.keys(US).filter(k => place[k] === c).map(card).join('')}</div></div>`).join('');
  const pts = Object.keys(place).filter(k => place[k] === 'M' || place[k] === 'S').reduce((a, k) => a + US[k].p, 0);
  const i = $('#bgI'); i.style.width = Math.min(100, pts / CAP * 100) + '%'; i.classList.toggle('over', pts > CAP);
  $('#bgT').textContent = pts + ' / ' + CAP + ' pts' + (pts > CAP ? ' ⚠️ trop' : '');
  bindMsc();
}
const card = k => `<div class="mc" draggable="true" data-k="${k}" tabindex="0"><span>${US[k].nf ? '🎨' : US[k].extra ? '💳' : '📝'}</span><span>${US[k].t}${US[k].extra ? ' <small class="muted">(idée de l\'équipe)</small>' : ''}</span><span class="pts">${US[k].p}</span></div>`;
function bindMsc(){
  $$('.mc').forEach(c => {
    c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', c.dataset.k); });
    const cyc = () => { const order = [undefined, 'M', 'S', 'C', 'W']; const k = c.dataset.k; place[k] = order[(order.indexOf(place[k]) + 1) % order.length] || 'M'; if (place[k] === undefined) delete place[k]; renderMsc(); };
    c.addEventListener('click', cyc); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); cyc(); } });
  });
  $$('.mcol').forEach(col => {
    col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
    col.addEventListener('dragleave', () => col.classList.remove('over'));
    col.addEventListener('drop', e => { e.preventDefault(); const k = e.dataTransfer.getData('text/plain'); if (US[k]){ place[k] = col.dataset.c; renderMsc(); } });
  });
}
renderMsc();
$('#mscReset').addEventListener('click', () => { place = {}; renderMsc(); $('#mscN').textContent = '🎯'; $('#mscT').textContent = 'Must = indispensable · Should = important · Could = si on a le temps · Won\'t = pas dans cette version.'; });
$('#mscSol').addEventListener('click', async () => {
  place = {}; renderMsc();
  for (const k of ['s1', 's2', 's4', 's6', 's3', 's5', 's7']){ place[k] = SOL[k]; renderMsc(); $('#mscN').textContent = k.toUpperCase(); $('#mscT').textContent = WHY[k]; await PO.sleep(1300); }
  $('#mscN').textContent = '✅ 14 / 14'; $('#mscT').textContent = 'Must + Should = 3 + 5 + 3 + 2 + 3 = 14 points : la version 1 tient pile dans les 4 semaines.';
});
$('#mscCheck').addEventListener('click', () => {
  const ks = Object.keys(US);
  if (ks.some(k => !place[k])){ $('#mscN').textContent = '✋'; $('#mscT').textContent = 'Rangez d\'abord toutes les cartes.'; return; }
  let ok = 0, firstBad = null;
  ks.forEach(k => { const good = place[k] === SOL[k]; ok += good; if (!good && !firstBad) firstBad = k; $(`.mc[data-k=${k}]`).classList.add(good ? 'ok' : 'ko'); });
  const pts = ks.filter(k => place[k] === 'M' || place[k] === 'S').reduce((a, k) => a + US[k].p, 0);
  $('#mscN').textContent = ok + ' / 7';
  $('#mscT').textContent = ok === 7 ? 'Parfait, Marc valide ! La version 1 fait exactement 14 points.' : (pts > CAP ? `Votre version 1 fait ${pts} points pour 14 disponibles : elle ne sortira pas à temps. ` : '') + 'Indice : ' + WHY[firstBad];
});

/* ================= 3. maquette ================= */
const MQ = {
  s1:'La liste des vins avec le stock affiché : c\'est l\'écran principal.',
  s2:'Un bouton par vin, bien visible, au bout du pouce.',
  s3:'Deux filtres simples en haut de liste.',
  s4:'Une notification sur le téléphone du caviste (ici, un aperçu).',
  s6:'Gros titres, contraste fort, peu d\'éléments : la story S6 se voit partout. Elle sera vérifiée en recette.',
};
$('#slist').innerHTML = ['s1', 's2', 's3', 's4', 's6'].map(k => `<button type="button" data-k="${k}" class="${US[k].nf ? 'nf' : ''}"><b>${k.toUpperCase()}</b>${US[k].t}</button>`).join('');
function showZ(k){
  $$('#slist button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  $$('#scr .z').forEach(z => { z.classList.toggle('hl', z.dataset.z === k); z.classList.toggle('nfz', k === 's6'); });
  $('#mqExpl').innerHTML = `<div class="usc${US[k].nf ? ' nf' : ''}" style="animation:none">${usHTML(k).replace(/^<div class="usc[^"]*">|<\/div>$/g, '')}</div><div class="note">${MQ[k]}</div>`;
}
$$('#slist button').forEach(b => b.addEventListener('click', () => showZ(b.dataset.k)));
function setMode(m){ $('#scr').classList.remove('wf', 'mk'); $('#scr').classList.add(m); $$('#mtog button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); }
$$('#mtog button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.m)));
let mqRun = 0;
$('#mqTour').addEventListener('click', async () => {
  const run = ++mqRun; setMode('wf');
  for (const k of ['s1', 's3', 's2', 's4', 's6']){ if (run !== mqRun) return; showZ(k); await PO.sleep(1800); }
  if (run !== mqRun) return; setMode('mk'); $$('#scr .z').forEach(z => z.classList.remove('hl')); $$('#slist button').forEach(b => b.classList.remove('on'));
  $('#mqExpl').innerHTML = '<div class="note ok">🎨 Le client a validé le fil de fer : le designer produit la <b>maquette</b> avec les vraies couleurs et les vrais textes. Les développeurs savent exactement quoi construire.</div>';
});

/* ================= 4. recette ================= */
const SC = [
  {t:'Réservation normale', g:'le Chablis a 2 bouteilles en stock', w:'le client appuie sur « Réserver »', th:['le stock passe à 1', 'le caviste reçoit une notification']},
  {t:'Plus de stock', g:'le Chablis n\'a plus aucune bouteille', w:'le client affiche le vin', th:['le bouton indique « Épuisé » et ne répond plus']},
  {t:'Double clic', g:'le Chablis a 1 bouteille en stock', w:'le client appuie deux fois très vite', th:['une seule réservation est créée', 'le stock ne descend jamais sous 0']},
];
$('#scns').innerHTML = SC.map((s, i) => `<div class="scn" id="sc${i}"><h5>Scénario ${i + 1} : ${s.t}<span class="st"></span></h5><ol>
  <li><span class="kw">Étant donné</span> ${s.g}</li><li><span class="kw">Quand</span> ${s.w}</li>${s.th.map((t, j) => `<li><span class="kw">${j ? 'Et' : 'Alors'}</span> ${t}</li>`).join('')}</ol></div>`).join('');
let ver = 1, stock = 2, mails = 0, recRun = 0;
function proto(){ const z = stock <= 0 && ver === 2; $('#pStock').textContent = 'Stock : ' + stock; $('#pStock').classList.toggle('zero', stock <= 0);
  $('#pBtn').textContent = z ? 'Épuisé' : 'Réserver'; $('#pBtn').disabled = z; $('#pMailT').textContent = mails ? `Boîte du caviste : ${mails} réservation${mails > 1 ? 's' : ''}` : 'Boîte du caviste : vide'; }
async function reserve(){
  if (ver === 2 && stock <= 0) return false;
  stock--; mails++; proto();
  $('#pMail').classList.remove('ping'); void $('#pMail').offsetWidth; $('#pMail').classList.add('ping');
  $('#pMsg').textContent = stock < 0 ? '' : '✅ Réservé ! À retirer en boutique.'; return true;
}
async function press(){ const b = $('#pBtn'); b.classList.add('press'); await PO.sleep(180); b.classList.remove('press'); }
$('#pBtn').addEventListener('click', async () => { if (await reserve() === false) return; });
$$('#ver button').forEach(b => b.addEventListener('click', () => { recRun++; ver = +b.dataset.v; $$('#ver button').forEach(x => x.classList.toggle('on', x === b)); resetRec(); }));
function resetRec(){ stock = 2; mails = 0; $('#pMsg').textContent = ''; proto(); $$('.scn').forEach(s => { s.classList.remove('ok', 'ko'); s.querySelector('.st').textContent = ''; s.querySelectorAll('li').forEach(l => l.classList.remove('on')); }); $('#recScore').textContent = ''; $('#recPlay').disabled = false; }
async function step(sc, i){ sc.querySelectorAll('li').forEach((l, j) => l.classList.toggle('on', j === i)); await PO.sleep(900); }
$('#recPlay').addEventListener('click', async () => {
  const run = ++recRun; resetRec(); $('#recPlay').disabled = true; let pass = 0;
  const done = (i, ok, msg) => { const s = $('#sc' + i); s.classList.add(ok ? 'ok' : 'ko'); s.querySelector('.st').textContent = ok ? '✅' : '❌'; s.querySelectorAll('li').forEach(l => l.classList.remove('on')); pass += ok; $('#recN').textContent = 'Scénario ' + (i + 1); $('#recT').textContent = msg; };
  // 1
  let s = $('#sc0'); stock = 2; mails = 0; proto(); $('#recN').textContent = 'Scénario 1'; $('#recT').textContent = 'On prépare les données, puis on rejoue l\'action du client.';
  await step(s, 0); if (run !== recRun) return; await step(s, 1); await press(); await reserve(); await step(s, 2); await step(s, 3); if (run !== recRun) return;
  done(0, stock === 1 && mails === 1, 'Stock à 1, notification reçue : critère validé.'); await PO.sleep(1300);
  // 2
  s = $('#sc1'); stock = 0; mails = 0; $('#pMsg').textContent = ''; proto(); await step(s, 0); if (run !== recRun) return; await step(s, 1); await step(s, 2); if (run !== recRun) return;
  if (ver === 1){ await press(); await reserve(); done(1, false, `❌ Le bouton est resté actif : la réservation est passée et le stock affiche ${stock} ! Le scénario est refusé, la story repart chez le développeur.`); }
  else done(1, $('#pBtn').disabled, 'Le bouton affiche « Épuisé » et ne répond plus : critère validé.');
  await PO.sleep(1800); if (run !== recRun) return;
  // 3
  s = $('#sc2'); stock = 1; mails = 0; $('#pMsg').textContent = ''; proto(); await step(s, 0); if (run !== recRun) return; await step(s, 1);
  await press(); await reserve(); await press(); await reserve(); await step(s, 2); await step(s, 3); if (run !== recRun) return;
  done(2, mails === 1 && stock === 0, ver === 1 ? `❌ Deux réservations pour une seule bouteille, stock à ${stock}. Deux clients viendront chercher la même bouteille…` : 'Le deuxième appui est ignoré : une seule réservation, stock à 0. Critère validé.');
  await PO.sleep(1300); if (run !== recRun) return;
  $('#recScore').textContent = pass + ' / 3';
  $('#recN').textContent = pass === 3 ? '✅ Recette OK' : '❌ Refusée';
  $('#recT').textContent = pass === 3 ? 'Tous les critères passent : Marc signe le procès-verbal de recette, la story est « terminée ». Ces scénarios deviennent aussi des tests automatiques dans la CI/CD.' : 'La v1 ne respecte pas 2 critères sur 3. Sans critères écrits à l\'avance, ce bug serait parti en production. Essayez la v2 corrigée.';
  $('#recPlay').disabled = false;
});
proto();

/* ================= 5. sommaire ================= */
const SOM = [
  ['Contexte', 'Qui est le client, quel est son métier, quel problème il rencontre aujourd\'hui.', 'Cave indépendante à Rouen, 40 références. Marc passe 1 h par jour au téléphone pour renseigner le stock.'],
  ['Objectifs', 'Ce que le projet doit changer, si possible chiffré.', 'Diviser par 2 les appels « est-ce qu\'il vous reste… ? » d\'ici 3 mois.'],
  ['Périmètre', 'Ce qui est dans le projet… et surtout ce qui n\'y est pas.', 'Inclus : stock, réservation, notifications. Exclu : paiement en ligne, livraison.'],
  ['Acteurs', 'Les différents types d\'utilisateurs.', 'Client (consulte, réserve) et caviste (gère le stock, reçoit les réservations).'],
  ['Besoins fonctionnels', 'Ce que l\'appli doit faire : les user stories, priorisées.', 'S1 à S5, classées avec MoSCoW (partie 2).'],
  ['Besoins non fonctionnels', 'Comment elle doit le faire : performance, sécurité, accessibilité.', 'Texte 16 px minimum, page chargée en moins de 2 s, données protégées (RGPD, voir la démo Sécurité).'],
  ['Contraintes', 'Ce qui est imposé : technique, légal, budget.', 'Vente d\'alcool : vérifier que le client a 18 ans. Hébergement en France.'],
  ['Maquettes', 'Les écrans validés par le client.', 'Fils de fer puis maquettes (partie 3).'],
  ['Recette', 'Les critères d\'acceptation pour valider chaque fonctionnalité.', 'Scénarios Étant donné / Quand / Alors (partie 4).'],
  ['Planning et budget', 'Les étapes, les dates, le coût.', 'Version 1 en 2 sprints (4 semaines), version 2 avec la fidélité ensuite.'],
];
$('#som').innerHTML = SOM.map(([t, d, ex], i) => `<button type="button" aria-expanded="false"><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${t}</b><span class="muted" style="font-size:13.5px">${d}</span><span class="more"><em>🍷 ${ex}</em></span></button>`).join('');
$$('#som button').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true')));
})();
