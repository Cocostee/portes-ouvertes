/**
 * Registre des démos
 * Source unique de vérité : ordre du parcours (du Bac+1 au Bac+5), numéros, libellés,
 * niveaux et descriptions. Le Header, le MegaMenu, le Footer et l'outil de vérification
 * (tools/check.mjs) le lisent. Pour ajouter une démo : voir docs/AJOUTER-UNE-DEMO.md.
 *
 * Champs : id (= data-page de la page), href (depuis la racine), label, n (numéro),
 *          lv (niveau), i (icône), d (description courte).
 */
(function (PO) {
  'use strict';

  PO.PAGES = Object.freeze([
    {id:'accueil', href:'index.html', label:'Accueil', i:'🏠', d:'Toutes les démos et le parcours conseillé'},
    {id:'web', href:'pages/bases-du-web.html', label:'Bases du web', n:'01', lv:'Bac+1', i:'🧱', d:'HTML, CSS et JS dans un mini éditeur'},
    {id:'git', href:'pages/git.html', label:'Git', n:'02', lv:'Bac+1', i:'🌿', d:'Commits, branches et travail en équipe'},
    {id:'cdc', href:'pages/cahier-des-charges.html', label:'Cahier des charges', n:'03', lv:'Bac+1', i:'📋', d:'User stories, MoSCoW, maquette et recette'},
    {id:'simu', href:'pages/simulateur-commande.html', label:'Simulateur', n:'04', lv:'Bac+2', i:'🍷', d:'Une commande traverse l\'API en direct'},
    {id:'bdd', href:'pages/base-de-donnees.html', label:'Base de données', n:'05', lv:'Bac+2', i:'🗄️', d:'Merise et requêtes SQL à exécuter'},
    {id:'uml', href:'pages/uml.html', label:'UML', n:'06', lv:'Bac+2', i:'📐', d:'Classes, séquences et programmation objet'},
    {id:'agile', href:'pages/agilite.html', label:'Agilité', n:'07', lv:'Bac+2', i:'🏃', d:'Scrum, Kanban et sprint simulé'},
    {id:'archi', href:'pages/architectures-logicielles.html', label:'Architectures', n:'08', lv:'Bac+3', i:'🏗️', d:'Front + API, microservices, client lourd'},
    {id:'secu', href:'pages/securite.html', label:'Sécurité', n:'09', lv:'Bac+3', i:'🔐', d:'Injection SQL, XSS et Top 10 OWASP'},
    {id:'deploy', href:'pages/mise-en-ligne.html', label:'Mise en ligne', n:'10', lv:'Bac+3', i:'🌐', d:'Du serveur au cadenas HTTPS'},
    {id:'mobile', href:'pages/mobile-docker.html', label:'Mobile & Docker', n:'11', lv:'Bac+3', i:'📱', d:'Appli mobile, API Node.js et conteneurs'},
    {id:'cloud', href:'pages/cloud.html', label:'Cloud', n:'12', lv:'Bac+4', i:'☁️', d:'IaaS, PaaS, SaaS et les géants du marché'},
    {id:'cicd', href:'pages/cicd.html', label:'CI/CD', n:'13', lv:'Bac+4', i:'⚙️', d:'Tests, sécurité et déploiement automatiques'},
    {id:'k8s', href:'pages/kubernetes.html', label:'Kubernetes', n:'14', lv:'Bac+5', i:'☸️', d:'Un cluster qui se répare tout seul'},
    {id:'plan', href:'pages/plan-campus.html', label:'Campus', n:'15', i:'📍', d:'Le plan du campus et où manger'},
  ]);
})(window.PO);
