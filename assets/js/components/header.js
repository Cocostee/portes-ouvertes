/**
 * Header
 * En-tête collant : logo, position dans le parcours (« 05 Base de données / 15 »),
 * flèches précédent / suivant et bouton qui ouvre le MegaMenu.
 *
 * PO.ui.Header.render(nav) -> HTMLElement   (nav : voir PO.navigation dans app.js)
 */
(function (PO) {
  'use strict';

  const arrow = (page, dir) => page
    ? `<a href="${PO.url(page.href)}" title="${dir} : ${page.label}" aria-label="${dir} : ${page.label}">${dir === 'Précédent' ? '←' : '→'}</a>`
    : '<span></span>';

  function render({ current, prev, next, total }) {
    const el = document.createElement('header');
    el.className = 'top';
    el.innerHTML = `<div class="wrap">
      <a class="logo" href="${PO.url('index.html')}" aria-label="Accueil"><b>CESI</b><span>Portes ouvertes<small>Campus de Rouen</small></span></a>
      <div class="here">${current.n ? `<span class="n">${current.n}</span>` : ''}<span class="lbl">${current.label}</span><span class="of">${current.n ? ' / ' + total : ''}</span></div>
      <span class="sp"></span>
      <nav class="pn" aria-label="Démo précédente et suivante">${arrow(prev, 'Précédent')}${arrow(next, 'Suivant')}</nav>
      <button type="button" class="menubtn" aria-expanded="false" aria-controls="mega"><i></i><span>Toutes les démos</span></button>
    </div>`;
    return el;
  }

  PO.ui = PO.ui || {};
  PO.ui.Header = { render };
})(window.PO);
