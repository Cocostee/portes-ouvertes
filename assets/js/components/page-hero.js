/**
 * PageHero
 * Remplit les emplacements du héros d'une page à partir du registre, pour que le numéro
 * et le niveau ne soient jamais écrits à la main dans le HTML :
 *   <span class="bignum" data-slot="num"></span>
 *   <span class="kicker"><i></i><span data-slot="meta"></span></span>   → « Démo 07 · Bac+2 · Thème »
 *   <span data-slot="count"></span>                                    → nombre de démos
 *
 * PO.ui.PageHero.hydrate(page, root = document)
 */
(function (PO) {
  'use strict';

  const meta = (p) => ['Démo ' + p.n, p.lv, p.theme].filter(Boolean).join(' · ');

  function hydrate(page, root = document) {
    const values = { num: page.n || '', meta: page.n ? meta(page) : '', count: String(PO.DEMOS.length) };
    root.querySelectorAll('[data-slot]').forEach((el) => {
      if (el.dataset.slot in values) el.textContent = values[el.dataset.slot];
    });
  }

  PO.ui = PO.ui || {};
  PO.ui.PageHero = { hydrate, meta };
})(window.PO);
