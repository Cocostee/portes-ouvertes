/**
 * Page : Systèmes & réseaux
 * 1. Disque, mémoire vive, processeur : lancer des applications, saturer la RAM (swap).
 * 2. Réseau local : adresses IP privées, box, traduction d'adresse (NAT).
 * 3. DNS : résolution récursive et caches.
 * 4. TCP : découpage en paquets, désordre, perte et retransmission.
 */
(function () {
  'use strict';

PO.shell('reseau');
const {$, $$, esc} = PO;
$$('[data-speed]').forEach(PO.speedControl);

/* =====================================================================
   1. DANS L'ORDINATEUR
   ===================================================================== */
const RAM_MAX = 8;
const SYSTEM = { id: 'os', i: '🪟', n: 'Système', ram: 1.8, col: '#526E7A' };
const APPS = [
  { id: 'nav',   i: '🌐', n: 'Navigateur (20 onglets)', ram: 1.6, col: '#2f6fde' },
  { id: 'code',  i: '🧑‍💻', n: 'VS Code', ram: 0.9, col: '#7c5cff' },
  { id: 'music', i: '🎵', n: 'Musique', ram: 0.4, col: '#17914f' },
  { id: 'chat',  i: '💬', n: 'Discord', ram: 0.8, col: '#ef8a00' },
  { id: 'game',  i: '🎮', n: 'Jeu vidéo', ram: 4.5, col: '#e0393e' },
];
let running = [SYSTEM];
let busy = false;

$('#apps').insertAdjacentHTML('afterbegin', APPS.map((a) =>
  `<button type="button" class="btn btn-o btn-sm" data-app="${a.id}">${a.i} ${a.n.split(' (')[0]}</button>`).join(''));

const used = () => running.reduce((s, a) => s + a.ram, 0);
const gb = (v) => v.toFixed(1).replace('.', ',');

function renderPc() {
  const total = used(), swap = Math.max(0, total - RAM_MAX);
  let left = RAM_MAX;
  $('#ramBar').innerHTML = running.map((a) => {
    const inRam = Math.max(0, Math.min(a.ram, left)); left -= inRam;
    return inRam > 0 ? `<i style="width:${inRam / RAM_MAX * 100}%;background:${a.col}" title="${esc(a.n)}">${inRam > 0.7 ? a.i : ''}</i>` : '';
  }).join('');
  $('#ramV').textContent = gb(Math.min(total, RAM_MAX));
  $('#swap').hidden = swap <= 0;
  $('#swapV').textContent = gb(swap);
  $('#hwRam').classList.toggle('full', swap > 0);
  $('#cores').classList.toggle('slow', swap > 0);
  $('#wins').innerHTML = running.filter((a) => a !== SYSTEM).map((a) => `<span style="border-color:${a.col}">${a.i}</span>`).join('');
  $('#tm tbody').innerHTML = running.map((a) => `<tr><td>${a.i} ${esc(a.n)}</td><td class="mono">${gb(a.ram)} Go</td><td>${a === SYSTEM ? '' : `<button type="button" class="kill" data-kill="${a.id}">Fermer</button>`}</td></tr>`).join('') +
    `<tr class="tot"><td>Total</td><td class="mono">${gb(total)} Go</td><td></td></tr>`;
  $$('[data-app]').forEach((b) => b.classList.toggle('on', running.some((a) => a.id === b.dataset.app)));
}
const pcCap = (n, t) => { $('#pcN').textContent = n; $('#pcT').innerHTML = t; };

async function launch(app) {
  if (busy || running.includes(app)) return;
  busy = true;
  const m = $('#machine');
  pcCap('1', `Double-clic sur <b>${esc(app.n)}</b> : le système d'exploitation reçoit l'ordre de lancer le programme.`);
  await PO.sleep(500);
  pcCap('2', `Le programme (${gb(app.ram)} Go) est copié du <b>disque</b> vers la <b>mémoire vive</b>, bien plus rapide à lire.`);
  await PO.domPacket(m, $('#hwDisk'), $('#hwRam'), 'programme', app.col, { arc: -20 });
  running.push(app); renderPc();
  pcCap('3', 'Le <b>processeur</b> lit les instructions en mémoire et les exécute, sur plusieurs cœurs en parallèle.');
  await PO.domPacket(m, $('#hwRam'), $('#hwCpu'), 'instructions', app.col, { arc: -20 });
  $('#cores').classList.add('busy'); await PO.sleep(700); $('#cores').classList.remove('busy');
  await PO.domPacket(m, $('#hwCpu'), $('#hwScreen'), 'image', app.col, { arc: -20 });
  const swap = used() - RAM_MAX;
  if (swap > 0) pcCap('⚠️', `Mémoire pleine ! Le système déplace ${gb(swap)} Go sur le disque (le <b>swap</b>). Le disque étant environ 1 000 fois plus lent que la RAM, tout rame. Fermez une application.`);
  else pcCap('✓', `${esc(app.n)} est lancé. Mémoire utilisée : ${gb(used())} Go sur ${RAM_MAX}.`);
  busy = false;
}
$('#apps').addEventListener('click', (e) => {
  const b = e.target.closest('[data-app]'); if (!b) return;
  const app = APPS.find((a) => a.id === b.dataset.app);
  if (running.includes(app)) kill(app); else launch(app);
});
function kill(app) {
  if (busy) return;
  running = running.filter((a) => a !== app); renderPc();
  pcCap('🗑️', `${esc(app.n)} est fermé : le système libère ses ${gb(app.ram)} Go de mémoire.${used() <= RAM_MAX ? ' Plus de swap, l\'ordinateur redevient fluide.' : ''}`);
}
$('#tm').addEventListener('click', (e) => { const b = e.target.closest('[data-kill]'); if (b) kill(APPS.find((a) => a.id === b.dataset.kill)); });
renderPc();

/* =====================================================================
   2. RÉSEAU LOCAL ET NAT
   ===================================================================== */
const PUB = '203.0.113.42', SRV = '198.51.100.7';
let lanBusy = false;
const lanCap = (n, t) => { $('#lanN').textContent = n; $('#lanT').innerHTML = t; };
function header(h) {
  for (const [k, id] of [['src', 'hSrc'], ['dst', 'hDst'], ['port', 'hPort'], ['data', 'hData']]) {
    const el = $('#' + id);
    if (el.textContent !== h[k]) { el.textContent = h[k]; el.classList.remove('chg'); void el.offsetWidth; el.classList.add('chg'); }
  }
}
const hop = (a, b, label, col) => PO.domPacket($('#lan'), $(a), $(b), label, col, { arc: -30 });

const FLOWS = {
  async print() {
    header({ src: '192.168.1.20', dst: '192.168.1.30', port: '9100 (impression)', data: 'rapport.pdf' });
    lanCap('1', 'L\'ordinateur envoie le document à l\'adresse IP de l\'imprimante, <b>192.168.1.30</b>.');
    await hop('#dPc', '#dBox', '→ .30', '#111');
    lanCap('2', 'La box sert ici d\'aiguillage (switch) : l\'imprimante est sur le même réseau, l\'adresse ne change pas.');
    await hop('#dBox', '#dPrint', '→ .30', '#111');
    $('#dPrint').classList.add('ping'); setTimeout(() => $('#dPrint').classList.remove('ping'), 900);
    lanCap('✓', 'Imprimé ! Le paquet n\'est jamais sorti de la maison : Internet n\'a rien vu passer.');
  },
  async phone() {
    header({ src: '192.168.1.20', dst: '192.168.1.21', port: '8080 (appli de partage)', data: 'photo.jpg' });
    lanCap('1', 'Même principe : la photo part vers <b>192.168.1.21</b>, l\'adresse du téléphone sur le Wi-Fi.');
    await hop('#dPc', '#dBox', '→ .21', '#7c5cff');
    await hop('#dBox', '#dPhone', '→ .21', '#7c5cff');
    $('#dPhone').classList.add('ping'); setTimeout(() => $('#dPhone').classList.remove('ping'), 900);
    lanCap('✓', 'Reçue. Deux appareils du même réseau local se parlent sans passer par Internet.');
  },
  async web() {
    header({ src: '192.168.1.20', dst: SRV, port: '443 (HTTPS)', data: 'GET /index.html' });
    lanCap('1', 'L\'ordinateur veut joindre le serveur <b>198.51.100.7</b>. Ce n\'est pas une adresse de la maison : le paquet part vers la box.');
    await hop('#dPc', '#dBox', 'GET /', '#2f6fde');
    $('#dBox').classList.add('nat');
    header({ src: PUB, dst: SRV, port: '443 (HTTPS)', data: 'GET /index.html' });
    lanCap('2', `<b>Traduction d'adresse (NAT)</b> : l'adresse privée 192.168.1.20 n'existe pas sur Internet. La box la remplace par son adresse publique <b>${PUB}</b> et note qui a demandé quoi.`);
    await PO.sleep(1600);
    $('#dBox').classList.remove('nat');
    await hop('#dBox', '#dSrv', 'GET /', '#2f6fde');
    lanCap('3', 'Le serveur ne voit que l\'adresse de la box. Il répond donc à la box.');
    header({ src: SRV, dst: PUB, port: '443 (HTTPS)', data: '200 OK · la page' });
    await hop('#dSrv', '#dBox', '200 OK', '#17914f');
    $('#dBox').classList.add('nat');
    header({ src: SRV, dst: '192.168.1.20', port: '443 (HTTPS)', data: '200 OK · la page' });
    lanCap('4', 'La box consulte sa table : cette réponse était pour l\'ordinateur. Elle remet l\'adresse privée et transmet.');
    await PO.sleep(1300);
    $('#dBox').classList.remove('nat');
    await hop('#dBox', '#dPc', '200 OK', '#17914f');
    lanCap('✓', 'La page s\'affiche. Tous les appareils de la maison partagent une seule adresse publique : celle de la box.');
  },
};
$$('[data-send]').forEach((b) => b.addEventListener('click', async () => {
  if (lanBusy) return;
  lanBusy = true; $$('[data-send]').forEach((x) => { x.disabled = true; });
  await FLOWS[b.dataset.send]();
  lanBusy = false; $$('[data-send]').forEach((x) => { x.disabled = false; });
}));

/* =====================================================================
   3. DNS
   ===================================================================== */
// Adresses d'exemple (plages réservées à la documentation), pas les vraies adresses des sites.
const ZONES = { 'cesi.fr': '203.0.113.10', 'wikipedia.org': '198.51.100.80', 'rouen.fr': '203.0.113.25', 'github.com': '198.51.100.33' };
const KNOWN_TLD = ['fr', 'org', 'com', 'net', 'eu', 'io'];
const cache = { br: new Map(), res: new Map(), tld: new Set() };
let dnsBusy = false, msTimer = 0, ms = 0;
const dnsCap = (n, t) => { $('#dnsN').textContent = n; $('#dnsT').innerHTML = t; };
const step = (t) => $('#dnsSteps').insertAdjacentHTML('beforeend', `<li>${t}</li>`);
const addMs = (v) => { ms += v; $('#dnsMs').textContent = ms + ' ms'; };
function showCaches() {
  $('#cBr').textContent = cache.br.size ? [...cache.br.keys()].join(', ') : 'vide';
  $('#cRes').textContent = cache.res.size || cache.tld.size ? [...cache.res.keys(), ...[...cache.tld].map((t) => '.' + t)].join(', ') : 'vide';
}
PO.lanes($('#dns'), [['#nBr', '#nRes'], ['#nRes', '#nRoot'], ['#nRes', '#nTld'], ['#nRes', '#nAuth']]);
const pk = (a, b, label, col, lane) => PO.lanePacket($('#dns'), a, b, label, col, lane);

async function resolve() {
  if (dnsBusy) return;
  const name = $('#dom').value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(name)) return dnsCap('✋', 'Tapez un nom de domaine, par exemple <span class="mono">cesi.fr</span>.');
  dnsBusy = true; $('#dnsGo').disabled = true;
  const tld = name.split('.').pop();
  $('#tld').textContent = '.' + tld; $('#auth').textContent = name;
  $('#dnsSteps').innerHTML = ''; ms = 0; addMs(0);
  $$('#dns .dn').forEach((e) => e.classList.remove('miss', 'off'));

  try {
    // 1. cache du navigateur
    if (cache.br.has(name)) {
      step(`Le navigateur a déjà <b>${name}</b> en cache → ${cache.br.get(name)}`);
      dnsCap('⚡', `Réponse immédiate : le navigateur s'en souvenait. <b>0 ms</b> au lieu d'une centaine. C'est tout l'intérêt d'un cache.`);
      return;
    }
    step('Le navigateur ne connaît pas ce nom : il demande au <b>résolveur</b> du fournisseur d\'accès.');
    await pk('#nBr', '#nRes', name + ' ?', '#111', 'req'); addMs(8);

    // 2. cache du résolveur
    if (cache.res.has(name)) {
      const ip = cache.res.get(name);
      step(`Le résolveur l'a en cache (un autre client l'a demandé récemment) → ${ip}`);
      await pk('#nRes', '#nBr', ip, '#17914f', 'res'); addMs(8);
      cache.br.set(name, ip); showCaches();
      dnsCap('⚡', 'Le résolveur s\'en souvenait : 16 ms seulement.');
      return;
    }
    // 3. racine (sautée si le résolveur connaît déjà le serveur de l'extension)
    if (!cache.tld.has(tld)) {
      step('Le résolveur part de la <b>racine</b> d\'Internet : « qui gère les adresses en .' + tld + ' ? »');
      await pk('#nRes', '#nRoot', '.' + tld + ' ?', '#111', 'req'); addMs(22);
      if (!KNOWN_TLD.includes(tld)) {
        await pk('#nRoot', '#nRes', 'inconnu', '#e0393e', 'res'); addMs(22);
        $('#nRoot').classList.add('miss');
        step(`L'extension <b>.${tld}</b> n'existe pas.`);
        await pk('#nRes', '#nBr', 'NXDOMAIN', '#e0393e', 'res');
        dnsCap('❌', `<b>NXDOMAIN</b> : l'extension .${tld} n'existe pas. Le navigateur affiche « Ce site est inaccessible ».`);
        return;
      }
      await pk('#nRoot', '#nRes', 'voir .' + tld, '#526E7A', 'res'); addMs(22);
      cache.tld.add(tld); showCaches();
    } else {
      $('#nRoot').classList.add('off');
      step(`Le résolveur connaît déjà le serveur du <b>.${tld}</b> (en cache) : pas besoin de passer par la racine.`);
    }
    // 4. serveur de l'extension
    step(`Le serveur du <b>.${tld}</b> indique quel serveur gère <b>${name}</b>.`);
    await pk('#nRes', '#nTld', name + ' ?', '#111', 'req'); addMs(18);
    if (!ZONES[name]) {
      await pk('#nTld', '#nRes', 'inconnu', '#e0393e', 'res'); addMs(18);
      $('#nTld').classList.add('miss');
      step(`Aucun domaine <b>${name}</b> n'est enregistré.`);
      await pk('#nRes', '#nBr', 'NXDOMAIN', '#e0393e', 'res'); addMs(8);
      dnsCap('❌', `<b>NXDOMAIN</b> : personne n'a enregistré ${name}. Le navigateur affiche « Ce site est inaccessible ».`);
      return;
    }
    await pk('#nTld', '#nRes', 'voir ns.' + name, '#526E7A', 'res'); addMs(18);
    // 5. serveur faisant autorité
    step(`Le serveur de <b>${name}</b> donne enfin l'adresse IP.`);
    await pk('#nRes', '#nAuth', name + ' ?', '#111', 'req'); addMs(25);
    const ip = ZONES[name];
    await pk('#nAuth', '#nRes', ip, '#17914f', 'res'); addMs(25);
    cache.res.set(name, ip); showCaches();
    await pk('#nRes', '#nBr', ip, '#17914f', 'res'); addMs(8);
    cache.br.set(name, ip); showCaches();
    step(`Réponse : <b>${ip}</b> (adresse d'exemple). Le navigateur peut ouvrir la connexion.`);
    dnsCap('✓', `${name} = <b>${ip}</b> en ${ms} ms. Résolveur et navigateur gardent la réponse en cache : réessayez !`);
  } finally {
    dnsBusy = false; $('#dnsGo').disabled = false;
  }
}
$('#dnsGo').addEventListener('click', resolve);
$('#dom').addEventListener('keydown', (e) => { if (e.key === 'Enter') resolve(); });
$('#dnsFlush').addEventListener('click', () => {
  if (dnsBusy) return;
  cache.br.clear(); cache.res.clear(); cache.tld.clear(); showCaches();
  $('#dnsSteps').innerHTML = ''; ms = 0; addMs(0);
  dnsCap('🧹', 'Caches vidés : la prochaine résolution repartira de la racine.');
});
showCaches();

/* =====================================================================
   4. PAQUETS ET TCP
   ===================================================================== */
const SIZE = 4;
let tcpBusy = false;
const tcpCap = (n, t) => { $('#pkN').textContent = n; $('#pkT').innerHTML = t; };
const chunkHtml = (c, i, cls = '') => `<span class="ck ${cls}" data-i="${i}"><em>${i + 1}</em>${esc(c).replace(/ /g, '&nbsp;')}</span>`;

/** Fait traverser le nuage à un paquet. Renvoie false s'il se perd en route. */
function travel(text, i, route, dur, lost, back = false) {
  const cloud = $('#cloud');
  const el = document.createElement('span');
  el.className = 'fly' + (back ? ' back' : '');
  el.innerHTML = back ? esc(text) : `<em>${i + 1}</em>${esc(text).replace(/ /g, '&nbsp;')}`;
  el.style.top = (22 + route * 26) + '%';
  cloud.appendChild(el);
  const w = cloud.clientWidth - 70;
  const from = back ? w : 0, to = back ? 0 : w;
  const kf = lost
    ? [{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: `translateX(${w * 0.5}px)`, opacity: 1, offset: 0.7 }, { transform: `translateX(${w * 0.5}px) scale(1.6)`, opacity: 0 }]
    : [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }];
  if (lost) el.classList.add('lost');
  return new Promise((res) => {
    const a = el.animate(kf, { duration: PO.reduce ? 1 : dur / PO.speed, easing: 'linear', fill: 'forwards' });
    a.onfinish = () => { el.remove(); res(!lost); };
  });
}

$('#pkGo').addEventListener('click', async () => {
  if (tcpBusy) return;
  const msg = $('#msg').value.trim() || 'Bonjour';
  const chunks = msg.match(new RegExp(`.{1,${SIZE}}`, 'g'));
  tcpBusy = true; $('#pkGo').disabled = true;
  const lossOn = $('#pkLoss').checked;
  const lostIdx = lossOn && chunks.length > 2 ? 1 + Math.floor(Math.random() * (chunks.length - 2)) : -1;
  $('#tx').innerHTML = chunks.map((c, i) => chunkHtml(c, i)).join('');
  $('#rx').innerHTML = ''; $('#final').textContent = '';
  tcpCap('1', `Le message est découpé en <b>${chunks.length} paquets</b> de ${SIZE} caractères, chacun avec un numéro.`);
  await PO.sleep(900);
  tcpCap('2', 'Les paquets partent. Chaque routeur choisit le chemin le moins encombré : ils ne voyagent pas forcément ensemble.');
  const received = [];
  await Promise.all(chunks.map(async (c, i) => {
    await PO.sleep(i * 180);
    $(`#tx .ck[data-i="${i}"]`).classList.add('sent');
    const ok = await travel(c, i, i % 3, 1300 + Math.random() * 1700, i === lostIdx);
    if (ok) { received.push(i); $('#rx').insertAdjacentHTML('beforeend', chunkHtml(c, i, 'in')); }
  }));
  const order = received.join(' ') !== [...received].sort((a, b) => a - b).join(' ');
  tcpCap('3', order ? 'Les paquets sont arrivés <b>dans le désordre</b>. Pas grave : ils sont numérotés.' : 'Les paquets sont arrivés. Le destinataire vérifie les numéros.');
  await PO.sleep(1400);
  if (lostIdx >= 0) {
    tcpCap('4', `Le paquet <b>n°${lostIdx + 1}</b> manque à l'appel : il s'est perdu en route. TCP le redemande à l'expéditeur.`);
    $('#rx').insertAdjacentHTML('beforeend', `<span class="ck miss"><em>${lostIdx + 1}</em>?</span>`);
    await travel(`il manque le n°${lostIdx + 1}`, lostIdx, 1, 1500, false, true);
    $(`#tx .ck[data-i="${lostIdx}"]`).classList.add('again');
    await travel(chunks[lostIdx], lostIdx, 1, 1500, false);
    $('#rx .ck.miss')?.remove();
    $('#rx').insertAdjacentHTML('beforeend', chunkHtml(chunks[lostIdx], lostIdx, 'in re'));
    received.push(lostIdx);
    await PO.sleep(700);
  }
  tcpCap('5', 'Le destinataire remet les paquets dans l\'ordre et reconstitue le message.');
  const sorted = [...received].sort((a, b) => a - b);
  $('#rx').innerHTML = sorted.map((i) => chunkHtml(chunks[i], i, 'ok')).join('');
  await PO.sleep(700);
  $('#final').textContent = '« ' + sorted.map((i) => chunks[i]).join('') + ' »';
  tcpCap('✓', `Message reçu intact${lostIdx >= 0 ? ', malgré la perte d\'un paquet' : ''}. C'est le rôle de <b>TCP</b> : garantir que tout arrive, dans le bon ordre. Le web, les e-mails et les API l'utilisent.`);
  tcpBusy = false; $('#pkGo').disabled = false;
});
})();
