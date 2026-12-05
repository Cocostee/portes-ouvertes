/**
 * Page : Accueil
 * Toutes les démos et le parcours conseillé
 */
(function () {
  'use strict';

PO.shell('accueil');

/* ---------- grille des démos (générée depuis le registre) ---------- */
// Illustrations décoratives des cartes, animées par assets/css/pages/home.css (.v-<id>)
const VISUALS = {
  web: '<i>&lt;html&gt;</i><i>{ css }</i><i>js()</i>',
  git: '<svg viewBox="0 0 200 80" aria-hidden="true"><path d="M20,50 L180,50" stroke="#111" stroke-width="4"/><path d="M60,50 C80,50 80,22 100,22 L130,22 C150,22 150,50 170,50" fill="none" stroke="#7c5cff" stroke-width="4"/><circle cx="20" cy="50" r="8"/><circle cx="60" cy="50" r="8"/><circle cx="100" cy="22" r="8" class="b"/><circle cx="130" cy="22" r="8" class="b"/><circle cx="170" cy="50" r="9" class="m"/></svg>',
  cdc: '<span><i></i><i></i><i></i><i></i></span>',
  simu: '<span>🍷</span><span>⚙️</span><span>📦</span>',
  bdd: '<i></i><i></i><i></i><i></i>',
  uml: '<i></i><i></i><i></i>',
  agile: '<b></b><b></b><b></b><i></i><i></i><i></i>',
  archi: '<i></i><i></i><i></i><s></s><s></s>',
  secu: '<span>🔓</span>',
  deploy: '<i></i><i></i><i></i><i></i><i></i>',
  mobile: '<i></i>',
  cloud: '<i></i><i></i><i></i>',
  cicd: '<i></i><em></em><i style="animation-delay:.5s"></i><em></em><i style="animation-delay:1s"></i><em></em><i style="animation-delay:1.5s"></i><em></em><i style="animation-delay:2s"></i><em></em><i style="animation-delay:2.5s"></i>',
  nosql: '<i>{ }</i><i>k:v</i><i>◉─◉</i>',
  bigdata: '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>',
  messaging: '<i></i><b></b><i></i><s></s><s></s>',
  carto: '<i></i><i></i><i></i><i></i><i></i><em></em><em></em><em></em>',
  obs: '<svg viewBox="0 0 200 80" aria-hidden="true"><polyline points="0,60 25,58 50,61 75,55 100,57 120,30 135,22 150,48 175,52 200,50" fill="none" stroke="#17914f" stroke-width="3"/><line x1="0" x2="200" y1="34" y2="34" stroke="#c0392b" stroke-dasharray="5 4"/></svg>',
  pilotage: '<i>☀️</i><i>⛅</i><i>🌧️</i>',
  k8s: '<i></i><i></i><i></i><i></i><i></i><i></i>',
  plan: '<i></i><i></i><i></i>',
  prog: '<span class="grid"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><b>🤖</b>',
  reseau: '<i>💻</i><s></s><i>📡</i><s></s><i>🌍</i><em></em>',
  ia: '<span>Le</span><span>chat</span><span>dort</span><span class="c">…</span>',
  orm: '<span class="o">{ }</span><s></s><span class="t"><i></i><i></i><i></i></span>',
  clean: '<span class="a"><i></i><i></i><i></i><i></i></span><s>→</s><span class="b"><i></i><i></i><i></i></span>',
  tests: '<i class="ok">✓</i><i class="ok">✓</i><i class="ko">✗</i><i class="ok">✓</i><i class="ok">✓</i>',
};
const grid = PO.$('#demos');
const ALL = PO.PAGES.filter((p) => p.n);
const cards = ALL.map((p) => grid.appendChild(PO.ui.DemoCard.render(p, VISUALS[p.id])));
const empty = grid.appendChild(Object.assign(document.createElement('p'), { className: 'noresult', hidden: true, textContent: 'Aucune démo ne correspond à ces filtres.' }));

/* ---------- mode présentation + filtres par niveau et par thème ---------- */
const pr = PO.presentation;
let filter = { lv: '', cat: '' };
const pool = () => (pr.on ? ALL.filter((p) => pr.has(p.id)) : ALL);
PO.ui.PresentationPanel.mount(PO.$('#presentation'));
const filters = PO.ui.DemoFilters.mount(PO.$('#filters'), { pages: pool(), onChange: (f) => { filter = f; apply(); } });
function apply() {
  const ok = new Set(pool().filter((p) => (!filter.lv || p.lv === filter.lv) && (!filter.cat || p.cat === filter.cat)).map((p) => p.id));
  cards.forEach((c) => { c.hidden = !ok.has(c.dataset.id); });
  empty.hidden = ok.size > 0;
  filters.count(ok.size);
  const first = pr.on && pr.pages()[0];
  const start = PO.$('#startTour');
  start.href = PO.url(first ? first.href : 'pages/architectures-logicielles.html');
  start.textContent = first ? '▶ Lancer la présentation' : '▶ Commencer la visite';
}
pr.onChange(() => { filters.setPages(pool()); apply(); });
apply();
PO.enhance.reveal();

// bandeau défilant
const words = ['React','Expo','Node.js','Express','npm','TypeScript','Symfony','Docker','Kubernetes','GitHub Actions','SonarQube','Trivy','Playwright','Nginx','HTTPS','SQL','API REST','Microservices','DevSecOps','UML','OWASP','Scrum','Kanban','User stories','MoSCoW','HTML','CSS','JavaScript','Git','GitHub'];
PO.$('#tick').innerHTML = [...words, ...words].map(w => `<span>${w}</span>`).join('');
// mini schéma du hero
const flow = new PO.Flow(PO.$('#heroFlow'), {
  nodes:{
    app:{x:20,y:105,w:150,h:110,i:'📱',t:'Appli',s:['Expo · React'],c:'#AFA5D1'},
    api:{x:205,y:105,w:150,h:110,i:'⚙️',t:'API',s:['Node.js · Express'],c:'#FBE216'},
    db:{x:390,y:105,w:150,h:110,i:'🗄️',t:'Base',s:['SQLite'],c:'#17914f'}},
  edges:[['app','api'],['api','db']]
});
(async function loop(){
  const ms = PO.$('#liveMs'); let t0 = performance.now();
  const tick = () => ms.textContent = Math.round((performance.now()-t0)/8) + ' ms';
  const iv = setInterval(tick, 60);
  await flow.hop('app','api','GET /books','#111');
  await flow.say('api','✓ JWT valide','#111',700);
  await flow.hop('api','db','SELECT','#526E7A');
  await flow.hop('db','api','12 lignes','#17914f');
  await flow.hop('api','app','200 OK · JSON','#17914f');
  clearInterval(iv); tick();
  await PO.sleep(1600); loop();
})();
})();
