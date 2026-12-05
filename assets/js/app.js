/**
 * Point d'entrée de l'application
 * PO.shell(idDeLaPage) est appelé en première ligne du script de chaque page.
 * Il calcule la navigation depuis le registre PO.PAGES, puis monte les composants
 * communs (Header, MegaMenu, Footer) et les améliorations progressives.
 */
(function (PO) {
  'use strict';

  /** Position de la page dans le parcours : page courante, précédente, suivante, total. */
  PO.navigation = function (activeId) {
    const pages = PO.PAGES;
    const i = Math.max(0, pages.findIndex((p) => p.id === activeId));
    return { current: pages[i], prev: pages[i - 1], next: pages[i + 1], total: pages.filter((p) => p.n).length };
  };

  PO.shell = function (activeId) {
    PO.root = document.body.dataset.root || '.';
    const nav = PO.navigation(activeId);

    const header = PO.ui.Header.render(nav);
    document.body.prepend(header);
    PO.ui.MegaMenu.mount(header, PO.PAGES, activeId);
    document.body.appendChild(PO.ui.Footer.render(nav));

    PO.enhance.hscroll();
    PO.enhance.reveal();
  };
})(window.PO);
