/**
 * Page : Communication entre services
 * 1. Synchrone (appels REST en chaîne) contre asynchrone (messages via un broker), avec pannes de services.
 * 2. Disjoncteur (circuit breaker) : fermé, ouvert, semi-ouvert.
 * 3. Idempotence : un message livré deux fois ne doit débiter qu'une fois.
 */
(function () {
  'use strict';

PO.shell('messaging');
const {$, $$, esc} = PO;
PO.$$('[data-speed]').forEach(PO.speedControl);

const ms = (v) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')} s` : `${Math.round(v)} ms`);
const OK = '#17914f', KO = '#c0392b', INK = '#111', BLUE = '#526E7A';

/* =====================================================================
   1. SYNCHRONE OU ASYNCHRONE
   ===================================================================== */
const SVCS = [
  { id: 'pay', i: '💳', t: 'Paiement', lat: 140 },
  { id: 'stock', i: '📦', t: 'Stock', lat: 90 },
  { id: 'mail', i: '✉️', t: 'E-mail', lat: 200 },
  { id: 'bill', i: '🧾', t: 'Facture', lat: 110 },
];
const MODES = {
  sync: { t: 'Synchrone', s: 'appels REST en chaîne' },
  async: { t: 'Asynchrone', s: 'messages via un broker' },
};
let mode = 'sync', busy = false, nOk = 0, nKo = 0;
const down = new Set(), queue = Object.fromEntries(SVCS.map((s) => [s.id, 0]));
const stage = $('#mstage'), node = (id) => $(`#svc-${id}`);

$('#mode').innerHTML = Object.entries(MODES).map(([k, v]) => `<button type="button" role="tab" data-m="${k}"><b>${v.t}</b><small>${v.s}</small></button>`).join('');
$('#svcs').innerHTML = SVCS.map((s) => `<button type="button" class="mnode svc" id="svc-${s.id}" data-svc="${s.id}" aria-pressed="false"><b>${s.i} ${s.t}</b><small>en service</small></button>`).join('');

function renderMode() {
  $$('#mode button').forEach((b) => { const on = b.dataset.m === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $('#nBroker').classList.toggle('off', mode === 'sync');
  $('#nOrder small').textContent = mode === 'sync' ? 'appelle 4 services' : 'publie 1 message';
}
function renderSvcs() {
  SVCS.forEach((s) => {
    const n = node(s.id), d = down.has(s.id);
    n.classList.toggle('down', d); n.setAttribute('aria-pressed', d);
    n.querySelector('small').textContent = d ? '💥 en panne' : 'en service';
  });
  const q = Object.values(queue).reduce((a, b) => a + b, 0);
  $('#queues').innerHTML = SVCS.filter((s) => queue[s.id]).map((s) => `<span class="q">${s.i} ${queue[s.id]}</span>`).join('') || '<span class="q empty">files vides</span>';
  $('#mQ').textContent = q;
}
const stats = () => { $('#mOk').textContent = nOk; $('#mKo').textContent = nKo; };

async function orderSync() {
  let t = 0;
  for (const s of SVCS) {
    await PO.domPacket(stage, $('#nOrder'), node(s.id), `appel ${s.t}`, INK, { arc: -20 });
    if (down.has(s.id)) {
      node(s.id).querySelector('small').textContent = '⏳ ne répond pas…';
      $('#clientMsg').textContent = '⏳ attend toujours…';
      await PO.sleep(900);
      t += 3000;
      node(s.id).querySelector('small').textContent = '💥 en panne';
      await PO.domPacket(stage, node(s.id), $('#nOrder'), 'délai dépassé', KO, { arc: 20 });
      await PO.domPacket(stage, $('#nOrder'), $('#nClient'), '500 erreur', KO);
      $('#clientMsg').textContent = '😡 « erreur, réessayez »';
      $('#mWait').textContent = ms(t); $('#mWait').className = 'ko';
      nKo++;
      $('#mT').innerHTML = `Le service <b>${esc(s.t)}</b> ne répond pas : la commande attend 3 secondes, puis abandonne. ${s.id === 'mail' || s.id === 'bill' ? 'On vient de perdre une vente <b>à cause d\'un e-mail</b> ! ' : ''}En synchrone, la panne d'un seul service fait tomber toute la chaîne.`;
      return;
    }
    t += s.lat;
    await PO.domPacket(stage, node(s.id), $('#nOrder'), '200 OK', OK, { arc: 20 });
  }
  await PO.domPacket(stage, $('#nOrder'), $('#nClient'), '✓ confirmée', OK);
  $('#clientMsg').textContent = '😊 commande confirmée';
  $('#mWait').textContent = ms(t); $('#mWait').className = t > 400 ? 'ko' : 'ok';
  nOk++;
  $('#mT').innerHTML = `Commande confirmée, mais la cliente a attendu <b>${ms(t)}</b> : la somme des temps des 4 services. Plus il y a de services, plus c'est long. Essayez de faire tomber l'e-mail.`;
}

async function orderAsync() {
  await PO.domPacket(stage, $('#nOrder'), $('#nBroker'), 'CommandeCréée', BLUE);
  const t = 60;
  const reply = PO.domPacket(stage, $('#nOrder'), $('#nClient'), '✓ confirmée', OK);
  const deliveries = SVCS.map((s) => {
    if (down.has(s.id)) { queue[s.id]++; return Promise.resolve(); }
    return PO.domPacket(stage, $('#nBroker'), node(s.id), 'message', BLUE, { arc: -15 });
  });
  renderSvcs();
  await reply;
  $('#clientMsg').textContent = '😊 commande confirmée';
  $('#mWait').textContent = ms(t); $('#mWait').className = 'ok';
  nOk++;
  await Promise.all(deliveries);
  const waiting = SVCS.filter((s) => queue[s.id]);
  $('#mT').innerHTML = waiting.length
    ? `Commande confirmée en <b>${ms(t)}</b> malgré la panne. ${waiting.map((s) => `<b>${queue[s.id]}</b> message(s) attendent le service ${esc(s.t)}`).join(', ')} dans le broker : rien n'est perdu. Remettez-le en service pour vider la file.`
    : `Commande confirmée en <b>${ms(t)}</b> : la commande ne fait que poster un message, chaque service le lit à son rythme. Dans la vraie vie, on garde souvent le paiement en synchrone, car on a besoin de sa réponse tout de suite.`;
}

async function drain(id) {
  const s = SVCS.find((x) => x.id === id), n = queue[id];
  if (!n) return;
  for (let i = 0; i < n; i++) {
    queue[id]--; renderSvcs();
    await PO.domPacket(stage, $('#nBroker'), node(id), `message ${i + 1}/${n}`, BLUE, { arc: -15 });
  }
  $('#mT').innerHTML = `Le service ${esc(s.t)} est revenu : il a traité les <b>${n}</b> message(s) qui l'attendaient. Aucune commande perdue, juste un e-mail un peu en retard.`;
}

$('#mode').addEventListener('click', (e) => {
  const b = e.target.closest('[data-m]'); if (!b || busy) return;
  mode = b.dataset.m; renderMode();
  $('#mT').textContent = mode === 'sync' ? 'Mode synchrone : la commande appelle chaque service et attend sa réponse.' : 'Mode asynchrone : la commande poste un message dans le broker et répond tout de suite.';
});
$('#svcs').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-svc]'); if (!b || busy) return;
  const id = b.dataset.svc;
  if (down.has(id)) { down.delete(id); renderSvcs(); if (queue[id]) { busy = true; $('#order').disabled = true; await drain(id); busy = false; $('#order').disabled = false; } }
  else { down.add(id); renderSvcs(); $('#mT').innerHTML = `Le service <b>${esc(SVCS.find((s) => s.id === id).t)}</b> est en panne. Passez une commande pour voir ce qui se passe.`; }
});
$('#order').addEventListener('click', async () => {
  if (busy) return;
  busy = true; $('#order').disabled = true;
  $('#clientMsg').textContent = '⏳ attend…'; $('#mWait').textContent = '…'; $('#mWait').className = '';
  await PO.domPacket(stage, $('#nClient'), $('#nOrder'), 'commande', INK);
  await (mode === 'sync' ? orderSync() : orderAsync());
  stats(); busy = false; $('#order').disabled = false;
});
renderMode(); renderSvcs(); stats();

/* =====================================================================
   2. DISJONCTEUR
   ===================================================================== */
const TIMEOUT = 3, MAX_FAIL = 3, COOLDOWN = 5000;
let cbState = 'closed', fails = 0, lost = 0, openUntil = 0, inFlight = false, auto = null, reqN = 0;

function renderFsm() {
  $$('#fsm .st').forEach((el) => el.classList.toggle('on', el.dataset.s === cbState));
  $('#fsm').classList.toggle('off', !$('#cbOn').checked);
  $('#cbFail').textContent = `${fails} / ${MAX_FAIL}`;
  $('#cbFail').className = fails >= MAX_FAIL ? 'ko' : fails ? 'warn' : '';
  $('#cbLost').textContent = `${lost.toLocaleString('fr-FR')} s`;
  $('#cbLost').className = lost ? 'ko' : '';
}
function log(cls, txt) {
  const li = document.createElement('li'); li.className = cls; li.innerHTML = txt;
  $('#cbLog').prepend(li);
  while ($('#cbLog').children.length > 7) $('#cbLog').lastChild.remove();
  return li;
}
const cooldown = () => COOLDOWN / PO.speed;

async function callStock(n) {
  const li = log('wait', `#${n} ⏳ appel du stock…`);
  if ($('#cbDown').checked) {
    await PO.sleep(700);
    lost += TIMEOUT;
    li.className = 'ko'; li.innerHTML = `#${n} ✗ <b>${TIMEOUT},0 s</b> d'attente, puis délai dépassé`;
    return false;
  }
  await PO.sleep(150);
  li.className = 'ok'; li.innerHTML = `#${n} ✓ <b>80 ms</b> · 12 bouteilles en stock`;
  return true;
}

async function request() {
  if (inFlight) return;
  inFlight = true; const n = ++reqN;
  if (!$('#cbOn').checked) {
    await callStock(n);
    $('#cbT').innerHTML = $('#cbDown').checked ? 'Sans disjoncteur, <b>chaque</b> requête attend 3 secondes pour rien. Avec beaucoup de visiteurs, tous les serveurs sont occupés à attendre : le site entier tombe.' : 'Sans disjoncteur, tout va bien… tant que le stock répond.';
  } else {
    if (cbState === 'open' && Date.now() >= openUntil) cbState = 'half';
    if (cbState === 'open') {
      log('fb', `#${n} ⚡ <b>0 ms</b> · secours : « disponibilité à confirmer »`);
      $('#cbT').innerHTML = 'Disjoncteur <b>ouvert</b> : on ne dérange plus le stock. La page s\'affiche tout de suite avec un message de secours, au lieu d\'attendre 3 secondes.';
    } else if (cbState === 'half') {
      renderFsm();
      const ok = await callStock(n);
      if (ok) { cbState = 'closed'; fails = 0; $('#cbT').innerHTML = 'La requête test a réussi : le stock est revenu. Le disjoncteur se <b>referme</b>, tout repasse normalement.'; }
      else { cbState = 'open'; openUntil = Date.now() + cooldown(); $('#cbT').innerHTML = 'La requête test a échoué : le stock est toujours en panne. Le disjoncteur se <b>rouvre</b> pour 5 secondes.'; }
    } else {
      const ok = await callStock(n);
      if (ok) { fails = 0; $('#cbT').textContent = 'Le disjoncteur est fermé : tout passe normalement.'; }
      else {
        fails++;
        if (fails >= MAX_FAIL) { cbState = 'open'; openUntil = Date.now() + cooldown(); $('#cbT').innerHTML = `<b>${MAX_FAIL} échecs d'affilée</b> : le disjoncteur s'ouvre. Pendant 5 secondes, on n'appelle plus le stock du tout.`; }
        else $('#cbT').innerHTML = `Échec ${fails} sur ${MAX_FAIL} : on a attendu 3 secondes pour rien. Encore ${MAX_FAIL - fails} et le disjoncteur s'ouvre.`;
      }
    }
  }
  renderFsm(); inFlight = false;
}

setInterval(() => {
  const left = openUntil - Date.now();
  $('#cbNext').textContent = cbState === 'open' && $('#cbOn').checked ? (left > 0 ? `dans ${(left / 1000).toFixed(1).replace('.', ',')} s` : 'maintenant') : '—';
}, 200);
$('#cbOne').addEventListener('click', request);
$('#cbAuto').addEventListener('click', () => {
  const b = $('#cbAuto');
  if (auto) { clearInterval(auto); auto = null; b.textContent = '▶ Trafic continu'; b.setAttribute('aria-pressed', 'false'); return; }
  auto = setInterval(request, 650 / PO.speed); request();
  b.textContent = '⏸ Arrêter le trafic'; b.setAttribute('aria-pressed', 'true');
});
$('#cbDown').addEventListener('change', () => { $('#cbT').innerHTML = $('#cbDown').checked ? 'Le stock est en panne. Envoyez des requêtes et regardez le compteur d\'échecs.' : 'Le stock est réparé. Le disjoncteur s\'en rendra compte à la prochaine requête test.'; });
$('#cbOn').addEventListener('change', () => { cbState = 'closed'; fails = 0; renderFsm(); });
renderFsm();

/* =====================================================================
   3. IDEMPOTENCE
   ===================================================================== */
const AMOUNT = 89, KEY = 'cmd-501-paiement';
let debits = [], done = new Map(), ibusy = false;
const ist = $('#istage');
const eur = (v) => `${v.toFixed(2).replace('.', ',')} €`;

function renderIdem() {
  $('#iStmt').innerHTML = debits.length ? debits.map((d, i) => `<li class="${i ? 'dup' : ''}"><span>${esc(d)}</span><b>− ${eur(AMOUNT)}</b></li>`).join('') : '<li class="empty">aucun débit</li>';
  const tot = debits.length * AMOUNT;
  $('#iTot').textContent = eur(tot); $('#iTot').className = debits.length > 1 ? 'ko' : debits.length ? 'ok' : '';
  $('#iKeys').innerHTML = $('#idKey').checked
    ? (done.size ? [...done].map(([k, v]) => `<span class="s">"${esc(k)}"</span> → <span class="n">${esc(v)}</span>`).join('\n') : '<span class="c">-- vide</span>')
    : '<span class="c">-- pas de table : chaque message est traité comme nouveau</span>';
}

async function deliver(attempt) {
  $('#iBrokerS').textContent = attempt > 1 ? `renvoi n° ${attempt - 1}` : 'envoi';
  await PO.domPacket(ist, $('#iBroker'), $('#iPay'), `payer 501 · ${AMOUNT} €`, BLUE);
  if ($('#idKey').checked && done.has(KEY)) {
    $('#iPayS').textContent = '🔁 doublon reconnu, ignoré';
    await PO.domPacket(ist, $('#iPay'), $('#iBroker'), 'ack (déjà fait)', OK);
    return 'dup';
  }
  $('#iPayS').textContent = 'débite la carte…';
  await PO.domPacket(ist, $('#iPay'), $('#iBank'), `débit ${AMOUNT} €`, INK);
  debits.push(`${new Date().toLocaleTimeString('fr-FR')} · CB CAVE CESI`);
  if ($('#idKey').checked) done.set(KEY, `payé ${AMOUNT} €`);
  renderIdem();
  await PO.domPacket(ist, $('#iBank'), $('#iPay'), 'accepté', OK);
  $('#iPayS').textContent = '✓ paiement fait';
  return 'paid';
}

$('#idGo').addEventListener('click', async () => {
  if (ibusy) return;
  ibusy = true; $('#idGo').disabled = true;
  await deliver(1);
  if ($('#idLose').checked) {
    const pk = PO.domPacket(ist, $('#iPay'), $('#iBroker'), 'ack… perdu', '#999');
    await PO.sleep(500); await pk;
    $('#iBrokerS').textContent = '⏳ pas d\'accusé… je renvoie';
    $('#idT').innerHTML = 'Le broker n\'a jamais reçu l\'accusé de réception. Pour lui, le paiement n\'a peut-être pas eu lieu : il <b>renvoie</b> le message. C\'est la garantie « au moins une fois ».';
    await PO.sleep(900);
    const r = await deliver(2);
    $('#iBrokerS').textContent = '✓ accusé reçu';
    $('#idT').innerHTML = r === 'dup'
      ? `Grâce à la clé <b>${KEY}</b>, le service a reconnu un message déjà traité et l'a ignoré. Léa n'est débitée <b>qu'une fois</b>. C'est l'idempotence.`
      : `Le même message a été traité deux fois : Léa est débitée de <b>${eur(debits.length * AMOUNT)}</b> au lieu de ${eur(AMOUNT)} ! Activez la clé d'idempotence, remettez à zéro et recommencez.`;
  } else {
    await PO.domPacket(ist, $('#iPay'), $('#iBroker'), 'ack', OK);
    $('#iBrokerS').textContent = '✓ accusé reçu';
    $('#idT').innerHTML = 'Tout s\'est bien passé : un message, un débit, un accusé. Mais le réseau n\'est pas toujours aussi sympa… cochez « l\'accusé se perd ».';
  }
  ibusy = false; $('#idGo').disabled = false;
});
$('#idReset').addEventListener('click', () => {
  if (ibusy) return;
  debits = []; done = new Map(); $('#iBrokerS').textContent = 'message prêt'; $('#iPayS').textContent = 'en attente';
  $('#idT').textContent = 'Envoyez le paiement et regardez le relevé bancaire.'; renderIdem();
});
$('#idKey').addEventListener('change', renderIdem);
renderIdem();
})();
