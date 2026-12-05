/**
 * Page : ORM
 * Un mini-ORM écrit pour la démo : il génère des requêtes SQL paramétrées à partir
 * d'appels de type db.vin.findMany({ where, orderBy, take, include }) et les applique
 * à des tables en mémoire.
 * 1. Constructeur de requêtes et opérations CRUD.
 * 2. Le problème des N + 1 requêtes.
 * 3. Migrations de schéma.
 */
(function () {
  'use strict';

PO.shell('orm');
const {$, $$, esc} = PO;

/* =====================================================================
   DONNÉES (tables en mémoire)
   ===================================================================== */
const DB = {
  producteurs: [
    { id: 1, nom: 'Domaine Leroux', region: 'Bourgogne' },
    { id: 2, nom: 'Château Mercier', region: 'Bordeaux' },
    { id: 3, nom: 'Maison Duval', region: 'Alsace' },
    { id: 4, nom: 'Clos des Fées', region: 'Loire' },
  ],
  vins: [
    { id: 1, nom: 'Pinot noir', couleur: 'Rouge', annee: 2021, prix: 18.5, producteur_id: 1 },
    { id: 2, nom: 'Chardonnay', couleur: 'Blanc', annee: 2022, prix: 14, producteur_id: 1 },
    { id: 3, nom: 'Merlot', couleur: 'Rouge', annee: 2019, prix: 22, producteur_id: 2 },
    { id: 4, nom: 'Sauternes', couleur: 'Blanc', annee: 2018, prix: 35, producteur_id: 2 },
    { id: 5, nom: 'Riesling', couleur: 'Blanc', annee: 2023, prix: 11.9, producteur_id: 3 },
    { id: 6, nom: 'Gewurztraminer', couleur: 'Blanc', annee: 2022, prix: 13.5, producteur_id: 3 },
    { id: 7, nom: 'Chenin', couleur: 'Blanc', annee: 2021, prix: 9.8, producteur_id: 4 },
    { id: 8, nom: 'Cabernet franc', couleur: 'Rouge', annee: 2020, prix: 12.4, producteur_id: 4 },
  ],
};
const NEW_WINES = [
  { nom: 'Crémant', couleur: 'Blanc', annee: 2022, prix: 16, producteur_id: 3 },
  { nom: 'Rosé de Loire', couleur: 'Rosé', annee: 2023, prix: 8.5, producteur_id: 4 },
  { nom: 'Pomerol', couleur: 'Rouge', annee: 2017, prix: 48, producteur_id: 2 },
];
let nextId = 9, newIdx = 0, selected = null, lastHit = new Set();

/* coloration minimale */
const K = (s) => `<span class="k">${s}</span>`, S = (s) => `<span class="s">${s}</span>`, N = (s) => `<span class="n">${s}</span>`, F = (s) => `<span class="f">${s}</span>`, C = (s) => `<span class="c">${s}</span>`;
const lit = (v) => (typeof v === 'string' ? S(`'${esc(v)}'`) : N(v));
const SQLK = (s) => `<span class="k">${s}</span>`;

/* =====================================================================
   MINI-ORM
   ===================================================================== */
const OPS = { lt: ['<', (a, b) => a < b], gt: ['>', (a, b) => a > b], equals: ['=', (a, b) => a === b] };

const orm = {
  /** db.vin.findMany(options) -> { code, sql, params, rows } */
  findMany({ where, orderBy, take, include }) {
    const params = [];
    const alias = include ? 'v.' : '';
    let sql = include
      ? `${SQLK('SELECT')} v.*, p.nom ${SQLK('AS')} producteur\n${SQLK('FROM')} vins v\n${SQLK('JOIN')} producteurs p ${SQLK('ON')} p.id = v.producteur_id`
      : `${SQLK('SELECT')} * ${SQLK('FROM')} vins`;
    let rows = DB.vins.slice();
    if (where) {
      const [f, op, v] = where;
      sql += `\n${SQLK('WHERE')} ${alias}${f} ${OPS[op][0]} ?`; params.push(v);
      rows = rows.filter((r) => OPS[op][1](r[f], v));
    }
    if (orderBy) {
      const [f, dir] = orderBy;
      sql += `\n${SQLK('ORDER BY')} ${alias}${f} ${SQLK(dir.toUpperCase())}`;
      rows.sort((a, b) => (a[f] > b[f] ? 1 : a[f] < b[f] ? -1 : 0) * (dir === 'asc' ? 1 : -1));
    }
    if (take) { sql += `\n${SQLK('LIMIT')} ?`; params.push(take); rows = rows.slice(0, take); }
    if (include) rows = rows.map((r) => ({ ...r, producteur: DB.producteurs.find((p) => p.id === r.producteur_id)?.nom }));

    const opts = [];
    if (where) opts.push(`  where: { ${where[0]}: ${where[1] === 'equals' ? lit(where[2]) : `{ ${where[1]}: ${lit(where[2])} }`} },`);
    if (orderBy) opts.push(`  orderBy: { ${orderBy[0]}: ${S(`'${orderBy[1]}'`)} },`);
    if (take) opts.push(`  take: ${N(take)},`);
    if (include) opts.push(`  include: { producteur: ${K('true')} },`);
    const code = `${K('const')} vins = ${K('await')} db.vin.${F('findMany')}(${opts.length ? `{\n${opts.join('\n')}\n}` : ''});`;
    return { code, sql: sql + ';', params, rows };
  },
  create(data) {
    const row = { id: nextId++, ...data };
    DB.vins.push(row);
    const keys = Object.keys(data);
    return {
      code: `${K('await')} db.vin.${F('create')}({\n  data: { ${keys.map((k) => `${k}: ${lit(data[k])}`).join(', ')} },\n});`,
      sql: `${SQLK('INSERT INTO')} vins (${keys.join(', ')})\n${SQLK('VALUES')} (${keys.map(() => '?').join(', ')});`,
      params: keys.map((k) => data[k]), row,
    };
  },
  update(id, data) {
    const row = DB.vins.find((r) => r.id === id); Object.assign(row, data);
    const keys = Object.keys(data);
    return {
      code: `${K('await')} db.vin.${F('update')}({\n  where: { id: ${N(id)} },\n  data: { ${keys.map((k) => `${k}: ${lit(data[k])}`).join(', ')} },\n});`,
      sql: `${SQLK('UPDATE')} vins ${SQLK('SET')} ${keys.map((k) => `${k} = ?`).join(', ')}\n${SQLK('WHERE')} id = ?;`,
      params: [...keys.map((k) => data[k]), id], row,
    };
  },
  delete(id) {
    DB.vins = DB.vins.filter((r) => r.id !== id);
    return { code: `${K('await')} db.vin.${F('delete')}({ where: { id: ${N(id)} } });`, sql: `${SQLK('DELETE FROM')} vins ${SQLK('WHERE')} id = ?;`, params: [id] };
  },
};

/* =====================================================================
   1. CONSTRUCTEUR DE REQUÊTES
   ===================================================================== */
const fmtP = (v) => (typeof v === 'string' ? `'${esc(v)}'` : String(v));
function show(q, caption) {
  $('#ormCode').innerHTML = q.code;
  $('#ormSql').innerHTML = q.sql + (q.params.length ? `\n${C(`-- paramètres : [${q.params.map(fmtP).join(', ')}]`)}` : '');
  if (caption) { $('#oN').textContent = caption[0]; $('#oT').innerHTML = caption[1]; }
}
function readBuilder() {
  const f = $('#fField').value, op = $('#fOp').value;
  let v = $('#fVal').value.trim();
  if (f && f !== 'couleur') v = Number(v.replace(',', '.'));
  if (f === 'couleur') { $('#fOp').value = 'equals'; v = v ? v.charAt(0).toUpperCase() + v.slice(1).toLowerCase() : 'Rouge'; }
  const valid = f && (f === 'couleur' || Number.isFinite(v));
  return {
    where: valid ? [f, f === 'couleur' ? 'equals' : op, v] : null,
    orderBy: $('#oField').value ? [$('#oField').value, $('#oDir').value] : null,
    take: +$('#take').value || null,
    include: $('#inc').checked,
  };
}
function renderTables() {
  const inc = $('#inc').checked;
  const cols = ['id', 'nom', 'couleur', 'annee', 'prix', 'producteur_id'];
  $('#tVins').innerHTML = `<thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>` +
    DB.vins.map((r) => `<tr data-id="${r.id}" tabindex="0" class="${lastHit.has(r.id) ? 'hit' : ''} ${selected === r.id ? 'sel' : ''}">${cols.map((c) => `<td>${esc(String(r[c]))}</td>`).join('')}</tr>`).join('') + '</tbody>';
  const usedP = inc ? new Set(DB.vins.filter((r) => lastHit.has(r.id)).map((r) => r.producteur_id)) : new Set();
  $('#tProd').innerHTML = '<thead><tr><th>id</th><th>nom</th><th>region</th></tr></thead><tbody>' +
    DB.producteurs.map((p) => `<tr class="${usedP.has(p.id) ? 'hit' : ''}"><td>${p.id}</td><td>${esc(p.nom)}</td><td>${esc(p.region)}</td></tr>`).join('') + '</tbody>';
  $('#mUpdate').disabled = $('#mDelete').disabled = selected == null;
}
function preview() { const q = orm.findMany(readBuilder()); show(q); }
function runQuery() {
  const opts = readBuilder();
  const q = orm.findMany(opts);
  lastHit = new Set(q.rows.map((r) => r.id));
  show(q, ['✓', `${q.rows.length} ligne${q.rows.length > 1 ? 's' : ''} renvoyée${q.rows.length > 1 ? 's' : ''}, surlignée${q.rows.length > 1 ? 's' : ''} dans la table.${opts.include ? ' Avec <b>include</b>, l\'ORM ajoute une <b>jointure</b> pour récupérer le producteur dans la même requête.' : ''} Les valeurs passent en <b>paramètres</b> (<span class="mono">?</span>) : pas d'injection SQL possible.`]);
  renderTables();
}
$$('#qb select, #qb input').forEach((el) => el.addEventListener('input', preview));
$('#runQ').addEventListener('click', runQuery);
$('#tVins').addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-id]'); if (!tr) return;
  selected = +tr.dataset.id === selected ? null : +tr.dataset.id; renderTables();
  if (selected) { $('#oN').textContent = '👆'; $('#oT').innerHTML = `Vin n°${selected} sélectionné : modifiez son prix ou supprimez-le.`; }
});
$('#tVins').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('tr[data-id]')) e.target.click(); });
$('#mCreate').addEventListener('click', () => {
  const data = NEW_WINES[newIdx++ % NEW_WINES.length];
  const q = orm.create(data);
  lastHit = new Set([q.row.id]); selected = null; renderTables();
  show(q, ['➕', `<b>INSERT</b> : la base attribue l'identifiant ${q.row.id} automatiquement. Dans le code, on n'a manipulé qu'un objet.`]);
});
$('#mUpdate').addEventListener('click', () => {
  const row = DB.vins.find((r) => r.id === selected); if (!row) return;
  const q = orm.update(selected, { prix: Math.round((row.prix + 1) * 100) / 100 });
  lastHit = new Set([selected]); renderTables();
  show(q, ['✏️', `<b>UPDATE</b> avec un <b>WHERE id = ?</b>. Sans ce WHERE, c'est toute la table qui changerait de prix : l'ORM évite ce genre d'accident.`]);
});
$('#mDelete').addEventListener('click', () => {
  const id = selected; if (id == null) return;
  const q = orm.delete(id); selected = null; lastHit = new Set(); renderTables();
  show(q, ['🗑️', `<b>DELETE</b> du vin n°${id}. En production, on préfère souvent une suppression « logique » (une colonne supprime_le) pour garder l'historique.`]);
});
preview(); renderTables();

/* =====================================================================
   2. N + 1
   ===================================================================== */
const MS = 4;   // coût moyen d'un aller-retour vers la base (ordre de grandeur)
const N1 = {
  naive: `${K('const')} producteurs = ${K('await')} db.producteur.${F('findMany')}();\n\n${K('for')} (${K('const')} p ${K('of')} producteurs) {\n  ${C('// une requête de plus à chaque tour de boucle !')}\n  p.vins = ${K('await')} db.vin.${F('findMany')}({\n    where: { producteur_id: p.id },\n  });\n}`,
  include: `${K('const')} producteurs = ${K('await')} db.producteur.${F('findMany')}({\n  include: { vins: ${K('true')} },   ${C('// tout en une fois')}\n});`,
};
let n1Tok = 0;
function n1Show(mode) { $('#n1Code').innerHTML = N1[mode]; $$('[data-n1]').forEach((b) => b.className = 'btn btn-sm ' + (b.dataset.n1 === mode ? 'btn-y' : 'btn-o')); }
async function n1Run(mode) {
  const tok = ++n1Tok, n = +$('#nProd').value;
  n1Show(mode);
  const logEl = $('#qLog'); logEl.innerHTML = '';
  let count = 0, ms = 0;
  const push = (sql) => {
    count++; ms += MS;
    $('#qCount').textContent = count; $('#qMs').textContent = ms;
    if (logEl.children.length < 60) logEl.insertAdjacentHTML('beforeend', `<div><em>${count}</em>${sql}</div>`);
    else if (logEl.children.length === 60) logEl.insertAdjacentHTML('beforeend', '<div class="more">… (la suite défile trop vite pour être affichée)</div>');
    logEl.scrollTop = logEl.scrollHeight;
  };
  if (mode === 'include') {
    push(`${SQLK('SELECT')} * ${SQLK('FROM')} producteurs;`);
    await PO.sleep(250);
    push(`${SQLK('SELECT')} * ${SQLK('FROM')} vins ${SQLK('WHERE')} producteur_id ${SQLK('IN')} (1, 2, 3, …, ${n});`);
    $('#n1T').innerHTML = `<b>2 requêtes</b> au lieu de ${n + 1}, quel que soit le nombre de producteurs : environ ${2 * MS} ms. Même résultat, ${Math.round((n + 1) / 2)} fois moins d'allers-retours.`;
    return;
  }
  push(`${SQLK('SELECT')} * ${SQLK('FROM')} producteurs;`);
  const delay = Math.max(4, 1200 / n);
  for (let i = 1; i <= n; i++) {
    if (tok !== n1Tok) return;
    push(`${SQLK('SELECT')} * ${SQLK('FROM')} vins ${SQLK('WHERE')} producteur_id = ${N(i)};`);
    if (i % Math.ceil(n / 60) === 0) await PO.sleep(delay * Math.ceil(n / 60));
  }
  $('#n1T').innerHTML = `<b>${n + 1} requêtes</b> (1 + ${n}) et environ ${(n + 1) * MS} ms rien que pour les allers-retours. Le code avait l'air innocent : c'est le piège classique des ORM.`;
}
$$('[data-n1]').forEach((b) => b.addEventListener('click', () => n1Run(b.dataset.n1)));
$('#nProd').addEventListener('input', () => { $('#nProdV').textContent = $('#nProd').value; });
n1Show('naive');

/* =====================================================================
   3. MIGRATIONS
   ===================================================================== */
const BASE_COLS = [['id', 'INTEGER', 'clé primaire'], ['nom', 'TEXT', ''], ['couleur', 'TEXT', ''], ['annee', 'INTEGER', ''], ['prix', 'REAL', ''], ['producteur_id', 'INTEGER', 'clé étrangère']];
const MIGS = [
  { name: '002_ajout_note', add: [['note', 'INTEGER', 'nouveau']], model: `  note      ${F('Int')}?     ${C('// sur 5, facultative')}`,
    sql: `${SQLK('ALTER TABLE')} vins\n  ${SQLK('ADD COLUMN')} note ${SQLK('INTEGER')};`,
    text: 'On ajoute <b>note</b> au modèle. L\'ORM compare le modèle et la base, et génère un <b>ALTER TABLE</b>. Les lignes existantes ont une note vide.' },
  { name: '003_stock_par_defaut', add: [['stock', 'INTEGER', 'défaut 0']], model: `  stock     ${F('Int')}      @default(${N(0)})`,
    sql: `${SQLK('ALTER TABLE')} vins\n  ${SQLK('ADD COLUMN')} stock ${SQLK('INTEGER NOT NULL DEFAULT')} ${N(0)};`,
    text: 'Un champ <b>obligatoire</b> sur une table déjà remplie ? Il faut une valeur par défaut, sinon la migration échoue. L\'ORM l\'a prévu.' },
  { name: '004_index_prix', index: true, model: `\n  @@index([prix])   ${C('// recherches par prix plus rapides')}`,
    sql: `${SQLK('CREATE INDEX')} vins_prix_idx\n  ${SQLK('ON')} vins (prix);`,
    text: 'Un <b>index</b> sur le prix : comme l\'index d\'un livre, il évite de parcourir toute la table à chaque recherche par prix.' },
];
let mv = 0;
function renderMig() {
  const applied = MIGS.slice(0, mv);
  const extra = applied.filter((m) => !m.index).map((m) => m.model).join('\n');
  const idx = applied.find((m) => m.index);
  $('#migModel').innerHTML = `${K('model')} ${F('Vin')} {\n  id        ${F('Int')}      @id @default(autoincrement())\n  nom       ${F('String')}\n  couleur   ${F('String')}\n  annee     ${F('Int')}\n  prix      ${F('Float')}\n  producteur ${F('Producteur')} @relation(…)${extra ? '\n' + extra : ''}${idx ? idx.model : ''}\n}`;
  $('#migSql').innerHTML = mv ? `${C(`-- migrations/${MIGS[mv - 1].name}.sql`)}\n${MIGS[mv - 1].sql}` : `${C('-- migrations/001_init.sql')}\n${SQLK('CREATE TABLE')} vins ( … );`;
  const cols = [...BASE_COLS, ...applied.flatMap((m) => m.add || [])];
  $('#migCols').innerHTML = cols.map(([n, t, note], i) => `<div class="col ${i >= BASE_COLS.length && i === cols.length - 1 && !MIGS[mv - 1]?.index ? 'new' : ''}"><b>${n}</b><span>${t}</span>${note ? `<small>${note}</small>` : ''}</div>`).join('') +
    (idx ? '<div class="col idx"><b>⚡ index</b><span>prix</span></div>' : '');
  $('#migHist').innerHTML = ['001_init', ...applied.map((m) => m.name)].map((n) => `<li>✓ ${n}</li>`).join('');
  $('#migV').textContent = 'Version ' + (mv + 1);
  $('#migNext').disabled = mv >= MIGS.length;
  $('#migT').innerHTML = mv ? MIGS[mv - 1].text + (mv === MIGS.length ? ' Toutes les migrations sont appliquées : chaque poste et chaque serveur a exactement la même base.' : '') : 'La base est en version 1. Appliquez les migrations une par une.';
}
$('#migNext').addEventListener('click', () => { if (mv < MIGS.length) { mv++; renderMig(); } });
$('#migReset').addEventListener('click', () => { mv = 0; renderMig(); });
renderMig();
})();
