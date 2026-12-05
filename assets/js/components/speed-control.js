/**
 * SpeedControl
 * Sélecteur de vitesse ×0,5 / ×1 / ×2. Usage : <div class="speed" data-speed></div>
 * puis PO.speedControl(élément). Tous les sélecteurs de la page restent synchronisés.
 */
(function (PO) {
'use strict';

PO.speedControl = function(el){
  el.innerHTML = [['0.5','×0,5'],['1','×1'],['2','×2']].map(([v,l]) => `<button type="button" data-v="${v}" class="${+v===PO.speed?'on':''}" aria-label="Vitesse ${l}">${l}</button>`).join('');
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; PO.speed = +b.dataset.v; PO.$$('[data-speed] button').forEach(x => x.classList.toggle('on', +x.dataset.v === PO.speed)); });
};
})(window.PO);
