/**
 * Header
 * En-tête collant : logo, position dans le parcours (« 05 Base de données / 15 »),
 * flèches précédent / suivant et bouton qui ouvre le MegaMenu. En mode présentation,
 * la position est celle de la sélection et un badge permet de quitter le mode.
 *
 * PO.ui.Header.render(nav) -> HTMLElement   (nav : voir PO.navigation dans app.js)
 */
(function (PO) {
  'use strict';

  const arrow = (page, dir) => page
    ? `<a href="${PO.url(page.href)}" title="${dir} : ${page.label}" aria-label="${dir} : ${page.label}">${dir === 'Précédent' ? '←' : '→'}</a>`
    : '<span></span>';

  function render({ current, prev, next, total, pos, presentation }) {
    const el = document.createElement('header');
    el.className = 'top';
    el.innerHTML = `<div class="wrap">
      <a class="logo" href="${PO.url('index.html')}" aria-label="Accueil"><b>CESI</b><span>Portes ouvertes<small>Campus de Rouen</small></span></a>
      <div class="here">${pos ? `<span class="n">${String(pos).padStart(2, '0')}</span>` : ''}<span class="lbl">${current.label}</span><span class="of">${pos ? ' / ' + total : ''}</span></div>
      ${presentation ? '<button type="button" class="showbadge" title="Quitter le mode présentation"><i aria-hidden="true"></i>Présentation<span aria-hidden="true">×</span></button>' : ''}
      <span class="sp"></span>
      <nav class="pn" aria-label="Démo précédente et suivante">${arrow(prev, 'Précédent')}${arrow(next, 'Suivant')}</nav>
      <button type="button" class="menubtn" aria-expanded="false" aria-controls="mega"><i></i><span>Toutes les démos</span></button>
    </div>`;
    el.querySelector('.showbadge')?.addEventListener('click', () => { PO.presentation.setOn(false); location.reload(); });
    return el;
  }

  PO.ui = PO.ui || {};
  PO.ui.Header = { render };
})(window.PO);
