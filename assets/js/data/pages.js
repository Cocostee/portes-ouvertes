/**
 * Registre des démos
 * Source unique de vérité : ordre du parcours (du Bac+1 au Bac+5), libellés, niveaux,
 * descriptions et cartes de l'accueil. Le Header, le MegaMenu, le Footer, le héros de
 * chaque page, la grille de l'accueil et l'outil de vérification (tools/check.mjs) le lisent.
 * Pour ajouter une démo : voir docs/AJOUTER-UNE-DEMO.md.
 *
 * Champs saisis :
 *   id     identifiant court (= data-page de la page)
 *   href   chemin depuis la racine du site
 *   label  libellé court (menu, en-tête)
 *   title  titre de la carte d'accueil (par défaut : label)
 *   lv     niveau : 'Bac+1' … 'Bac+5' (absent pour les pages pratiques)
 *   theme  thème affiché dans le bandeau du héros
 *   cat    famille de la démo, pour les filtres de l'accueil (voir PO.CATEGORIES)
 *   i      icône du menu
 *   d      description courte (menu)
 *   tags   étiquettes de la carte d'accueil
 *   pitch  phrase d'accroche de la carte d'accueil
 *
 * Champ calculé :
 *   n      numéro de la démo ('01', '02'…), déduit de l'ordre : on ne renumérote jamais à la main.
 */
(function (PO) {
  'use strict';

  const PAGES = [
    {id:'accueil', href:'index.html', label:'Accueil', i:'🏠', d:'Toutes les démos et le parcours conseillé'},

    /* ---------- Bac+1 ---------- */
    {id:'web', href:'pages/bases-du-web.html', label:'Bases du web', lv:'Bac+1', cat:'dev', theme:'Développement web', i:'🧱',
      d:'HTML, CSS, JS et accessibilité', tags:['HTML','CSS','JS'],
      pitch:'Une page construite couche par couche, un vrai mini éditeur avec 4 défis, puis la même page vue par un lecteur d\'écran.'},
    {id:'prog', href:'pages/programmation.html', label:'Programmation', lv:'Bac+1', cat:'dev', theme:'Logique et programmation', i:'🤖',
      d:'Variables, conditions, boucles et premier jeu', tags:['Algorithmique','JS','Jeu 2D'],
      pitch:'Programmez un robot avec des boucles et des conditions, puis donnez vie à un petit jeu en 2D.'},
    {id:'reseau', href:'pages/systemes-reseaux.html', label:'Systèmes & réseaux', lv:'Bac+1', cat:'infra', theme:'Rouages des systèmes et réseaux', i:'🖧',
      d:'Processeur, mémoire, IP, DNS et paquets', tags:['OS','IP','DNS'],
      pitch:'Ce qui se passe dans l\'ordinateur quand on lance une appli, puis sur le réseau quand on ouvre un site.'},
    {id:'git', href:'pages/git.html', label:'Git', title:'Git et GitHub', lv:'Bac+1', cat:'outils', theme:'Outils du développeur', i:'🌿',
      d:'Commits, branches et travail en équipe', tags:['Git','GitHub'],
      pitch:'Tapez vos premières commandes dans un terminal, créez une branche, puis réglez un conflit avec un coéquipier.'},
    {id:'ia', href:'pages/ia-generative.html', label:'IA générative', lv:'Bac+1', cat:'outils', theme:'IA générative', i:'✨',
      d:'Comment une IA écrit, et comment s\'en servir', tags:['LLM','Prompt','Esprit critique'],
      pitch:'Voyez une IA choisir ses mots un par un, améliorez un prompt, puis trouvez le bug qu\'elle a glissé dans son code.'},
    {id:'cdc', href:'pages/cahier-des-charges.html', label:'Cahier des charges', lv:'Bac+1', cat:'projet', theme:'Analyse du besoin', i:'📋',
      d:'User stories, MoSCoW, maquette et recette', tags:['Analyse','Recette'],
      pitch:'Écoutez le client, écrivez les user stories, priorisez, maquettez… puis faites la recette de l\'appli.'},

    /* ---------- Bac+2 ---------- */
    {id:'simu', href:'pages/simulateur-commande.html', label:'Simulateur', title:'Simulateur de commande', lv:'Bac+2', cat:'dev', theme:'Simulateur', i:'🍷',
      d:'Une commande traverse l\'API en direct', tags:['Interactif'],
      pitch:'Vous êtes le client puis le fournisseur : chaque clic part vers l\'API, en direct.'},
    {id:'bdd', href:'pages/base-de-donnees.html', label:'Base de données', lv:'Bac+2', cat:'data', theme:'Base de données', i:'🗄️',
      d:'Merise et requêtes SQL à exécuter', tags:['Merise','SQL'],
      pitch:'Du MCD aux tables avec Merise, puis vos propres requêtes SELECT sur la base de la cave à vin.'},
    {id:'orm', href:'pages/orm.html', label:'ORM', title:'ORM & données', lv:'Bac+2', cat:'data', theme:'Manipulation de données', i:'🔗',
      d:'Des objets dans le code, des lignes dans la base', tags:['ORM','SQL','Performance'],
      pitch:'Écrivez du code objet et voyez le SQL que l\'ORM génère, puis débusquez le piège des 101 requêtes.'},
    {id:'uml', href:'pages/uml.html', label:'UML', title:'UML & conception objet', lv:'Bac+2', cat:'projet', theme:'Conception', i:'📐',
      d:'Classes, séquences et programmation objet', tags:['UML','POO'],
      pitch:'Cas d\'utilisation, diagramme de classes transformé en code, séquence animée et les 4 piliers de l\'objet.'},
    {id:'clean', href:'pages/clean-code.html', label:'Clean code', lv:'Bac+2', cat:'qualite', theme:'Qualité du code', i:'🧹',
      d:'Refactoriser, réutiliser, documenter', tags:['Refactoring','npm','Doc'],
      pitch:'Transformez un code illisible étape par étape, branchez une bibliothèque au lieu de tout réécrire, et documentez.'},
    {id:'tests', href:'pages/tests.html', label:'Tests', title:'Tests & contrôle', lv:'Bac+2', cat:'qualite', theme:'Tests et contrôle', i:'🧪',
      d:'Tests unitaires, TDD et couverture', tags:['Tests unitaires','TDD'],
      pitch:'Lancez de vrais tests dans le navigateur, passez du rouge au vert, et voyez les bugs qu\'ils attrapent.'},
    {id:'agile', href:'pages/agilite.html', label:'Agilité', lv:'Bac+2', cat:'projet', theme:'Gestion de projet', i:'🏃',
      d:'Scrum, Kanban et sprint simulé', tags:['Scrum','Kanban'],
      pitch:'Le cycle Scrum, un sprint à vivre jour par jour sur le tableau Kanban, et cascade contre agile.'},

    /* ---------- Bac+3 ---------- */
    {id:'archi', href:'pages/architectures-logicielles.html', label:'Architectures', title:'Architectures logicielles', lv:'Bac+3', cat:'projet', theme:'Architectures', i:'🏗️',
      d:'Front + API, microservices, client lourd', tags:['Front + API','Microservices'],
      pitch:'Front + API, microservices, application lourde : suivez une commande à travers chaque architecture.'},
    {id:'secu', href:'pages/securite.html', label:'Sécurité', title:'Sécurité des applications', lv:'Bac+3', cat:'qualite', theme:'Sécurité', i:'🔐',
      d:'Injection SQL, XSS et Top 10 OWASP', tags:['OWASP','Interactif'],
      pitch:'Piratez une fausse appli par injection SQL et XSS, puis découvrez comment le code la protège.'},
    {id:'deploy', href:'pages/mise-en-ligne.html', label:'Mise en ligne', title:'Mettre un site en ligne', lv:'Bac+3', cat:'infra', theme:'Mise en ligne', i:'🌐',
      d:'Du serveur au cadenas HTTPS', tags:['Serveur','HTTPS'],
      pitch:'Du VPS au cadenas HTTPS, commande par commande, puis le trajet d\'une requête sur Internet.'},
    {id:'mobile', href:'pages/mobile-docker.html', label:'Mobile & Docker', lv:'Bac+3', cat:'dev', theme:'Mobile & Docker', i:'📱',
      d:'Appli mobile, API Node.js et conteneurs', tags:['Expo','Node.js','Docker'],
      pitch:'Une vraie appli mobile et son API, puis la différence entre machines virtuelles et conteneurs.'},

    /* ---------- Bac+4 ---------- */
    {id:'cloud', href:'pages/cloud.html', label:'Cloud', title:'Le cloud', lv:'Bac+4', cat:'infra', theme:'Cloud', i:'☁️',
      d:'IaaS, PaaS, SaaS et les géants du marché', tags:['AWS','Azure','GCP','OVHcloud'],
      pitch:'IaaS, PaaS, SaaS, les géants du marché, et une appli qui survit à l\'incendie d\'un datacenter.'},
    {id:'cicd', href:'pages/cicd.html', label:'CI/CD', title:'Pipeline CI/CD', lv:'Bac+4', cat:'infra', theme:'DevOps', i:'⚙️',
      d:'Tests, sécurité et déploiement automatiques', tags:['DevSecOps'],
      pitch:'Tests, SonarQube, Trivy, image Docker, déploiement… Lancez la pipeline et provoquez des erreurs.'},
    {id:'nosql', href:'pages/nosql.html', label:'NoSQL', title:'NoSQL & cache', lv:'Bac+4', cat:'data', theme:'Données NoSQL', i:'🗂️',
      d:'Document, clé-valeur, graphe et cache Redis', tags:['MongoDB','Redis','Neo4j'],
      pitch:'Les mêmes données rangées de quatre façons, un quiz d\'architecte et un cache qui divise le temps de réponse par 60.'},
    {id:'bigdata', href:'pages/big-data.html', label:'Big Data', lv:'Bac+4', cat:'data', theme:'Big Data et traitement distribué', i:'🐘',
      d:'MapReduce, streaming et partitionnement', tags:['Spark','Kafka','MapReduce'],
      pitch:'Découpez 200 000 ventes entre plusieurs machines, faites-en tomber une, et voyez les données arriver en direct.'},
    {id:'messaging', href:'pages/communication-services.html', label:'Communication entre services', title:'Services qui se parlent', lv:'Bac+4', cat:'projet', theme:'Systèmes distribués', i:'📨',
      d:'Appels directs, files de messages, disjoncteur', tags:['RabbitMQ','Kafka','Résilience'],
      pitch:'Coupez le service d\'e-mails en pleine commande : appel direct, tout plante ; file de messages, rien n\'est perdu.'},
    {id:'carto', href:'pages/cartographie-si.html', label:'Cartographie du SI', title:'Cartographie du SI', lv:'Bac+4', cat:'projet', theme:'Architecture du SI', i:'🗺️',
      d:'Audit, risques et feuille de route', tags:['Urbanisation','Audit','TIME'],
      pitch:'Le système d\'information d\'une entreprise en une carte : trouvez les risques cachés, puis décidez quoi garder, migrer ou supprimer.'},

    /* ---------- Bac+5 ---------- */
    {id:'k8s', href:'pages/kubernetes.html', label:'Kubernetes', lv:'Bac+5', cat:'infra', theme:'Orchestration', i:'☸️',
      d:'Un cluster qui se répare tout seul', tags:['Kubernetes','DevOps'],
      pitch:'Un cluster en direct : déployez, supprimez des pods, faites tomber une machine… il se répare tout seul.'},
    {id:'obs', href:'pages/observabilite.html', label:'Observabilité', lv:'Bac+5', cat:'infra', theme:'Supervision et observabilité', i:'📈',
      d:'Métriques, traces et logs d\'une appli distribuée', tags:['Grafana','OpenTelemetry','SRE'],
      pitch:'Un vrai tableau de bord en direct : déclenchez une panne, l\'alerte sonne, remontez la trace jusqu\'au coupable.'},
    {id:'pilotage', href:'pages/pilotage-projets.html', label:'Pilotage de projets', lv:'Bac+5', cat:'projet', theme:'Management du SI', i:'🧭',
      d:'Portefeuille, météo des projets et RGPD', tags:['DSI','PMO','RGPD'],
      pitch:'Dans la peau d\'un DSI : un budget, huit projets, des imprévus… et un fichier clients à rendre conforme au RGPD.'},

    /* ---------- Pratique ---------- */
    {id:'plan', href:'pages/plan-campus.html', label:'Campus', title:'Plan du campus', theme:'Le campus', i:'📍',
      d:'Le plan du campus et où manger', tags:['Pratique'],
      pitch:'Le CESI vu du dessus : cafétéria, food truck, resto U, Leclerc… et le parking (limité !).'},
  ];

  // Numérotation automatique : toutes les pages sauf l'accueil, dans l'ordre du parcours.
  let n = 0;
  PO.PAGES = Object.freeze(PAGES.map((p) => Object.freeze(
    p.id === 'accueil' ? p : { ...p, n: String(++n).padStart(2, '0') }
  )));

  /** Démos pédagogiques (avec un niveau), hors pages pratiques. */
  PO.DEMOS = PO.PAGES.filter((p) => p.lv);
  PO.LEVELS = ['Bac+1', 'Bac+2', 'Bac+3', 'Bac+4', 'Bac+5'];

  /** Familles de démos : filtres « par thème » de l'accueil. */
  PO.CATEGORIES = Object.freeze([
    { id: 'dev', label: 'Développement', i: '💻' },
    { id: 'data', label: 'Données', i: '🗄️' },
    { id: 'projet', label: 'Conception & projet', i: '📐' },
    { id: 'qualite', label: 'Qualité & sécurité', i: '🛡️' },
    { id: 'infra', label: 'Systèmes, cloud & DevOps', i: '☁️' },
    { id: 'outils', label: 'Outils du développeur', i: '🧰' },
  ]);

  /**
   * Sélection d'origine du mode présentation : les modules demandés au départ du projet.
   * L'ordre suit le registre. Modifiable depuis l'accueil (« Choisir les modules »).
   */
  PO.PRESENTATION_DEFAULT = Object.freeze(['simu', 'archi', 'mobile', 'cicd', 'plan']);
})(window.PO);
