/**
 * Améliorations progressives appliquées à toutes les pages
 *  - hscroll : sur petit écran, les grands schémas défilent horizontalement
 *    plutôt que d'afficher des textes minuscules ;
 *  - reveal  : les éléments .reveal apparaissent au défilement.
 */
(function (PO) {
  'use strict';

  const WIDE_SVG = 'svg.flow:not(#heroFlow), svg.k8s, svg.uml, svg.mcd, svg.sc:not(.bd)';

  PO.enhance = {
    hscroll(root = document) {
      PO.$$(WIDE_SVG, root).forEach((svg) => {
        const w = document.createElement('div');
        w.className = 'hscroll';
        svg.parentNode.insertBefore(w, svg);
        w.appendChild(svg);
      });
    },

    reveal(root = document) {
      const els = PO.$$('.reveal', root);
      if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
      const io = new IntersectionObserver((entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: 0.12 });
      els.forEach((el) => io.observe(el));
    },
  };
})(window.PO);
