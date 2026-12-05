/**
 * Page : Démo 15 · Campus
 * Le plan du campus et où manger
 */
(function () {
  'use strict';

PO.shell('plan');
// Emplacements récupérés sur Google Maps (déc. 2026). Horaires indicatifs, à vérifier.
let CESI = [49.38264, 1.07486];
const PLACES = [
  {id:'cesi', em:'🎓', nom:'CESI Rouen', c:'#e0a800', pos:CESI, desc:'Le campus · 80 av. Edmund Halley', info:'Ouvert lun–ven 7h45–19h30', pid:'ChIJIa5a4aXd4EcR23r3xKsRWHQ', big:true},
  {id:'cafet', em:'☕', nom:'Cafétéria', c:'#7a1c34', pos:[49.38227, 1.07456], desc:'À l\'intérieur du bâtiment CESI', small:true, lab:'ll', info:'Pas besoin de sortir : pause café et snack sur place.', inside:true},
  {id:'park', em:'🅿️', nom:'Parking CESI (limité)', c:'#e0393e', pos:[49.38240, 1.07359], minor:true, desc:'Le parking à côté du bâtiment · places limitées', info:'Complet tôt le matin : venez tôt, covoiturez ou prenez les transports en commun.', noroute:true},
  {id:'truck', em:'🚚', nom:'Food truck', c:'#d9801e', pos:[49.38283, 1.07394], minor:true, desc:'Sur le parking du CESI', info:'Jours et horaires de passage à vérifier sur place.', lab:'lr'},
  {id:'ru', em:'🍽️', nom:'Resto universitaire (CROUS)', c:'#1f8a54', pos:[49.3864883, 1.0697274], desc:'Avenue de l\'Université', info:'Lun–ven 11h30–13h30 · repas étudiant à petit prix', pid:'ChIJh-lIc9vf4EcRCOzBDeLNAZA'},
  {id:'leclerc', em:'🛒', nom:'E.Leclerc', c:'#2962c4', pos:[49.386644, 1.0751095], desc:'Av. de la Mare aux Daims, ZAC du Madrillet', info:'Lun–sam 8h45–20h · sandwichs, boulangerie, resto le midi', pid:'ChIJQ-pFR8Tf4EcRB-wNMkDuucI'},
];
const $ = s => document.querySelector(s);
function dist(a, b){ const R = 6371000, r = x => x*Math.PI/180, dl = r(b[0]-a[0]), dn = r(b[1]-a[1]);
  const h = Math.sin(dl/2)**2 + Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
const fmt = m => m < 1000 ? Math.round(m/10)*10 + ' m' : (m/1000).toFixed(1).replace('.', ',') + ' km';
const gmaps = p => p.pid ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.nom)}&query_place_id=${p.pid}` : `https://www.google.com/maps/search/?api=1&query=${p.pos[0]},${p.pos[1]}`;
const route = p => `https://www.google.com/maps/dir/?api=1&origin=${CESI[0]},${CESI[1]}&destination=${p.pos[0]},${p.pos[1]}&travelmode=walking`;

// ---------- liste ----------
const ORIG = JSON.parse(JSON.stringify(PLACES.map(p => [p.id, p.pos])));
try { const sv = JSON.parse(localStorage.getItem('cesiPlanPos') || 'null'); if (sv) PLACES.forEach(p => { if (sv[p.id]) p.pos = sv[p.id]; }); } catch(e){}
CESI = PLACES[0].pos;
function renderList(){ $('#list').innerHTML = PLACES.map(p => {
  const d = dist(CESI, p.pos), walk = Math.max(1, Math.round(d * 1.3 / 80));
  const km = p.id === 'cesi' ? '<span class="km">Départ</span>' : p.inside ? '<span class="km">Sur place</span>' : p.noroute ? '<span class="km" style="color:var(--ko)">Limité</span>' : `<span class="km">${fmt(d)}<small>≈ ${walk} min à pied</small></span>`;
  const links = `<a href="${gmaps(p)}" target="_blank" rel="noopener">Voir sur Google Maps ↗</a>` + (!p.inside && !p.noroute && p.id !== 'cesi' ? `<a href="${route(p)}" target="_blank" rel="noopener">Itinéraire ↗</a>` : '');
  return `<div class="pl" data-id="${p.id}" style="--c:${p.c}"><div class="top"><span class="em">${p.em}</span><div><b>${p.nom}</b><span class="d">${p.desc}</span></div>${km}</div><div class="info">${p.info}</div><div style="margin-top:6px">${links}</div></div>`;
}).join('') + '<div class="src">Emplacements : Google Maps · Fonds de carte : Esri, OpenStreetMap. Temps à pied estimés (≈ 30 % de plus que la distance à vol d\'oiseau).</div>'; }
renderList();

// ---------- carte Leaflet ----------
let parkZone, editing = false;
const popup = p => `<b>${p.em} ${p.nom}</b><br>${p.desc}<br><span style="color:#687083">${p.info}</span>${p.id!=='cesi'&&!p.inside&&!p.noroute?`<br><b>${fmt(dist(CESI,p.pos))}</b> du CESI`:''}<br><a href="${gmaps(p)}" target="_blank" rel="noopener">Google Maps ↗</a>`;
let map, markers = {}, line, tilesOk = false, current = 'sat';
const layers = {};
function pinIcon(p, sel){
  return L.divIcon({className:'', iconSize:[0,0], html:`<div class="pin ${p.big?'big':''} ${p.small?'small':''} ${p.lab||''} ${p.minor?'minor':''} ${sel?'sel':''}" style="--c:${p.c}"><i>${p.em}</i><span>${p.nom}</span></div>`});
}
function initMap(){
  if (!window.L) return false;
  map = L.map('map', {zoomControl:true, scrollWheelZoom:false}).setView([49.3838, 1.0725], 16);
  layers.sat = L.layerGroup([
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom:19, attribution:'Imagerie © Esri'}),
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {maxZoom:19})]);
  layers.plan = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'});
  [layers.plan, ...layers.sat.getLayers()].forEach(l => { l.on('tileload', () => tilesOk = true); });
  layers.sat.addTo(map);
  const zc = () => { const z = map.getZoom(); $('#map').classList.toggle('z16', z <= 16); $('#map').classList.toggle('z17', z === 17); };
  map.on('zoomend', zc); zc();
  PLACES.forEach(p => {
    markers[p.id] = L.marker(p.pos, {icon:pinIcon(p), zIndexOffset: p.big ? 0 : 500}).addTo(map)
      .bindPopup(popup(p)).on('click', () => select(p.id, false))
      .on('dragend', e => moved(p, e.target.getLatLng()));
  });
  // cercle parking
  parkZone = L.circle(PLACES.find(p => p.id === 'park').pos, {radius:45, color:'#e0393e', weight:2, dashArray:'5 5', fillOpacity:.15}).addTo(map);
  map.on('click', () => map.scrollWheelZoom.enable());
  // si aucune tuile n'arrive (réseau bloqué), on bascule sur le schéma
  setTimeout(() => { if (!tilesOk){ show('schema'); $('#note').textContent = 'Fond de carte indisponible ici : schéma affiché.'; } }, 4500);
  return true;
}

function select(id, fly = true){
  document.querySelectorAll('.pl').forEach(e => e.classList.toggle('sel', e.dataset.id === id));
  const p = PLACES.find(x => x.id === id);
  if (map){
    PLACES.forEach(q => markers[q.id].setIcon(pinIcon(q, q.id === id)));
    if (line) line.remove();
    if (id !== 'cesi' && !p.inside) line = L.polyline([CESI, p.pos], {color:p.c, weight:4, dashArray:'8 8'}).addTo(map);
    if (fly && current !== 'schema'){ map.flyTo(p.pos, p.inside || id === 'park' ? 19 : 17, {duration:.8}); setTimeout(() => markers[id].openPopup(), 850); }
  }
  drawSchema(id);
}
$('#list').addEventListener('click', e => { const c = e.target.closest('.pl'); if (c && !e.target.closest('a')) select(c.dataset.id); });

// ---------- schéma (fonctionne sans fond de carte) ----------
function drawSchema(sel){
  const S = $('#schema'), lat = PLACES.map(p => p.pos[0]), lng = PLACES.map(p => p.pos[1]);
  const [la0, la1, ln0, ln1] = [Math.min(...lat), Math.max(...lat), Math.min(...lng), Math.max(...lng)];
  const k = Math.cos(49.38*Math.PI/180), sx = 700/((ln1-ln0)*k), sy = 400/(la1-la0), s = Math.min(sx, sy);
  const xy = p => [450 + (p[1]-(ln0+ln1)/2)*k*s, 285 - (p[0]-(la0+la1)/2)*s];
  const [cx, cy] = xy(CESI);
  let h = `<rect x="0" y="0" width="900" height="620" fill="none"/>`;
  [200, 400, 600].forEach(r => { const R = r*s/111320; h += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#9aa1af" stroke-dasharray="4 6" opacity=".6"/><text x="${cx+R*.71+4}" y="${cy-R*.71}" font-size="11" fill="#9aa1af">${r} m</text>`; });
  PLACES.forEach(p => {
    if (p.id === 'cesi' || p.inside) return; const [x, y] = xy(p.pos);
    h += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${p.c}" stroke-width="${p.id===sel?4:2}" stroke-dasharray="7 6" opacity="${p.id===sel?1:.5}"/>`;
  });
  PLACES.forEach(p => {
    let [x, y] = xy(p.pos); if (p.inside){ x += 46; y -= 30; } if (p.id === 'park'){ x -= 40; y += 34; }
    const r = p.big ? 30 : 23, on = p.id === sel;
    if (p.inside) h += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${p.c}" stroke-width="2"/>`;
    h += `<g style="cursor:pointer" data-id="${p.id}"><circle cx="${x}" cy="${y}" r="${on?r+5:r}" fill="#fff" stroke="${p.c}" stroke-width="4"/><text x="${x}" y="${y+8}" font-size="${p.big?28:21}" text-anchor="middle">${p.em}</text>
      <text x="${x}" y="${y+r+20}" text-anchor="middle" font-weight="700" font-size="13" fill="currentColor">${p.nom}</text>
      ${p.id!=='cesi'&&!p.inside&&!p.noroute?`<text x="${x}" y="${y+r+36}" text-anchor="middle" font-size="12" fill="#9aa1af">${fmt(dist(CESI,p.pos))}</text>`:''}</g>`;
  });
  h += `<text x="870" y="40" text-anchor="end" font-size="20" fill="#9aa1af">N ↑</text>`;
  S.innerHTML = h; S.style.color = getComputedStyle(document.body).color;
}
$('#schema').addEventListener('click', e => { const g = e.target.closest('g[data-id]'); if (g) select(g.dataset.id, false); });

function show(v){
  current = v;
  document.querySelectorAll('.mapbar button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  const sch = v === 'schema';
  $('#map').style.display = sch ? 'none' : 'block'; $('#schema').style.display = sch ? 'block' : 'none';
  if (!sch && map){ Object.values(layers).forEach(l => map.removeLayer(l)); layers[v].addTo(map); map.invalidateSize(); }
}
document.querySelector('.mapbar').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) show(b.dataset.v); });

function save(){ try { localStorage.setItem('cesiPlanPos', JSON.stringify(Object.fromEntries(PLACES.map(p => [p.id, p.pos])))); } catch(e){} }
function refresh(){
  CESI = PLACES[0].pos; renderList(); drawSchema();
  if (map){ PLACES.forEach(p => { markers[p.id].setLatLng(p.pos).setPopupContent(popup(p)); }); parkZone.setLatLng(PLACES.find(p => p.id === 'park').pos); if (line){ line.remove(); line = null; } }
}
function moved(p, ll){ p.pos = [+ll.lat.toFixed(6), +ll.lng.toFixed(6)]; save(); refresh(); }
function setEdit(on){
  editing = on; $('#editbar').classList.toggle('on', on); $('#map').classList.toggle('edit', on);
  if (on && current === 'schema') show('sat');
  if (map) PLACES.forEach(p => on ? markers[p.id].dragging.enable() : markers[p.id].dragging.disable());
  if (on && map) map.setView(CESI, 18);
}
document.querySelector('.mapbar').addEventListener('click', e => { if (e.target.closest('[data-edit]')) setEdit(!editing); }, true);
$('#doneEdit').addEventListener('click', () => setEdit(false));
$('#resetPos').addEventListener('click', () => { ORIG.forEach(([id, pos]) => PLACES.find(p => p.id === id).pos = pos); try { localStorage.removeItem('cesiPlanPos'); } catch(e){} refresh(); });
$('#copyPos').addEventListener('click', async e => {
  const txt = PLACES.map(p => `${p.nom} : ${p.pos[0]}, ${p.pos[1]}`).join('\n');
  try { await navigator.clipboard.writeText(txt); e.target.textContent = '✓ Copié !'; } catch(err){ e.target.textContent = 'Copie impossible ici'; }
  setTimeout(() => e.target.textContent = '📋 Copier les positions', 1800);
});
drawSchema();
if (!initMap()){ show('schema'); $('#note').textContent = 'Carte indisponible ici : schéma affiché.'; }
})();
