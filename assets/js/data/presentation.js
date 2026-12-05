/**
 * Mode présentation
 * Une sélection de démos à présenter pendant la journée portes ouvertes. Quand le mode
 * est actif, l'accueil n'affiche que ces démos, et les flèches précédent / suivant,
 * le pied de page et le menu enchaînent uniquement ces démos.
 *
 * L'état est gardé dans le navigateur (localStorage) : il reste actif d'une page à
 * l'autre et après un rechargement. On peut aussi le forcer par l'adresse :
 * index.html?presentation=1 (activer) ou ?presentation=0 (désactiver).
 *
 *   PO.presentation.on            true si le mode est actif
 *   PO.presentation.ids           identifiants sélectionnés (ordre du registre)
 *   PO.presentation.pages()       entrées du registre sélectionnées
 *   PO.presentation.has(id)       la démo fait-elle partie de la sélection ?
 *   PO.presentation.setOn(bool)   activer / désactiver
 *   PO.presentation.setIds(ids)   changer la sélection
 *   PO.presentation.reset()       revenir à la sélection d'origine (PO.PRESENTATION_DEFAULT)
 */
(function (PO) {
  'use strict';

  const KEY = 'po.presentation';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* stockage indisponible : l'état reste en mémoire */ } };

  const known = new Set(PO.PAGES.map((p) => p.id));
  const ordered = (ids) => PO.PAGES.filter((p) => ids.includes(p.id) && known.has(p.id)).map((p) => p.id);

  const saved = read();
  const state = {
    on: !!saved.on,
    // la sélection n'est gardée que si elle a été personnalisée : sinon on suit PO.PRESENTATION_DEFAULT
    custom: !!saved.custom && Array.isArray(saved.ids),
  };
  state.ids = ordered(state.custom ? saved.ids : [...PO.PRESENTATION_DEFAULT]);
  const param = new URLSearchParams(location.search).get('presentation');
  if (param !== null) { state.on = param !== '0'; write(state); }

  const listeners = new Set();
  const commit = () => { write(state); listeners.forEach((fn) => fn(api)); };

  const api = {
    get on() { return state.on; },
    get ids() { return [...state.ids]; },
    pages: () => PO.PAGES.filter((p) => state.ids.includes(p.id)),
    has: (id) => state.ids.includes(id),
    isDefault: () => state.ids.join() === ordered([...PO.PRESENTATION_DEFAULT]).join(),
    setOn(v) { state.on = !!v; commit(); },
    setIds(ids) { state.ids = ordered(ids); state.custom = true; commit(); },
    reset() { state.ids = ordered([...PO.PRESENTATION_DEFAULT]); state.custom = false; commit(); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };

  PO.presentation = api;
})(window.PO);
