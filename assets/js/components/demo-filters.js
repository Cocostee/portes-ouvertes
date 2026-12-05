/**
 * DemoFilters
 * Deux rangées de filtres : par niveau (Bac+1 … Bac+5) et par thème (PO.CATEGORIES).
 * Le composant ne masque rien lui-même : il signale la sélection, la page décide.
 *
 * const f = PO.ui.DemoFilters.mount(el, { pages, onChange })
 *   pages     entrées du registre candidates (pour les compteurs)
 *   onChange  appelé avec { lv, cat } ('' = tous)
 *   f.setPages(pages)  met à jour les compteurs (ex. quand le mode présentation change)
 *   f.count(n)         affiche le nombre de démos visibles
 *   f.reset()          remet les deux filtres sur « Tous »
 */
(function (PO) {
  'use strict';

  function mount(el, { pages, onChange }) {
    const state = { lv: '', cat: '' };
    let list = pages;
    el.classList.add('filters');
    el.innerHTML = `
      <div class="frow" role="group" aria-label="Filtrer par niveau"><span class="lb">Niveau</span><span class="fl" data-k="lv"></span></div>
      <div class="frow" role="group" aria-label="Filtrer par thème"><span class="lb">Thème</span><span class="fl" data-k="cat"></span></div>
      <div class="fsum" aria-live="polite"><span class="n"></span><button type="button" hidden>Tout afficher</button></div>`;
    const fl = (k) => el.querySelector(`.fl[data-k="${k}"]`);

    const chip = (k, v, label, n) => `<button type="button" class="fchip" data-k="${k}" data-v="${v}" aria-pressed="${state[k] === v}" ${n === 0 && state[k] !== v ? 'disabled' : ''}>${label}<span class="c">${n}</span></button>`;
    function render() {
      // compteur de chaque filtre, en tenant compte de l'autre filtre
      const by = (k, v) => list.filter((p) => (!v || p[k] === v) && (k === 'lv' ? (!state.cat || p.cat === state.cat) : (!state.lv || p.lv === state.lv))).length;
      fl('lv').innerHTML = chip('lv', '', 'Tous', by('lv', '')) + PO.LEVELS.map((l) => chip('lv', l, l, by('lv', l))).join('');
      fl('cat').innerHTML = chip('cat', '', 'Tous', by('cat', '')) + PO.CATEGORIES.map((c) => chip('cat', c.id, `${c.i} ${PO.esc(c.label)}`, by('cat', c.id))).join('');
      el.querySelector('.fsum button').hidden = !state.lv && !state.cat;
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.fchip');
      if (b) { state[b.dataset.k] = b.dataset.v; render(); onChange({ ...state }); return; }
      if (e.target.closest('.fsum button')) api.reset();
    });

    const api = {
      setPages(p) { list = p; render(); },
      count(n) { el.querySelector('.fsum .n').innerHTML = `<b>${n}</b> démo${n > 1 ? 's' : ''} affichée${n > 1 ? 's' : ''}`; },
      reset() { state.lv = state.cat = ''; render(); onChange({ ...state }); },
    };
    render();
    return api;
  }

  PO.ui = PO.ui || {};
  PO.ui.DemoFilters = { mount };
})(window.PO);
