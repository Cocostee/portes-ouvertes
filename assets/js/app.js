/**
 * Point d'entrée de l'application
 * PO.shell(idDeLaPage) est appelé en première ligne du script de chaque page.
 * Il calcule la navigation depuis le registre PO.PAGES, puis monte les composants
 * communs (Header, MegaMenu, Footer, PageHero) et les améliorations progressives.
 * En mode présentation, la navigation n'enchaîne que les démos sélectionnées.
 */
(function (PO) {
  'use strict';

  /**
   * Position de la page dans le parcours : page courante, précédente, suivante, total.
   * En mode présentation (voir data/presentation.js), le parcours se limite à l'accueil
   * et aux démos sélectionnées ; pos et total sont alors la position dans la sélection.
   */
  PO.navigation = function (activeId) {
    const pr = PO.presentation;
    const inShow = pr && pr.on && (activeId === 'accueil' || pr.has(activeId));
    const pages = inShow ? [PO.PAGES[0], ...pr.pages()] : PO.PAGES;
    const i = Math.max(0, pages.findIndex((p) => p.id === activeId));
    const current = pages[i];
    return {
      current, prev: pages[i - 1], next: pages[i + 1],
      presentation: !!inShow,
      pages,
      pos: inShow ? (i || null) : current.n,
      total: inShow ? pages.length - 1 : PO.PAGES.filter((p) => p.n).length,
    };
  };

  PO.shell = function (activeId) {
    PO.root = document.body.dataset.root || '.';
    const nav = PO.navigation(activeId);

    const header = PO.ui.Header.render(nav);
    document.body.prepend(header);
    PO.ui.MegaMenu.mount(header, nav.pages, activeId, nav.presentation);
    document.body.appendChild(PO.ui.Footer.render(nav));
    PO.ui.PageHero.hydrate(nav.current);

    PO.enhance.hscroll();
    PO.enhance.reveal();
  };
})(window.PO);
