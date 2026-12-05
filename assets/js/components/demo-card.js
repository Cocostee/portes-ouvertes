/**
 * DemoCard
 * Carte d'une démo sur l'accueil, générée depuis son entrée du registre.
 * L'illustration (HTML décoratif) est fournie par la page qui affiche la carte.
 *
 * PO.ui.DemoCard.render(page, visual = '') -> HTMLAnchorElement
 */
(function (PO) {
  'use strict';

  function render(page, visual = '') {
    const a = document.createElement('a');
    a.className = 'demo reveal';
    a.href = PO.url(page.href);
    a.dataset.id = page.id;
    if (page.lv) a.dataset.lv = page.lv;
    if (page.cat) a.dataset.cat = page.cat;
    const tags = [page.lv && `<span class="tag lv">${page.lv}</span>`, ...(page.tags || []).map((t) => `<span class="tag">${PO.esc(t)}</span>`)]
      .filter(Boolean).join('');
    a.innerHTML = `<div class="vis v-${page.id}" aria-hidden="true">${visual}</div><span class="num">${page.n}</span>
      <div class="bd"><span class="chips">${tags}</span><b>${PO.esc(page.title || page.label)}</b><p>${PO.esc(page.pitch || page.d)}</p><span class="go">Ouvrir →</span></div>`;
    return a;
  }

  PO.ui = PO.ui || {};
  PO.ui.DemoCard = { render };
})(window.PO);
