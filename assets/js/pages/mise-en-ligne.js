/**
 * Page : Démo 10 · Mise en ligne
 * Du serveur au cadenas HTTPS
 */
(function () {
  'use strict';

PO.shell('deploy');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$, esc} = PO;

/* ---------------- Partie 1 : 10 étapes ---------------- */
const S = [
 {t:'Louer un serveur', ic:'🖥️', ly:'os', host:'ordinateur-de-léa',
  p:'On loue un <b>VPS</b> (serveur privé virtuel) chez un hébergeur : OVHcloud, Scaleway, Hetzner… Quelques euros par mois pour 2 processeurs et 4 Go de mémoire. On choisit Ubuntu 24.04 LTS (support long terme).',
  why:'Le serveur est un ordinateur allumé 24h/24 dans un datacenter, avec une adresse IP publique.',
  c:['# Commande passée chez l\'hébergeur, e-mail reçu :','Serveur : vps-7f3a  ·  IP publique : 203.0.113.42','OS : Ubuntu 24.04 LTS  ·  Accès : root (clé SSH)']},
 {t:'Pointer le nom de domaine', ic:'🌐', dns:true, host:'ordinateur-de-léa',
  p:'Chez le registrar, on crée un enregistrement <b>DNS de type A</b> : « boutique.example → 203.0.113.42 ». C\'est l\'annuaire d\'Internet : il traduit un nom lisible en adresse IP.',
  why:'La propagation peut prendre de quelques minutes à quelques heures (TTL).',
  c:['$ dig +short boutique.example A','203.0.113.42','$ dig +short www.boutique.example','boutique.example.','203.0.113.42']},
 {t:'Se connecter en SSH', ic:'🔑', ly:'user', host:'ordinateur-de-léa',
  p:'On crée une <b>paire de clés</b> SSH (une privée qui ne quitte jamais notre PC, une publique copiée sur le serveur), puis un utilisateur <b>deploy</b> pour ne pas travailler en root.',
  why:'Une clé ed25519 est infiniment plus sûre qu\'un mot de passe, même long.',
  c:['$ ssh-keygen -t ed25519 -C "lea@cesi"','Your public key has been saved in ~/.ssh/id_ed25519.pub','$ ssh root@203.0.113.42','root@vps-7f3a:~# adduser deploy && usermod -aG sudo deploy','root@vps-7f3a:~# rsync -a ~/.ssh /home/deploy && chown -R deploy: /home/deploy/.ssh','$ ssh deploy@boutique.example','Welcome to Ubuntu 24.04.1 LTS']},
 {t:'Sécuriser le serveur', ic:'🧱', ly:'fw', ports:true, host:'deploy@vps-7f3a',
  p:'Mises à jour, <b>pare-feu ufw</b> qui n\'ouvre que SSH (22), HTTP (80) et HTTPS (443), connexion root et mots de passe interdits, et <b>fail2ban</b> qui bannit les robots qui tentent de deviner les accès.',
  why:'Un serveur neuf exposé sur Internet reçoit des tentatives d\'intrusion automatiques dans les minutes qui suivent.',
  c:['$ sudo apt update && sudo apt upgrade -y','$ sudo ufw default deny incoming','$ sudo ufw allow OpenSSH && sudo ufw allow 80,443/tcp','$ sudo ufw enable','Firewall is active and enabled on system startup','# /etc/ssh/sshd_config → PermitRootLogin no, PasswordAuthentication no','$ sudo systemctl restart ssh','$ sudo apt install -y fail2ban unattended-upgrades','$ sudo fail2ban-client status sshd','|- Currently banned: 3   (déjà 3 robots bloqués !)']},
 {t:'Installer Docker', ic:'🐳', ly:'docker', host:'deploy@vps-7f3a',
  p:'On installe <b>Docker Engine</b> et le plugin <b>Compose</b> depuis le dépôt officiel. L\'application tournera dans des conteneurs, exactement comme sur le PC du développeur.',
  why:'Plus de « ça marche chez moi » : l\'environnement est le même partout.',
  c:['$ curl -fsSL https://get.docker.com | sudo sh','$ sudo usermod -aG docker deploy','$ docker --version','Docker version 27.4.1','$ docker compose version','Docker Compose version v2.32.1']},
 {t:'Récupérer l\'application', ic:'📁', ly:'app', host:'deploy@vps-7f3a',
  p:'On clone le dépôt Git (ou on récupère l\'image Docker publiée par la pipeline CI/CD) et on crée le fichier <b>.env</b> avec les secrets de production, qui n\'est jamais commité.',
  why:'Les mots de passe de production ne sont jamais dans le code.',
  c:['$ sudo mkdir -p /srv/boutique && sudo chown deploy: /srv/boutique','$ git clone https://github.com/cesi/boutique.git /srv/boutique','$ cd /srv/boutique && cp .env.example .env && nano .env','# DATABASE_URL=postgres://app:********@db:5432/boutique','$ chmod 600 .env']},
 {t:'Lancer les conteneurs', ic:'📦', ly:'ct', host:'deploy@vps-7f3a',
  p:'<b>docker compose up -d</b> démarre l\'application et sa base de données. L\'appli écoute sur le port 3000, mais <b>uniquement en local</b> : personne ne peut l\'atteindre directement depuis Internet.',
  why:'Seul Nginx sera exposé : il protège l\'application.',
  c:['$ docker compose up -d --build','[+] Running 3/3',' ✔ Network boutique_default  Created',' ✔ Container boutique-db-1   Healthy',' ✔ Container boutique-app-1  Started','$ curl -s localhost:3000/health','{"status":"ok","db":"up"}']},
 {t:'Configurer Nginx', ic:'🔀', ly:'nginx', web:'http', host:'deploy@vps-7f3a',
  p:'<b>Nginx</b> sert de <b>reverse proxy</b> : il reçoit les visiteurs sur le port 80 et transmet leurs requêtes à l\'appli sur le port 3000. Il gère aussi la compression, le cache et les limites.',
  why:'C\'est le portier : une seule porte d\'entrée, bien gardée.',
  c:['$ sudo apt install -y nginx','$ sudo nano /etc/nginx/sites-available/boutique','server {','    listen 80;','    server_name boutique.example www.boutique.example;','    location / {','        proxy_pass http://127.0.0.1:3000;','        proxy_set_header Host $host;','        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;','    }','}','$ sudo ln -s /etc/nginx/sites-available/boutique /etc/nginx/sites-enabled/','$ sudo nginx -t && sudo systemctl reload nginx','nginx: configuration file /etc/nginx/nginx.conf test is successful']},
 {t:'Activer HTTPS', ic:'🔒', ly:'tls', web:'https', host:'deploy@vps-7f3a',
  p:'<b>Certbot</b> obtient un certificat gratuit auprès de <b>Let\'s Encrypt</b>, configure Nginx pour HTTPS et redirige HTTP vers HTTPS. Le certificat dure 90 jours et se renouvelle tout seul.',
  why:'Sans HTTPS, les mots de passe circulent en clair et le navigateur affiche « Non sécurisé ».',
  c:['$ sudo snap install --classic certbot','$ sudo certbot --nginx -d boutique.example -d www.boutique.example','Requesting a certificate for boutique.example and www.boutique.example','Successfully received certificate.','Deploying certificate … Successfully deployed','Congratulations! You have successfully enabled HTTPS on https://boutique.example','$ sudo certbot renew --dry-run','Congratulations, all simulated renewals succeeded']},
 {t:'Surveiller et sauvegarder', ic:'📈', ly:'mon', host:'deploy@vps-7f3a',
  p:'Le site est en ligne ! Il reste à le <b>surveiller</b> (une sonde qui alerte si le site tombe), lire les <b>logs</b>, et <b>sauvegarder</b> la base chaque nuit, hors du serveur.',
  why:'Une sauvegarde qui n\'a jamais été restaurée n\'est pas une sauvegarde : on teste la restauration.',
  c:['$ docker compose logs -f --tail=20 app','app-1  | GET / 200 12ms','# crontab : sauvegarde chaque nuit à 3h','0 3 * * * docker compose exec -T db pg_dump -U app boutique | gzip > /backup/boutique-$(date +\\%F).sql.gz','$ curl -sI https://boutique.example | head -1','HTTP/2 200','# 🎉 Le site est en ligne, sécurisé et surveillé.']},
];
let done = 0, busy = false;
const stepHtml = () => S.map((s,i) => `<li data-i="${i}" class="${i<done?'done':''} ${i===done?'cur':''}"><span class="n">${i+1}</span><span>${s.ic} ${s.t}</span></li>`).join('');
function render(){
  $('#stepList').innerHTML = stepHtml(); $('#cnt').textContent = done + '/10';
  const s = S[Math.min(done, S.length - 1)], fin = done >= S.length;
  $('#expl').innerHTML = fin ? `<h3>🎉 Le site est en ligne</h3><p>Vous avez suivi toutes les étapes d'une vraie mise en production. Dans une entreprise, les étapes 5 à 9 sont automatisées par la <a href="cicd.html">pipeline CI/CD</a>.</p>` :
    `<span class="tag">Étape ${done+1} / 10</span><h3 style="margin-top:8px">${s.ic} ${s.t}</h3><p>${s.p}</p><p class="why">💡 ${s.why}</p>`;
  $('#next').textContent = fin ? '✓ Terminé' : `▶ Exécuter l'étape ${done+1}`; $('#next').disabled = fin || busy; $('#all').disabled = fin || busy;
  $('#prompt').textContent = fin ? 'deploy@vps-7f3a' : s.host;
}
function ports(){
  const fw = done >= 4, tls = done >= 9, ng = done >= 8;
  const P = [['22 SSH', !fw || true], ['80 HTTP', ng], ['443 HTTPS', tls], ['3000 appli', false], ['5432 postgres', false]];
  $('#ports').innerHTML = !fw ? '<span class="open">tous les ports (pas de pare-feu !)</span>' : P.map(([l,o]) => `<span class="${o?'open':'closed'}">${l}</span>`).join('');
}
function web(){
  const url = $('#urlT'), lock = $('#lock'), pg = $('#pg');
  if (done >= 9){ lock.textContent = '🔒'; url.textContent = 'https://boutique.example'; pg.className = 'pg live'; pg.innerHTML = '<div><b>🍷 La boutique</b><br>En ligne · HTTPS · certificat valide</div>'; }
  else if (done >= 8){ lock.textContent = '⚠️'; url.textContent = 'http://boutique.example'; pg.className = 'pg'; pg.innerHTML = '<div><b style="font:400 20px var(--fd)">🍷 LA BOUTIQUE</b><br><small style="color:var(--ko)">Non sécurisé : connexion en clair</small></div>'; }
  else if (done >= 2){ lock.textContent = '⚠️'; url.textContent = 'boutique.example'; pg.className = 'pg err'; pg.innerHTML = 'Impossible de se connecter<br><small>ERR_CONNECTION_REFUSED (rien n\'écoute encore)</small>'; }
  else { lock.textContent = '⚠️'; url.textContent = 'boutique.example'; pg.className = 'pg err'; pg.innerHTML = 'Ce site est inaccessible<br><small>DNS_PROBE_FINISHED_NXDOMAIN</small>'; }
  const on = done >= 2;
  $('#dnsA').lastElementChild.className = on ? '' : 'off'; $('#dnsA').lastElementChild.textContent = on ? '203.0.113.42' : '(aucun)';
  $('#dnsW').lastElementChild.className = on ? '' : 'off'; $('#dnsW').lastElementChild.textContent = on ? 'boutique.example' : '(aucun)';
}
function server(){ S.forEach((s,i) => { if (s.ly) $('#ly-' + s.ly).classList.toggle('on', i < done); }); }
const lineCls = l => l.startsWith('$') || l.startsWith('root@') ? 'p' : l.startsWith('#') ? 'yy' : /successful|Successfully|Congratulations|✔|Healthy|Started|active|ok"|200/.test(l) ? 'g' : 'c';
async function exec(i, fast){
  const s = S[i]; $('#prompt').textContent = s.host;
  const o = $('#out'); if (!fast) o.innerHTML = '';
  else o.insertAdjacentHTML('beforeend', `<div class="m">── étape ${i+1} : ${esc(s.t)} ──</div>`);
  await PO.type(o, s.c.map(l => ({t:l, c:lineCls(l), type: !fast && (l.startsWith('$') || l.startsWith('root@')), d: fast ? 40 : 160})));
  done = i + 1;
  if (s.ly){ const el = $('#ly-' + s.ly); el.classList.add('on', 'flash'); setTimeout(() => el.classList.remove('flash'), 1400); }
  web(); ports(); server(); render();
}
$('#next').addEventListener('click', async () => { if (busy || done >= S.length) return; busy = true; render(); await exec(done); busy = false; render(); });
$('#all').addEventListener('click', async () => { if (busy) return; busy = true; render(); $('#out').innerHTML = ''; while (done < S.length) await exec(done, true); busy = false; render(); });
$('#resetS').addEventListener('click', () => { if (busy) return; done = 0; $('#out').innerHTML = '<span class="m"># Prêt. Cliquez sur « Exécuter l\'étape 1 ».</span>'; web(); ports(); server(); render(); });
$('#stepList').addEventListener('click', async e => { const li = e.target.closest('li'); if (!li || busy) return; const t = +li.dataset.i;
  if (t < done){ done = t; web(); ports(); server(); render(); return; }
  busy = true; render(); while (done < t) await exec(done, true); busy = false; render(); });
$('#copy').addEventListener('click', async () => {
  const s = S[Math.max(0, done - 1)], txt = s.c.filter(l => l.startsWith('$')).map(l => l.slice(2)).join('\n') || s.c.join('\n');
  try { await navigator.clipboard.writeText(txt); $('#copy').textContent = '✓ Copié'; } catch(e){ $('#copy').textContent = 'Impossible'; }
  setTimeout(() => $('#copy').textContent = 'Copier', 1600);
});
$('#out').innerHTML = '<span class="m"># Prêt. Cliquez sur « Exécuter l\'étape 1 ».</span>';
web(); ports(); server(); render();

/* ---------------- Partie 2 : trajet d'une requête ---------------- */
const flow = new PO.Flow($('#jsvg'), {
  zones:[{x:375,y:40,w:610,h:400,l:'VPS 203.0.113.42'}],
  nodes:{
    nav:{x:20,y:175,w:170,h:120,i:'🧑‍💻',t:'Navigateur',s:['boutique.example'],c:'#2f6fde'},
    dns:{x:120,y:345,w:190,h:90,i:'📖',t:'Serveur DNS',s:['résolveur 1.1.1.1'],c:'#7d70b5'},
    fw:{x:400,y:175,w:150,h:120,i:'🧱',t:'Pare-feu',s:['ufw · 80 · 443'],c:'#e0393e'},
    ngx:{x:600,y:175,w:160,h:120,i:'🔀',t:'Nginx',s:['TLS · proxy'],c:'#009639'},
    app:{x:810,y:90,w:155,h:110,i:'⚙️',t:'Appli',s:['conteneur :3000'],c:'#FBE216'},
    db:{x:810,y:290,w:155,h:110,i:'🗄️',t:'PostgreSQL',s:['conteneur :5432'],c:'#17914f'}},
  edges:[['nav','dns'],['nav','fw'],['fw','ngx'],['ngx','app'],['app','db']]});
const H = (f,t,l,c,ms,txt,bad) => ({f,t,l,c,ms,txt,bad});
const JR = {
 ok:[H('nav','dns','boutique.example ?','#7d70b5',12,'1. Le navigateur demande au DNS l\'adresse IP de boutique.example.'),
     H('dns','nav','203.0.113.42','#7d70b5',8,'2. Le DNS répond avec l\'IP du serveur (enregistrement A de l\'étape 2).'),
     H('nav','fw','TCP SYN :443','#2f6fde',20,'3. Connexion TCP vers le port 443. Le pare-feu laisse passer : le port est ouvert.'),
     H('fw','ngx','TLS ClientHello','#2f6fde',4,'4. Poignée de main TLS : Nginx présente le certificat Let\'s Encrypt, le cadenas s\'affiche.'),
     H('ngx','nav','certificat ✓','#17914f',18,null),
     H('nav','ngx','GET / (chiffré)','#2f6fde',20,'5. La requête HTTP part, chiffrée, jusqu\'à Nginx.'),
     H('ngx','app','proxy_pass :3000','#009639',1,'6. Nginx transmet la requête à l\'appli, dans son conteneur.'),
     H('app','db','SELECT produits','#ef8a00',3,'7. L\'appli lit les produits dans PostgreSQL.'),
     H('db','app','12 lignes','#17914f',2,null),
     H('app','ngx','HTML 200','#17914f',6,'8. L\'appli génère la page et la renvoie à Nginx.'),
     H('ngx','nav','200 OK 🔒','#17914f',22,'9. Nginx compresse et renvoie la page au navigateur. Affichée !')],
 dns:[H('nav','dns','boutique.example ?','#7d70b5',12,'1. Le navigateur demande l\'IP au DNS…'),
      H('dns','nav','NXDOMAIN','#e0393e',8,'2. ✗ Le DNS ne connaît pas encore ce nom (enregistrement trop récent ou erreur de saisie). Le navigateur ne sait même pas où aller.',true)],
 fw:[H('nav','dns','boutique.example ?','#7d70b5',12,'1. Le DNS répond correctement…'),
     H('dns','nav','203.0.113.42','#7d70b5',8,null),
     H('nav','fw','TCP SYN :443','#2f6fde',30000,'2. ✗ Le pare-feu bloque le port 443 (oubli de « ufw allow 443 »). Aucun refus, aucune réponse : le navigateur attend… ERR_CONNECTION_TIMED_OUT.',true)],
 app:[H('nav','dns','boutique.example ?','#7d70b5',12,'1. DNS OK.'),
      H('dns','nav','203.0.113.42','#7d70b5',8,null),
      H('nav','fw','TCP SYN :443','#2f6fde',20,'2. Pare-feu OK.'),
      H('fw','ngx','TLS + GET /','#2f6fde',24,'3. TLS OK, la requête arrive à Nginx.'),
      H('ngx','app','proxy_pass :3000','#009639',1,'4. ✗ Nginx essaie de joindre l\'appli… mais son conteneur est arrêté (crash).',true),
      H('ngx','nav','502 Bad Gateway','#e0393e',5,'5. Nginx répond « 502 Bad Gateway » : le portier est là, mais il n\'y a personne derrière. Réflexe : docker compose logs app.',true)],
};
let jBusy = false;
$('#jbar').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || jBusy) return; jBusy = true;
  $$('#jbar button').forEach(x => x.disabled = true);
  const seq = JR[b.dataset.j]; let ms = 0, li = -1;
  const texts = seq.filter(h => h.txt);
  $('#journeyTxt').innerHTML = texts.map(h => `<li>${esc(h.txt)}</li>`).join('');
  flow.draw();
  for (const h of seq){
    if (h.txt){ li++; $$('#journeyTxt li').forEach((x,k) => x.className = k < li ? 'done' : k === li ? (h.bad ? 'bad' : 'cur') : ''); $('#jN').textContent = h.bad ? '✗ Panne' : 'Étape ' + (li+1); $('#jT').textContent = h.txt; }
    if (h.ms >= 30000){ flow.nodeEl.fw.classList.add('down'); flow.say('fw', '🚫 paquet ignoré', '#e0393e', 1400); await PO.sleep(1500); ms = 30000; $('#jMs').textContent = '… 30 000 ms (délai dépassé)'; break; }
    await flow.hop(h.f, h.t, h.l, h.c); ms += h.ms; $('#jMs').textContent = ms + ' ms';
    if (h.bad && h.t === 'app') flow.nodeEl.app.classList.add('down');
  }
  if (b.dataset.j === 'ok'){ $('#jN').textContent = '✓'; $('#jT').textContent = `Page affichée en ${ms} ms : neuf échanges, plus vite qu'un clignement d'œil (≈ 150 ms).`; $$('#journeyTxt li').forEach(x => x.className = 'done'); }
  jBusy = false; $$('#jbar button').forEach(x => x.disabled = false);
});
$('#journeyTxt').innerHTML = '<li>Choisissez un trajet pour voir chaque étape expliquée.</li>';
})();
