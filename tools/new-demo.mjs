#!/usr/bin/env node
/**
 * Génère le squelette d'une nouvelle démo à partir de templates/.
 *
 *   node tools/new-demo.mjs <slug> <id> "<Titre>" <Bac+N>
 *   ex. node tools/new-demo.mjs design-patterns patterns "Design patterns" Bac+3
 *
 * Crée pages/<slug>.html, assets/css/pages/<slug>.css et assets/js/pages/<slug>.js,
 * puis affiche la ligne à ajouter dans le registre (assets/js/data/pages.js).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [slug, id, titre, niveau = 'Bac+1'] = process.argv.slice(2);

if (!slug || !id || !titre || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  console.error('Usage : node tools/new-demo.mjs <slug-en-kebab-case> <id> "<Titre>" <Bac+N>');
  process.exit(1);
}

const targets = {
  'templates/page.html': `pages/${slug}.html`,
  'templates/page.css': `assets/css/pages/${slug}.css`,
  'templates/page.js': `assets/js/pages/${slug}.js`,
};
for (const out of Object.values(targets)) {
  if (existsSync(join(ROOT, out))) { console.error(`✗ ${out} existe déjà`); process.exit(1); }
}

const vars = { __SLUG__: slug, __ID__: id, __TITRE__: titre };
for (const [tpl, out] of Object.entries(targets)) {
  let s = readFileSync(join(ROOT, tpl), 'utf8');
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(k, v);
  writeFileSync(join(ROOT, out), s);
  console.log(`✓ ${out}`);
}

console.log(`
Étapes suivantes :
  1. Ajouter dans assets/js/data/pages.js, à sa place dans le parcours :
     {id:'${id}', href:'pages/${slug}.html', label:'${titre}', lv:'${niveau}', theme:'…', i:'✨',
       d:'…', tags:['…'], pitch:'…'},
     Le numéro, le héros, le menu et la carte de l'accueil en découlent automatiquement.
  2. Remplacer les __MARQUEURS__ restants dans la page.
  3. (Facultatif) Ajouter l'illustration de la carte dans assets/js/pages/home.js (VISUALS)
     et son animation dans assets/css/pages/home.css (.v-${id}).
  4. Lancer : node tools/check.mjs`);
