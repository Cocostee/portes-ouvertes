/**
 * Page : Mobile & Docker
 * Appli mobile, API Node.js et conteneurs
 */
(function () {
  'use strict';

PO.shell('mobile');
PO.speedControl(PO.$('[data-speed]'));
const {$, $$, esc} = PO;
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  $$('#tabs button').forEach(x => x.classList.toggle('on', x === b)); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.p)); PO.drawLanes($('#mstage')); });

/* ---------- code réel (simplifié) ---------- */
const CODE = {
 'login.tsx': `<span class="c">// app/(auth)/login.tsx : écran de connexion</span>
<span class="k">const</span> onSubmit = <span class="k">async</span> () => {
<span class="hl">  <span class="k">const</span> { data } = <span class="k">await</span> api.<span class="f">post</span>(<span class="s">"/auth/login"</span>, { email, password });</span>
<span class="hl">  <span class="k">await</span> SecureStore.<span class="f">setItemAsync</span>(<span class="s">"token"</span>, data.token);</span>
  router.<span class="f">replace</span>(<span class="s">"/books"</span>);
};`,
 'auth.routes.ts': `<span class="c">// src/routes/auth.routes.ts : API Node.js + Express</span>
<span class="k">import</span> { Router } <span class="k">from</span> <span class="s">"express"</span>;
<span class="k">import</span> jwt <span class="k">from</span> <span class="s">"jsonwebtoken"</span>;
<span class="k">import</span> argon2 <span class="k">from</span> <span class="s">"argon2"</span>;

<span class="k">export const</span> authRoutes = <span class="f">Router</span>();
<span class="hl">authRoutes.<span class="f">post</span>(<span class="s">"/login"</span>, <span class="k">async</span> (req, res) => {</span>
<span class="hl">  <span class="k">const</span> user = <span class="k">await</span> AuthService.<span class="f">findByEmail</span>(req.body.email);</span>
<span class="hl">  <span class="k">const</span> ok = user && <span class="k">await</span> argon2.<span class="f">verify</span>(user.hash, req.body.password);</span>
  <span class="k">if</span> (!ok) <span class="k">return</span> res.<span class="f">status</span>(<span class="n">401</span>).<span class="f">json</span>({ error: <span class="s">"Identifiants invalides"</span> });
<span class="hl">  res.<span class="f">json</span>({ token: jwt.<span class="f">sign</span>({ sub: user.id }, process.env.JWT_SECRET) });</span>
});`,
 'api.ts': `<span class="c">// lib/api.ts : client HTTP de l'appli</span>
<span class="k">export const</span> api = axios.<span class="f">create</span>({ baseURL: API_URL });

<span class="c">// avant CHAQUE requête : on ajoute le jeton</span>
api.interceptors.request.<span class="f">use</span>(<span class="k">async</span> (config) => {
<span class="hl">  <span class="k">const</span> token = <span class="k">await</span> SecureStore.<span class="f">getItemAsync</span>(<span class="s">"token"</span>);</span>
<span class="hl">  <span class="k">if</span> (token) config.headers.Authorization = <span class="s">\`Bearer \${token}\`</span>;</span>
  <span class="k">return</span> config;
});`,
 'books.tsx': `<span class="c">// app/books.tsx : liste avec React Query</span>
<span class="hl"><span class="k">const</span> { data, isLoading } = <span class="f">useQuery</span>({</span>
<span class="hl">  queryKey: [<span class="s">"books"</span>],</span>
<span class="hl">  queryFn: () => api.<span class="f">get</span>(<span class="s">"/books"</span>).<span class="f">then</span>(r => r.data),</span>
});

<span class="k">const</span> add = <span class="f">useMutation</span>({
  mutationFn: (b) => api.<span class="f">post</span>(<span class="s">"/books"</span>, b),
  onSuccess: () => qc.<span class="f">invalidateQueries</span>({ queryKey: [<span class="s">"books"</span>] }),
});`,
 'books.routes.ts': `<span class="c">// src/routes/books.routes.ts : Express + TypeScript</span>
<span class="k">export const</span> booksRoutes = <span class="f">Router</span>();

<span class="c">// middleware : s'exécute avant chaque route /books</span>
<span class="hl">booksRoutes.<span class="f">use</span>((req, res, next) => {</span>
<span class="hl">  <span class="k">const</span> token = req.headers.authorization?.<span class="f">split</span>(<span class="s">" "</span>)[<span class="n">1</span>];</span>
<span class="hl">  <span class="k">try</span> { req.user = jwt.<span class="f">verify</span>(token, process.env.JWT_SECRET); <span class="f">next</span>(); }</span>
<span class="hl">  <span class="k">catch</span> { res.<span class="f">status</span>(<span class="n">401</span>).<span class="f">json</span>({ error: <span class="s">"Non autorisé"</span> }); }</span>
});

booksRoutes.<span class="f">get</span>(<span class="s">"/"</span>, bookController.index);
booksRoutes.<span class="f">post</span>(<span class="s">"/"</span>, <span class="f">validate</span>(z.<span class="f">object</span>({
  title: z.<span class="f">string</span>(),
  publishedYear: z.<span class="f">number</span>().<span class="f">optional</span>(),
  authorId: z.<span class="f">number</span>(),
})), bookController.store);`,
 'book.service.ts': `<span class="c">// src/services/book.service.ts : Drizzle ORM</span>
<span class="k">export const</span> BookService = {
  <span class="f">list</span>: (userId) =>
    db.<span class="f">select</span>().<span class="f">from</span>(books).<span class="f">where</span>(<span class="f">eq</span>(books.userId, userId)),

<span class="hl">  <span class="f">create</span>: (data, userId) =></span>
<span class="hl">    db.<span class="f">insert</span>(books).<span class="f">values</span>({ ...data, userId }).<span class="f">returning</span>(),</span>
};
<span class="c">// SQL généré : INSERT INTO books (title, author_id, user_id) VALUES (?, ?, ?) RETURNING *</span>`,
};
let curCode = 'login.tsx';
function showCode(name, note){
  curCode = name;
  $('#codeTabs').innerHTML = Object.keys(CODE).map(k => `<button type="button" class="${k===name?'on':''}" data-k="${k}">${k}</button>`).join('');
  $('#code').innerHTML = CODE[name]; if (note) $('#codeNote').innerHTML = note;
}
$('#codeTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showCode(b.dataset.k); });

/* ---------- état de l'appli ---------- */
const COLORS = ['#7d70b5','#e0393e','#17914f','#2f6fde','#ef8a00','#526E7A'];
let books, token, busy = false;
const T = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOjQyfQ.k9Xr2';
function cap(n, t){ $('#capN').textContent = n; $('#capT').textContent = t; }
function lit(...ids){ $$('.layer').forEach(l => l.classList.toggle('on', ids.includes(l.id))); }
const pk = (a, b, label, col, arc) => PO.lanePacket($('#mstage'), a, b, label, col, arc < 0 ? 'req' : 'res');
PO.lanes($('#mstage'), [['.phone','#L-api'], ['#L-api','#L-guard'], ['#L-guard','#L-svc'], ['#L-svc','#L-orm'], ['#L-orm','#L-db']]);
const down = async (ids, col) => { for (let i = 0; i < ids.length - 1; i++){ lit(ids[i+1]); await pk('#' + ids[i], '#' + ids[i+1], '', col, -1); } };
const up = async (ids, label, col) => { for (let i = ids.length - 1; i > 0; i--){ lit(ids[i-1]); await pk('#' + ids[i], '#' + ids[i-1], i === 1 ? label : '', col, 1); } };

function resetApp(){
  books = [{t:'Le Petit Prince', a:'Saint-Exupéry', y:1943}, {t:'Clean Code', a:'Robert C. Martin', y:2008}];
  token = null; lit(); $('#tok').textContent = 'aucun : pas connecté'; $('#dbRows').textContent = books.length + ' livres';
  $$('#mstage .pk').forEach(e => e.remove());
  screenLogin(); cap('Étape 1', 'Connectez-vous dans le téléphone (les champs sont déjà remplis).');
  showCode('login.tsx', 'Le code affiché est celui qui s\'exécute à l\'étape en cours (extrait simplifié du vrai projet).');
}
const shell = (title, sub, body) => `<div class="sbar"><span>9:41</span><span class="sicons" aria-hidden="true"><span class="sig"><i></i><i></i><i></i><i></i></span><span class="wifi"></span><span class="bat"><i></i></span></span></div><div class="appbar"><h4>${title}</h4><small>${sub}</small></div><div class="scr">${body}</div><div class="toast" id="toast"></div>`;
function toast(t){ const el = $('#toast'); if (!el) return; el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2200); }
function screenLogin(){
  $('#screen').innerHTML = shell('Ma bibliothèque', 'Connexion', `<div style="text-align:center;font-size:54px;margin:10px 0">📚</div>
    <label class="fld">E-mail<input id="em" value="lea@cesi.fr" autocomplete="off"></label>
    <label class="fld">Mot de passe<input id="pw" type="password" value="motdepasse"></label>
    <button type="button" class="mbtn" id="login">Se connecter</button>
    <p class="muted" style="font-size:11px;text-align:center;margin:0">Démo : aucune donnée n'est envoyée.</p>`);
  $('#login').addEventListener('click', login);
}
function screenBooks(loading){
  $('#screen').innerHTML = shell('Mes livres', 'Connectée : lea@cesi.fr', loading ? '<div class="skel"></div><div class="skel"></div>' :
    books.map((b,i) => `<div class="book ${b.fresh?'new':''}"><div class="cov" style="background:${COLORS[i%COLORS.length]}">${esc(b.t[0])}</div><div>${esc(b.t)}<small>${esc(b.a)} · ${b.y||'?'}</small></div></div>`).join('') +
    `<div style="border-top:1px solid var(--line);padding-top:10px;display:flex;flex-direction:column;gap:8px">
      <label class="fld">Nouveau livre<input id="nt" value="Dune"></label>
      <button type="button" class="mbtn" id="add">＋ Ajouter</button>
      <button type="button" class="mbtn k" id="nojwt" title="Que se passe-t-il sans jeton ?">Tester sans jeton 🚫</button></div>`);
  books.forEach(b => delete b.fresh);
  if (!loading){ $('#add').addEventListener('click', addBook); $('#nojwt').addEventListener('click', noToken); }
}
async function guard(fn){ if (busy) return; busy = true; $$('#screen button').forEach(b => b.disabled = true); try { await fn(); } finally { busy = false; lit(); $$('#screen button').forEach(b => b.disabled = false); } }

const login = () => guard(async () => {
  cap('Connexion', 'L\'appli envoie l\'e-mail et le mot de passe à l\'API (POST /auth/login).'); showCode('login.tsx');
  lit('L-api'); await pk('.phone', '#L-api', 'POST /auth/login', '#2f6fde', -40);
  showCode('auth.routes.ts', 'Le mot de passe n\'est jamais stocké en clair : la base garde une <b>empreinte argon2</b>, on compare les empreintes.');
  cap('Vérification', 'L\'API cherche l\'utilisateur en base et vérifie le mot de passe avec argon2.');
  await down(['L-api','L-svc','L-orm','L-db'], '#526E7A');
  await up(['L-api','L-svc','L-orm','L-db'], 'utilisateur', '#17914f');
  cap('Jeton', 'Mot de passe correct : l\'API signe un jeton JWT et le renvoie à l\'appli.');
  await pk('#L-api', '.phone', '200 · { token }', '#17914f', 40);
  token = T; $('#tok').innerHTML = `<b>${T.split('.')[0]}</b>.${T.split('.')[1]}.<span style="color:var(--ko)">${T.split('.')[2]}</span>`;
  showCode('login.tsx', 'Le jeton est rangé dans <b>SecureStore</b> (le coffre-fort chiffré du téléphone), pas dans une simple variable.');
  await PO.sleep(600); await loadBooks();
});
async function loadBooks(){
  screenBooks(true); showCode('books.tsx', 'React Query gère le chargement, le cache et le rechargement automatique.');
  cap('Liste', 'React Query appelle GET /books. L\'intercepteur axios ajoute « Authorization: Bearer … ».');
  await PO.sleep(400); showCode('api.ts');
  lit('L-api'); await pk('.phone', '#L-api', 'GET /books + Bearer', '#2f6fde', -40);
  showCode('books.routes.ts', 'Le <b>middleware</b> s\'exécute avant chaque route /books : pas de jeton valide, pas de données.');
  lit('L-guard'); await pk('#L-api', '#L-guard', '', '#7d70b5', -1);
  cap('Jeton valide', 'Le jeton est vérifié : on sait que c\'est Léa (sub = 42). On lit SES livres.');
  await down(['L-guard','L-svc','L-orm','L-db'], '#526E7A');
  await up(['L-api','L-guard','L-svc','L-orm','L-db'], books.length + ' livres', '#17914f');
  await pk('#L-api', '.phone', '200 · [ ' + books.length + ' livres ]', '#17914f', 40);
  screenBooks(false); cap('Étape 2', 'Connectée ! Ajoutez un livre, ou testez une requête sans jeton.');
}
const addBook = () => guard(async () => {
  const title = ($('#nt').value || 'Sans titre').trim().slice(0, 40);
  showCode('books.tsx', '<b>useMutation</b> envoie le livre ; en cas de succès on invalide le cache « books » pour recharger la liste.');
  cap('Ajout', `POST /books avec { title: "${title}", authorId: 3 } et le jeton.`);
  lit('L-api'); await pk('.phone', '#L-api', 'POST /books', '#2f6fde', -40);
  showCode('books.routes.ts', 'L\'API <b>valide le corps</b> de la requête avec zod : un titre manquant donnerait une erreur 400.');
  lit('L-guard'); await pk('#L-api', '#L-guard', '', '#7d70b5', -1);
  showCode('book.service.ts', 'Drizzle traduit l\'appel TypeScript en requête SQL <b>INSERT … RETURNING</b>.');
  cap('Insertion', 'Le service insère le livre via Drizzle dans SQLite.');
  await down(['L-guard','L-svc','L-orm','L-db'], '#ef8a00');
  books.push({t:title, a:'Frank Herbert', y:1965, fresh:true}); $('#dbRows').textContent = books.length + ' livres';
  await up(['L-api','L-guard','L-svc','L-orm','L-db'], 'id ' + (books.length + 40), '#17914f');
  await pk('#L-api', '.phone', '201 Created', '#17914f', 40);
  cap('Rechargement', 'Succès : React Query invalide le cache et recharge la liste automatiquement.');
  showCode('books.tsx'); lit('L-api'); await pk('.phone', '#L-api', 'GET /books', '#2f6fde', -40);
  await pk('#L-api', '.phone', '200 · [ ' + books.length + ' livres ]', '#17914f', 40);
  screenBooks(false); toast('✓ « ' + title + ' » ajouté');
  cap('Étape 3', 'Le livre apparaît. Essayez maintenant « Tester sans jeton ».');
});
const noToken = () => guard(async () => {
  showCode('books.routes.ts', 'Sans jeton, le <b>middleware</b> coupe la requête avant même d\'appeler le service : la base n\'est jamais touchée.');
  cap('Sans jeton', 'On envoie GET /books SANS l\'en-tête Authorization…');
  lit('L-api'); await pk('.phone', '#L-api', 'GET /books (sans jeton)', '#8b9099', -40);
  lit('L-guard'); await pk('#L-api', '#L-guard', '', '#7d70b5', -1);
  cap('Refusé', 'Pas de jeton : 401 « Non autorisé ». Les données sont protégées.');
  await pk('#L-guard', '.phone', '401 Non autorisé', '#e0393e', 40);
  toast('✗ 401 · Non autorisé'); cap('✓', 'Vous avez vu toute l\'appli. Passez à la partie 2 : Docker.');
});
$('#resetApp').addEventListener('click', () => { if (!busy) resetApp(); });
resetApp();

/* ---------- Partie 2 : course VM vs conteneurs ---------- */
const APPS = ['API', 'Base', 'Front'];
function raceReset(){
  $('#vms').innerHTML = APPS.map(a => `<div class="vm"><div class="app">${a}</div><div class="gos">OS invité complet</div><div class="bar"><i></i></div></div>`).join('');
  $('#cts').innerHTML = APPS.map(a => `<div class="ct"><div class="app">${a}</div><div class="bar"><i></i></div></div>`).join('');
  ['VM','CT'].forEach(k => { $('#t'+k).textContent = '0,0 s'; $('#r'+k).textContent = '0 Go'; $('#rb'+k).style.width = '0'; });
  $('#race').disabled = false;
}
async function lane(kind, sel, total, ram){
  const els = $$(sel), t0 = performance.now(), dur = total * 1000 / PO.speed;
  return new Promise(res => { const f = now => {
    const q = Math.min(1, (now - t0) / dur);
    els.forEach((e, i) => { const qi = Math.min(1, Math.max(0, q * 1.15 - i * .07)); e.querySelector('.bar i').style.width = qi * 100 + '%'; if (qi >= 1) e.classList.add('run'); });
    $('#t'+kind).textContent = (q * total * (kind === 'VM' ? 12 : 1)).toFixed(1).replace('.', ',') + ' s';
    $('#r'+kind).textContent = (q * ram).toFixed(1).replace('.', ',') + ' Go'; $('#rb'+kind).style.width = (q * ram / 16 * 100) + '%';
    if (q < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
}
$('#race').addEventListener('click', async () => { $('#race').disabled = true; raceReset(); $('#race').disabled = true;
  await Promise.all([lane('VM', '#vms .vm', 6, 6), lane('CT', '#cts .ct', .9, .4)]); $('#race').disabled = false; });
$('#raceReset').addEventListener('click', raceReset);
raceReset();

/* ---------- docker compose ---------- */
$('#compose').innerHTML = `<span class="c"># docker-compose.yml (projet Symfony)</span>
<span class="k">services</span>:
  <span class="f">php</span>:
    <span class="k">build</span>: <span class="s">./docker/php</span>          <span class="c"># Dockerfile PHP-FPM</span>
    <span class="k">volumes</span>:
      - <span class="s">.:/var/www</span>                <span class="c"># le code monté dans le conteneur</span>
    <span class="k">command</span>: <span class="s">sh -c "chown -R www-data:www-data var && php-fpm"</span>

  <span class="f">nginx</span>:
    <span class="k">image</span>: <span class="s">nginx:alpine</span>             <span class="c"># image officielle, très légère</span>
    <span class="k">ports</span>:
      - <span class="s">"8090:80"</span>                <span class="c"># localhost:8090 → port 80 du conteneur</span>
    <span class="k">volumes</span>:
      - <span class="s">./docker/nginx/default.conf:/etc/nginx/conf.d/default.conf</span>
    <span class="k">depends_on</span>:
      - <span class="s">php</span>`;
let upping = false;
$('#up').addEventListener('click', async () => { if (upping) return; upping = true; $('#up').disabled = true;
  const o = $('#tout'); o.innerHTML = '';
  await PO.type(o, [
    {t:'$ docker compose up -d', c:'p', type:true, d:300},
    {t:'[+] Building 18.4s (9/9) FINISHED', c:'m'},
    {t:' => [php 1/4] FROM docker.io/library/php:8.3-fpm', c:'m'},
    {t:' => [php 2/4] RUN docker-php-ext-install pdo_mysql intl opcache', c:'m', d:400},
    {t:' => [php 3/4] COPY --from=composer /usr/bin/composer /usr/bin/', c:'m'},
    {t:' => [php 4/4] WORKDIR /var/www', c:'m'},
    {t:'[+] Pulling nginx:alpine … done', c:'b', d:350},
    {t:'[+] Running 3/3', c:'c'},
    {t:' ✔ Network projet_default    Created', c:'g'},
    {t:' ✔ Container projet-php-1    Started', c:'g', d:250},
    {t:' ✔ Container projet-nginx-1  Started', c:'g', d:300},
    {t:'$ docker compose ps', c:'p', type:true},
    {t:'NAME             IMAGE          STATUS        PORTS', c:'yy'},
    {t:'projet-php-1     projet-php     Up 3 seconds  9000/tcp', c:'c'},
    {t:'projet-nginx-1   nginx:alpine   Up 2 seconds  0.0.0.0:8090->80/tcp', c:'c'},
    {t:'$ curl -I http://localhost:8090', c:'p', type:true},
    {t:'HTTP/1.1 200 OK', c:'g'},
    {t:'Server: nginx/1.27.3', c:'m'},
    {t:'# ✓ Le site Symfony tourne, identique sur tous les PC de l\'équipe.', c:'yy'},
  ]);
  upping = false; $('#up').disabled = false; });
})();
