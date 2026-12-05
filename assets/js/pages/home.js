/**
 * Page : Accueil
 * Toutes les démos et le parcours conseillé
 */
(function () {
  'use strict';

PO.shell('accueil');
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
