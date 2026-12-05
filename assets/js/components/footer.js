/**
 * Footer
 * Mentions + bouton vers la démo suivante (ou retour à l'accueil sur la dernière).
 *
 * PO.ui.Footer.render(nav) -> HTMLElement
 */
(function (PO) {
  'use strict';

  function render({ next }) {
    const el = document.createElement('footer');
    el.className = 'foot';
    const cta = next
      ? `<a class="btn btn-k btn-sm" href="${PO.url(next.href)}">Démo suivante : ${next.label} →</a>`
      : `<a class="btn btn-k btn-sm" href="${PO.url('index.html')}">← Retour à l'accueil</a>`;
    el.innerHTML = `<div class="wrap">
      <span><b>Journée portes ouvertes</b> · démos pédagogiques</span>
      <span>Exemples et données fictifs, sauf mention contraire</span>
      <span style="flex:1"></span>${cta}
    </div>`;
    return el;
  }

  PO.ui = PO.ui || {};
  PO.ui.Footer = { render };
})(window.PO);
