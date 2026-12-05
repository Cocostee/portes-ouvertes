/**
 * Page : Tests & contrôle
 * 1. Mini lanceur de tests (describe/it/expect) exécuté pour de vrai, avec injection de bugs (mutants).
 * 2. Cycle TDD rouge → vert → refactor, pas à pas.
 * 3. Couverture de code : lignes et branches exécutées selon les tests cochés.
 * 4. Pyramide des tests.
 */
(function () {
  'use strict';

PO.shell('tests');
PO.$$('[data-speed]').forEach(PO.speedControl);
const {$, $$, esc} = PO;

/** Coloration syntaxique minimale pour du JavaScript. */
const TOKEN = /(\/\/.*$)|('(?:[^'\\]|\\.)*')|(\/\^[^/]*\/)|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|function|return|if|throw|new|true|false|null|test|expect)\b)|([A-Za-z_$][\w$]*)(?=\()/gm;
function hl(src) {
  let out = '', last = 0;
  src.replace(TOKEN, (m, com, str, re, num, kw, fn, idx) => {
    out += esc(src.slice(last, idx));
    const cls = com ? 'c' : str || re ? 's' : num ? 'n' : kw ? 'k' : 'f';
    out += `<span class="${cls}">${esc(m)}</span>`;
    last = idx + m.length;
    return m;
  });
  return out + esc(src.slice(last));
}

/* ---------------------------------------------------------------------
   Mini-framework de test : expect(x).toBe(y) / toEqual / toThrow
   --------------------------------------------------------------------- */
class AssertionError extends Error {}
const show = (v) => (typeof v === 'string' ? `'${v}'` : String(v));
function expect(actual) {
  return {
    toBe(exp) { if (!Object.is(actual, exp)) throw new AssertionError(`attendu ${show(exp)}, obtenu ${show(actual)}`); },
    toThrow() {
      try { actual(); } catch { return; }
      throw new AssertionError('attendu une erreur, aucune levée');
    },
  };
}
/** Compile le code source, puis exécute un test. Renvoie {ok, msg}. */
function runTest(src, fnName, testCode) {
  try {
    const fn = new Function(`${src}\nreturn typeof ${fnName} === 'function' ? ${fnName} : undefined;`)();
    new Function('expect', fnName, testCode)(expect, fn);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof AssertionError ? e.message
      : e instanceof TypeError && /is not a function/.test(e.message) ? `${fnName} n'existe pas encore`
      : `${e.name} : ${e.message}`;
    return { ok: false, msg };
  }
}

/* =====================================================================
   1. LANCEUR + MUTANTS
   ===================================================================== */
const PRIX = `function prixFinal(prixHT, quantite, codePromo) {
  if (quantite <= 0) throw new Error('Quantité invalide');
  let total = prixHT * quantite * 1.2;
  if (codePromo === 'NOEL10') total = total * 0.9;
  if (total >= 60) return Math.round(total * 100) / 100;
  return Math.round((total + 4.9) * 100) / 100;
}`;
const TESTS = [
  { name: 'calcule le prix TTC (TVA 20 %)', code: 'expect(prixFinal(50, 1)).toBe(60);' },
  { name: 'ajoute 4,90 € de livraison sous 60 €', code: 'expect(prixFinal(10, 1)).toBe(16.9);' },
  { name: 'livraison offerte à 60 € pile', code: 'expect(prixFinal(25, 2)).toBe(60);' },
  { name: 'applique le code NOEL10 (-10 %)', code: 'expect(prixFinal(50, 2, \'NOEL10\')).toBe(108);' },
  { name: 'ignore un code promo inconnu', code: 'expect(prixFinal(50, 2, \'FAUX\')).toBe(120);' },
  { name: 'refuse une quantité nulle', code: 'expect(() => prixFinal(10, 0)).toThrow();' },
];
const EXTRA = { name: 'arrondit au centime', code: 'expect(prixFinal(9.99, 3)).toBe(40.86);' };
const MUTANTS = [
  { id: 'ok', label: 'Aucun (code correct)' },
  { id: 'tva', label: 'Mauvaise TVA', from: '1.2;', to: '1.02;', line: 2 },
  { id: 'seuil', label: '>= devient >', from: 'total >= 60', to: 'total > 60', line: 4 },
  { id: 'promo', label: 'Promo à -20 %', from: 'total * 0.9', to: 'total * 0.8', line: 3 },
  { id: 'zero', label: '<= devient <', from: 'quantite <= 0', to: 'quantite < 0', line: 1 },
  { id: 'arrondi', label: 'Arrondi oublié', from: 'return Math.round((total + 4.9) * 100) / 100;', to: 'return total + 4.9;', line: 5 },
];
let mutant = MUTANTS[0], withExtra = false, running = false, lastRun = null;
const srcOf = (m) => (m.from ? PRIX.replace(m.from, m.to) : PRIX);
const tests = () => (withExtra ? [...TESTS, EXTRA] : TESTS);

$('#mutants').innerHTML = MUTANTS.map((m) => `<button type="button" class="btn btn-sm ${m.id === 'ok' ? 'btn-k' : 'btn-o'}" data-m="${m.id}">${esc(m.label)}</button>`).join('');
function renderSrc() {
  $('#srcLabel').textContent = mutant.from ? 'prix.js  (bug injecté)' : 'prix.js';
  $('#srcCode').innerHTML = srcOf(mutant).split('\n').map((l, i) => `<span class="ln${mutant.line === i ? ' bug' : ''}">${hl(l)}</span>`).join('\n');
}
function renderList(results) {
  $('#tlist').innerHTML = tests().map((t, i) => {
    const r = results?.[i];
    const st = !r ? 'idle' : r === 'run' ? 'run' : r.ok ? 'pass' : 'fail';
    return `<li class="${st}${t === EXTRA ? ' added' : ''}"><span class="ic" aria-hidden="true"></span><div><b>${esc(t.name)}</b><code>${hl(t.code)}</code>${r && r !== 'run' && !r.ok ? `<small>✗ ${esc(r.msg)}</small>` : ''}</div></li>`;
  }).join('');
}
async function runAll() {
  if (running) return;
  running = true; $('#runAll').disabled = true;
  const src = srcOf(mutant), list = tests(), results = [];
  const t0 = performance.now();
  for (let i = 0; i < list.length; i++) {
    results[i] = 'run'; renderList(results);
    await PO.sleep(260);
    results[i] = runTest(src, 'prixFinal', list[i].code); renderList(results);
  }
  const ms = Math.max(1, Math.round((performance.now() - t0) / 40));
  const fail = results.filter((r) => !r.ok).length, pass = results.length - fail;
  $('#tsum').innerHTML = `<b class="${fail ? 'ko' : 'ok'}">${pass} réussi${pass > 1 ? 's' : ''}</b>${fail ? `, <b class="ko">${fail} échoué${fail > 1 ? 's' : ''}</b>` : ''} · ${results.length} tests en ${ms} ms`;
  $('#tsum').className = 'tsum ' + (fail ? 'ko' : 'ok');
  lastRun = { mutant: mutant.id, fail };
  let txt;
  if (mutant.id === 'ok') txt = fail ? 'Des tests échouent sur du code correct : c\'est le test qui est faux.' : '<b>Tout est vert.</b> Maintenant, injectez un bug avec les boutons du haut et relancez.';
  else if (fail) txt = `<b>Bug attrapé !</b> ${fail} test${fail > 1 ? 's' : ''} passe${fail > 1 ? 'nt' : ''} au rouge et indique${fail > 1 ? 'nt' : ''} exactement où regarder. Sans tests, ce bug serait parti en production.`;
  else txt = '<b>Le bug passe inaperçu !</b> Tous les tests restent verts : aucun ne vérifie l\'arrondi. C\'est le principe du <b>test de mutation</b> : un bug qui survit révèle un test manquant.';
  $('#runT').innerHTML = txt;
  $('#addTest').hidden = !(mutant.id === 'arrondi' && !fail && !withExtra);
  running = false; $('#runAll').disabled = false;
}
$('#mutants').addEventListener('click', (e) => {
  const b = e.target.closest('[data-m]'); if (!b || running) return;
  mutant = MUTANTS.find((m) => m.id === b.dataset.m);
  $$('#mutants button').forEach((x) => { x.classList.toggle('btn-k', x === b); x.classList.toggle('btn-o', x !== b); });
  renderSrc(); renderList(null);
  $('#tsum').textContent = 'Code modifié : relancez les tests.'; $('#tsum').className = 'tsum';
  $('#addTest').hidden = true;
  $('#runT').innerHTML = mutant.from ? `Bug injecté à la ligne ${mutant.line + 1}. Les tests vont-ils le voir ?` : 'Code d\'origine rétabli.';
});
$('#runAll').addEventListener('click', runAll);
$('#addTest').addEventListener('click', () => {
  withExtra = true; $('#addTest').hidden = true; renderList(null);
  $('#runT').innerHTML = 'Test ajouté : <code>prixFinal(9.99, 3)</code> doit valoir 40,86 €. Relancez les tests.';
});
renderSrc(); renderList(null);

/* =====================================================================
   2. TDD
   ===================================================================== */
const T1 = `test('76000 est valide', () => {
  expect(estCodePostal('76000')).toBe(true);
});`;
const T2 = `test('7600 est trop court', () => {
  expect(estCodePostal('7600')).toBe(false);
});`;
const T3 = `test('des lettres sont refusées', () => {
  expect(estCodePostal('ABCDE')).toBe(false);
});`;
const TDD = [
  { ph: 'red', tests: [T1], code: '// rien encore', text: 'On écrit d\'abord le test : « 76000 est un code postal valide ». La fonction n\'existe pas : le test échoue. <b>Rouge</b>, et c\'est normal.' },
  { ph: 'green', tests: [T1], code: `function estCodePostal(cp) {
  return true;
}`, text: 'Le <b>minimum</b> pour passer au vert : renvoyer true. Ça a l\'air bête, mais c\'est voulu : on n\'écrit pas de code qu\'aucun test ne demande.' },
  { ph: 'red', tests: [T1, T2], code: `function estCodePostal(cp) {
  return true;
}`, text: 'Nouveau test : « 7600 » (4 chiffres) doit être refusé. Notre code naïf échoue : <b>rouge</b>. Le test nous force à aller plus loin.' },
  { ph: 'green', tests: [T1, T2], code: `function estCodePostal(cp) {
  return cp.length === 5;
}`, text: 'On vérifie la longueur : 5 caractères. Les deux tests passent : <b>vert</b>.' },
  { ph: 'red', tests: [T1, T2, T3], code: `function estCodePostal(cp) {
  return cp.length === 5;
}`, text: 'Et « ABCDE » ? 5 caractères, mais pas des chiffres. Nouveau test, <b>rouge</b> : on a trouvé un cas oublié avant même d\'écrire le code.' },
  { ph: 'green', tests: [T1, T2, T3], code: `function estCodePostal(cp) {
  return /^\\d{5}$/.test(cp);
}`, text: 'Une expression régulière : exactement 5 chiffres. Tous les tests passent : <b>vert</b>.' },
  { ph: 'refactor', tests: [T1, T2, T3], code: `// Code postal français : exactement 5 chiffres
const FORMAT_CODE_POSTAL = /^\\d{5}$/;

function estCodePostal(codePostal) {
  return FORMAT_CODE_POSTAL.test(codePostal);
}`, text: '<b>Refactor</b> : on nomme mieux et on sort la règle dans une constante. Les tests restent verts : on peut améliorer le code sans peur. Puis le cycle recommence pour la règle suivante.' },
];
let tddI = 0;
function renderTdd() {
  const s = TDD[tddI];
  const results = s.tests.map((t) => runTest(s.code, 'estCodePostal', t.replace(/^test\('[^']*', \(\) => \{\n|\n\}\);$/g, '')));
  const allOk = results.every((r) => r.ok);
  $('#tddTests').innerHTML = s.tests.map((t, i) => `<span class="blk${i === s.tests.length - 1 && TDD[tddI - 1]?.tests.length !== s.tests.length ? ' new' : ''}">${hl(t)}</span>`).join('\n\n');
  $('#tddCode').innerHTML = hl(s.code);
  $('#tddRes').innerHTML = results.map((r, i) => `<li class="${r.ok ? 'pass' : 'fail'}"><span class="ic" aria-hidden="true"></span><div><b>${esc(s.tests[i].match(/test\('([^']*)'/)[1])}</b>${r.ok ? '' : `<small>✗ ${esc(r.msg)}</small>`}</div></li>`).join('');
  $$('#cycle span').forEach((x) => x.classList.toggle('on', x.dataset.ph === s.ph));
  $('#cycle').dataset.ph = s.ph;
  $('#tddN').textContent = tddI + 1;
  $('#tddT').innerHTML = s.text + (s.ph === 'red' && allOk ? ' (attention : tout passe, le test ne sert à rien !)' : '');
  $('#tddPrev').disabled = tddI === 0;
  $('#tddNext').disabled = tddI === TDD.length - 1;
}
$('#tddPrev').addEventListener('click', () => { if (tddI > 0) { tddI--; renderTdd(); } });
$('#tddNext').addEventListener('click', () => { if (tddI < TDD.length - 1) { tddI++; renderTdd(); } });
renderTdd();

/* =====================================================================
   3. COUVERTURE
   Chaque ligne : texte affiché + version instrumentée (__l = ligne exécutée, __b = branche prise).
   ===================================================================== */
const COV = [
  { s: 'function fraisDePort(poids, pays) {', i: 'function fraisDePort(poids, pays) {' },
  { s: '  if (poids <= 0) {', i: '__l(1); if (__b(0, poids <= 0)) {', br: 0 },
  { s: '    throw new Error(\'Poids invalide\');', i: '__l(2); throw new Error(\'Poids invalide\');' },
  { s: '  }', i: '}' },
  { s: '  let frais = 4.9;', i: '__l(4); let frais = 4.9;' },
  { s: '  if (poids > 5) {', i: '__l(5); if (__b(1, poids > 5)) {', br: 1 },
  { s: '    frais += 3;', i: '__l(6); frais += 3;' },
  { s: '  }', i: '}' },
  { s: '  if (pays !== \'FR\') {', i: '__l(8); if (__b(2, pays !== \'FR\')) {', br: 2 },
  { s: '    frais *= 2;', i: '__l(9); frais *= 2;' },
  { s: '  }', i: '}' },
  { s: '  if (poids > 30) {', i: '__l(11); if (__b(3, poids > 30)) {', br: 3 },
  { s: '    return null; // transporteur spécial', i: '__l(12); return null;' },
  { s: '  }', i: '}' },
  { s: '  return frais;', i: '__l(14); return frais;' },
  { s: '}', i: '}' },
];
const STMT = COV.map((l, i) => (/__l\(/.test(l.i) ? i : -1)).filter((i) => i >= 0);
const COV_TESTS = [
  { name: 'colis léger en France', call: [2, 'FR'], exp: 4.9, on: true },
  { name: 'colis lourd (8 kg)', call: [8, 'FR'], exp: 7.9, on: false },
  { name: 'envoi en Belgique', call: [2, 'BE'], exp: 9.8, on: false },
  { name: 'poids nul refusé', call: [0, 'FR'], exp: 'erreur', on: false },
  { name: 'colis de 40 kg', call: [40, 'FR'], exp: null, on: false },
];
const fmt = (v) => (v === null ? 'null' : typeof v === 'string' ? v : String(v).replace('.', ','));
function renderCov() {
  const hits = new Array(COV.length).fill(0), br = [0, 1, 2, 3].map(() => ({ t: false, f: false }));
  const fn = new Function('__l', '__b', `${COV.map((l) => l.i).join('\n')}\nreturn fraisDePort;`)(
    (i) => { hits[i]++; },
    (k, c) => { br[k][c ? 't' : 'f'] = true; return c; },
  );
  const out = COV_TESTS.map((t) => {
    if (!t.on) return null;
    let got; try { got = fn(...t.call); } catch { got = 'erreur'; }
    return { got, ok: got === t.exp };
  });
  $('#covList').innerHTML = COV_TESTS.map((t, i) => `<li><label><input type="checkbox" data-c="${i}" ${t.on ? 'checked' : ''}> ${esc(t.name)}</label><code>fraisDePort(${t.call.map(show).join(', ')}) → ${fmt(t.exp)}</code>${out[i] ? `<span class="${out[i].ok ? 'ok' : 'ko'}">${out[i].ok ? '✓' : '✗'}</span>` : ''}</li>`).join('');
  $('#covCode').innerHTML = COV.map((l, i) => {
    const isStmt = STMT.includes(i);
    let cls = '';
    if (isStmt) cls = hits[i] ? 'hit' : 'miss';
    if (l.br !== undefined && hits[i] && !(br[l.br].t && br[l.br].f)) cls = 'part';
    const g = isStmt ? (hits[i] ? `${hits[i]}×` : '0') : '';
    return `<span class="ln ${cls}"><span class="g">${g}</span>${hl(l.s)}</span>`;
  }).join('\n');
  const lp = Math.round(100 * STMT.filter((i) => hits[i]).length / STMT.length);
  const bp = Math.round(100 * br.reduce((a, b) => a + b.t + b.f, 0) / (br.length * 2));
  $('#covL').textContent = lp + ' %'; $('#covLg').style.width = lp + '%';
  $('#covB').textContent = bp + ' %'; $('#covBg').style.width = bp + '%';
  const missing = br.map((b, k) => (!b.t ? COV.find((l) => l.br === k).s.trim() : null)).filter(Boolean);
  $('#covT').innerHTML = lp === 100 && bp === 100
    ? '<b>100 % !</b> Chaque ligne et chaque branche a été exécutée. Attention : ça ne prouve pas l\'absence de bug, seulement que rien n\'a été oublié <b>sans test</b>.'
    : lp === 100
      ? `Toutes les lignes sont couvertes, mais pas toutes les branches (en jaune : un « if » testé dans un seul sens).`
      : `Lignes en rouge : jamais exécutées. Il manque un test qui passe par ${missing.length ? `<code>${esc(missing[0])}</code>` : 'ces lignes'}.`;
}
$('#covList').addEventListener('change', (e) => { const c = e.target.closest('[data-c]'); if (c) { COV_TESTS[+c.dataset.c].on = c.checked; renderCov(); } });
renderCov();

/* =====================================================================
   4. PYRAMIDE
   ===================================================================== */
const LEVELS = {
  unit: { t: 'Tests unitaires', n: 'Des centaines', d: 'quelques millisecondes chacun', what: 'Une seule fonction, isolée du reste : prixFinal, estCodePostal…', catch: 'Erreurs de calcul, cas limites, oublis de validation.', ex: 'expect(prixFinal(25, 2)).toBe(60);', tool: 'Jest, Vitest, JUnit, PHPUnit' },
  int: { t: 'Tests d\'intégration', n: 'Des dizaines', d: 'quelques centaines de millisecondes', what: 'Plusieurs morceaux ensemble : l\'API et la vraie base de données, par exemple.', catch: 'Requête SQL fausse, mauvais format JSON entre deux services, configuration.', ex: `const res = await api.post('/commandes', panier);
expect(res.status).toBe(201);`, tool: 'Supertest, Testcontainers, Spring Test' },
  e2e: { t: 'Tests de bout en bout', n: 'Une poignée', d: 'plusieurs secondes chacun', what: 'Un vrai navigateur pilote le site comme un client : il clique, remplit, valide.', catch: 'Parcours cassé : bouton qui ne répond plus, page blanche, paiement bloqué.', ex: `await page.click('text=Ajouter au panier');
await expect(page.locator('.panier')).toHaveText('1');`, tool: 'Playwright, Cypress, Selenium' },
};
function renderPyr(k) {
  const L = LEVELS[k];
  $$('#pyramid button').forEach((b) => b.classList.toggle('on', b.dataset.l === k));
  $('#pyrInfo').innerHTML = `<h3 class="s">${L.t}</h3>
    <div class="pyrM"><div><span>Combien ?</span><b>${L.n}</b></div><div><span>Durée</span><b>${L.d}</b></div></div>
    <p><b>Ce qu'on teste :</b> ${L.what}</p><p><b>Ce que ça attrape :</b> ${L.catch}</p>
    <pre class="code">${hl(L.ex)}</pre><p class="muted">Outils : ${L.tool}</p>`;
}
$('#pyramid').addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (b) renderPyr(b.dataset.l); });
renderPyr('unit');
})();
