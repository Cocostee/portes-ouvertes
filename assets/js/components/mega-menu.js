/**
 * MegaMenu
 * Panneau « Toutes les démos » ouvert par le bouton du Header.
 * Accessibilité : aria-expanded synchronisé, fermeture par Échap ou clic sur le fond,
 * focus placé sur la page courante à l'ouverture et rendu au bouton à la fermeture.
 *
 * PO.ui.MegaMenu.mount(header, pages, activeId, presentation)
 * En mode présentation, seules les démos sélectionnées sont listées, avec un bouton
 * pour revenir à toutes les démos.
 */
(function (PO) {
  'use strict';

  const item = (p, active) => `<a href="${PO.url(p.href)}" class="${active ? 'on' : ''}" ${active ? 'aria-current="page"' : ''}>
      <span class="mi">${p.i}</span>
      <span class="mtx"><span class="mn">${p.n || '—'}</span><b>${p.label}</b><small>${p.lv ? `<em class="lv">${p.lv}</em> ` : ''}${p.d}</small></span>
    </a>`;

  function mount(header, pages, activeId, presentation = false) {
    header.insertAdjacentHTML('afterend',
      `<div class="mega" id="mega" hidden><div class="wrap"><nav class="mgrid" aria-label="Toutes les démos">${pages.map((p) => item(p, p.id === activeId)).join('')}</nav>${presentation ? '<p class="mshow">Mode présentation : seules les démos sélectionnées sont affichées. <button type="button" class="btn btn-o btn-sm" data-exit>Voir toutes les démos</button></p>' : ''}</div></div>`);
    const btn = header.querySelector('.menubtn');
    const panel = document.getElementById('mega');

    const setOpen = (open) => {
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open);
      header.classList.toggle('open', open);
      document.documentElement.classList.toggle('menu-open', open);
      if (open) panel.querySelector('a.on, a')?.focus({ preventScroll: true });
    };

    btn.addEventListener('click', () => setOpen(panel.hidden));
    panel.querySelector('[data-exit]')?.addEventListener('click', () => { PO.presentation.setOn(false); location.reload(); });
    panel.addEventListener('click', (e) => { if (e.target === panel || e.target.classList.contains('wrap')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); btn.focus(); } });
  }

  PO.ui = PO.ui || {};
  PO.ui.MegaMenu = { mount };
})(window.PO);
