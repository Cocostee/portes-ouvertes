/**
 * Terminal : écriture animée
 * PO.type(sortie, lignes, {stop}) écrit des lignes dans un terminal.
 * Ligne : {t: texte, h: html, c: classe CSS, d: délai après (ms), type: true pour taper lettre par lettre}.
 */
(function (PO) {
'use strict';

PO.type = async function(out, lines, opt={}){
  for (const l of lines){
    if (opt.stop && opt.stop()) return;
    const row = document.createElement('div'); if (l.c) row.className = l.c; out.appendChild(row);
    if (l.type && !PO.reduce){
      row.classList.add('cursor');
      for (let i = 0; i < l.t.length; i++){ row.textContent = l.t.slice(0, i+1); if (i % 2 === 0) await PO.sleep(18); }
      row.classList.remove('cursor');
    } else row.innerHTML = l.h ?? PO.esc(l.t);
    out.scrollTop = out.scrollHeight;
    await PO.sleep(l.d ?? 140);
  }
};
})(window.PO);
