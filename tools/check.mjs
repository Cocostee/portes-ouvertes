#!/usr/bin/env node
/**
 * Vérification statique du site (zéro dépendance, Node >= 18).
 *
 *   node tools/check.mjs
 *
 * Contrôles :
 *   1. Chaque entrée du registre (assets/js/data/pages.js) pointe vers un fichier existant,
 *      dont le <body data-page> correspond à l'id.
 *   2. Chaque page HTML du dossier pages/ est déclarée dans le registre.
 *   3. Chaque page charge main.css, sa feuille pages/<slug>.css et son script pages/<slug>.js.
 *   4. Tous les liens locaux (href / src / @import) se résolvent.
 *   5. Aucun bloc <style> ni <script> inline (hors JSON-LD) : le code vit dans assets/.
 *   6. Les id HTML sont uniques dans chaque page.
 *   7. Les niveaux du parcours vont croissant (Bac+1 → Bac+5) et chaque démo a un héros relié au registre.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const fail = (file, msg) => errors.push(`${relative(ROOT, file) || file} : ${msg}`);

// --- Registre : exécuté dans un bac à sable, comme le ferait le navigateur ---
const sandbox = { window: { PO: {} } };
vm.runInNewContext(readFileSync(join(ROOT, 'assets/js/data/pages.js'), 'utf8'), sandbox);
const PAGES = sandbox.window.PO.PAGES;
if (!Array.isArray(PAGES) || !PAGES.length) {
  console.error('✗ Registre PO.PAGES introuvable ou vide');
  process.exit(1);
}

const isLocal = (u) => u && !/^(https?:|data:|mailto:|tel:|#|javascript:|\/\/)/i.test(u);
const stripQuery = (u) => u.split(/[?#]/)[0];

function checkHtml(file, entry) {
  const html = readFileSync(file, 'utf8');
  const dir = dirname(file);
  const slug = basename(file, '.html');
  const pageSlug = file.endsWith('index.html') && dirname(file) === ROOT ? 'home' : slug;

  // data-page
  const dp = html.match(/<body[^>]*\bdata-page="([^"]+)"/);
  if (!dp) fail(file, '<body data-page> manquant');
  else if (entry && dp[1] !== entry.id) fail(file, `data-page="${dp[1]}" ≠ id du registre "${entry.id}"`);

  // assets attendus
  for (const need of ['assets/css/main.css', `assets/css/pages/${pageSlug}.css`, `assets/js/pages/${pageSlug}.js`, 'assets/js/app.js']) {
    if (!html.includes(need)) fail(file, `ne charge pas ${need}`);
  }

  // liens locaux
  for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const u = stripQuery(m[1]);
    if (isLocal(u) && !existsSync(join(dir, u))) fail(file, `lien cassé → ${m[1]}`);
  }

  // pas de code inline
  if (/<style[\s>]/i.test(html)) fail(file, 'bloc <style> inline (déplacer dans assets/css/pages/)');
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>/gi)) {
    if (!/application\/ld\+json/.test(m[1])) fail(file, 'bloc <script> inline (déplacer dans assets/js/pages/)');
  }

  // id uniques
  const seen = new Map();
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  for (const [id, n] of seen) if (n > 1) fail(file, `id="${id}" présent ${n} fois`);
}

// 1. registre → fichiers
const ids = new Set();
for (const p of PAGES) {
  if (ids.has(p.id)) fail('assets/js/data/pages.js', `id dupliqué "${p.id}"`);
  ids.add(p.id);
  const file = join(ROOT, p.href);
  if (!existsSync(file)) { fail('assets/js/data/pages.js', `${p.id} → ${p.href} introuvable`); continue; }
  checkHtml(file, p);
}

// 2. fichiers → registre
const declared = new Set(PAGES.map((p) => p.href));
for (const f of readdirSync(join(ROOT, 'pages')).filter((f) => f.endsWith('.html'))) {
  if (!declared.has(`pages/${f}`)) fail(`pages/${f}`, 'page absente du registre');
}

// 4. @import CSS
function walkCss(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkCss(p);
    else if (e.name.endsWith('.css')) {
      for (const m of readFileSync(p, 'utf8').matchAll(/@import\s+(?:url\()?["']([^"']+)["']/g)) {
        if (isLocal(m[1]) && !existsSync(join(dirname(p), m[1]))) fail(p, `@import cassé → ${m[1]}`);
      }
    }
  }
}
walkCss(join(ROOT, 'assets/css'));

// 7. ordre des niveaux et héros relié au registre
let lastLv = 0;
for (const p of PAGES.filter((x) => x.lv)) {
  const lv = Number(p.lv.replace(/\D/g, ''));
  if (lv < lastLv) fail('assets/js/data/pages.js', `${p.id} (${p.lv}) placé après une démo de niveau Bac+${lastLv}`);
  lastLv = Math.max(lastLv, lv);
  for (const k of ['theme', 'pitch', 'cat']) if (!p[k]) fail('assets/js/data/pages.js', `${p.id} : champ « ${k} » manquant`);
}
for (const p of PAGES.filter((x) => x.n)) {
  const file = join(ROOT, p.href);
  if (existsSync(file) && !readFileSync(file, 'utf8').includes('data-slot="meta"')) fail(file, 'héros sans <span data-slot="meta"> (numéro et niveau doivent venir du registre)');
}

if (errors.length) {
  console.error(`✗ ${errors.length} problème(s) :\n  - ${errors.join('\n  - ')}`);
  process.exit(1);
}
console.log(`✓ ${PAGES.length} pages vérifiées : registre, assets, liens, code inline, id uniques.`);
