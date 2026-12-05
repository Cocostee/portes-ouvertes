/**
 * Noyau PO (« Portes Ouvertes »)
 * Espace de noms global unique, utilitaires DOM et gestion du temps des animations.
 *
 * Pourquoi un espace de noms et pas des modules ES ? Le site doit fonctionner en
 * ouvrant simplement index.html (protocole file://), où les navigateurs bloquent
 * les <script type="module">. Chaque fichier enrichit donc window.PO dans une IIFE.
 */
(function (global) {
  'use strict';

  const reduce = global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PO = global.PO = {
    /** Multiplicateur de vitesse des animations (×0,5, ×1, ×2), réglé par SpeedControl. */
    speed: 1,
    /** true si l'utilisateur a demandé de réduire les animations. */
    reduce,
    /** Racine du site relative à la page courante (« . » ou « .. »), lue sur <body data-root>. */
    root: '.',
  };

  /** Sélecteurs courts. */
  PO.$ = (sel, root = document) => root.querySelector(sel);
  PO.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /** Échappe une chaîne pour l'insérer dans du HTML. */
  PO.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** Pause qui respecte la vitesse choisie et prefers-reduced-motion. */
  PO.sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms / PO.speed));

  /** Crée un élément SVG avec ses attributs, et l'ajoute à parent si fourni. */
  const NS = 'http://www.w3.org/2000/svg';
  PO.svgEl = function (tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  /** Construit une URL depuis la racine du site (fonctionne en file:// comme en http). */
  PO.url = (path) => (PO.root === '.' ? path : PO.root + '/' + path);
})(window);
