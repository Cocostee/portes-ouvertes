/**
 * PresentationPanel
 * Bandeau de l'accueil qui active le mode présentation (voir data/presentation.js)
 * et panneau « Choisir les modules » pour composer la sélection.
 *
 * PO.ui.PresentationPanel.mount(el)
 * La page écoute les changements avec PO.presentation.onChange(fn).
 */
(function (PO) {
  'use strict';

  function mount(el) {
    const pr = PO.presentation;
    el.innerHTML = `
      <div class="showbar">
        <label class="switch"><input type="checkbox" id="showOn"> Mode présentation</label>
        <div class="txt"><b></b><small></small></div>
        <div class="acts">
          <button type="button" class="btn btn-o btn-sm" id="showPick" aria-expanded="false" aria-controls="showPanel">Choisir les modules</button>
          <a class="btn btn-y btn-sm" id="showStart" href="#">▶ Lancer</a>
        </div>
      </div>
      <div class="pick" id="showPanel" hidden>
        <div class="pgrid">${PO.PAGES.filter((p) => p.n).map((p) => `<label><input type="checkbox" value="${p.id}"><span class="mn">${p.n}</span>${PO.esc(p.label)}<span class="lv">${p.lv || 'Pratique'}</span></label>`).join('')}</div>
        <div class="pfoot"><span></span>
          <button type="button" class="btn btn-o btn-sm" data-a="none">Tout décocher</button>
          <button type="button" class="btn btn-o btn-sm" data-a="all">Tout cocher</button>
          <button type="button" class="btn btn-k btn-sm" data-a="reset">Sélection d'origine</button>
        </div>
      </div>`;
    const bar = el.querySelector('.showbar'), panel = el.querySelector('.pick'), pickBtn = el.querySelector('#showPick');

    function render() {
      const sel = pr.pages(), first = sel[0];
      bar.classList.toggle('on', pr.on);
      el.querySelector('#showOn').checked = pr.on;
      bar.querySelector('.txt b').textContent = pr.on ? `Présentation : ${sel.length} module${sel.length > 1 ? 's' : ''}` : 'Toutes les démos';
      bar.querySelector('.txt small').textContent = pr.on
        ? 'Seuls ces modules s\'affichent, et les flèches ← → les enchaînent.'
        : `Activez le mode présentation pour n'afficher que votre sélection (${sel.length} module${sel.length > 1 ? 's' : ''}).`;
      const start = el.querySelector('#showStart');
      start.hidden = !pr.on || !first;
      if (first) start.href = PO.url(first.href);
      panel.querySelectorAll('input').forEach((i) => { i.checked = pr.has(i.value); });
      panel.querySelector('.pfoot span').textContent = `${sel.length} module${sel.length > 1 ? 's' : ''} sélectionné${sel.length > 1 ? 's' : ''}${pr.isDefault() ? ' (sélection d\'origine)' : ''}`;
    }

    el.querySelector('#showOn').addEventListener('change', (e) => pr.setOn(e.target.checked));
    pickBtn.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      pickBtn.setAttribute('aria-expanded', !panel.hidden);
    });
    panel.addEventListener('change', () => pr.setIds([...panel.querySelectorAll('input:checked')].map((i) => i.value)));
    panel.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'reset') pr.reset();
      else if (a === 'all') pr.setIds(PO.PAGES.filter((p) => p.n).map((p) => p.id));
      else if (a === 'none') pr.setIds([]);
    });
    pr.onChange(render);
    render();
  }

  PO.ui = PO.ui || {};
  PO.ui.PresentationPanel = { mount };
})(window.PO);
