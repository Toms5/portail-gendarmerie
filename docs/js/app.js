// Application du site public. Le contenu des modules est demandé au serveur (jamais stocké ici).
const app = document.getElementById('app'), menu = document.getElementById('menu');
let status = null;
const ROM = ['I','II','III','IV','V','VI'];
// Image de couverture de chaque module sur l'accueil (dossier assets/images/)
const COVER = { 1:'corg.jpg', 2:'departementale.jpg', 3:'police-judiciaire.png', 4:'patrouille.jpg', 5:'gestes/garde-a-vous.jpg', 6:'levee-des-couleurs.jpg' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// <figure data-img="fichier"> devient une image, ou un emplacement propre indiquant le fichier à ajouter
function fillImages(root) {
  root.querySelectorAll('[data-img]').forEach(f => {
    const img = new Image(); img.alt = f.dataset.alt || ''; img.loading = 'lazy';
    img.onload = () => f.replaceChildren(img);
    img.onerror = () => { f.innerHTML = '<div class="ph">Image à ajouter :<br><code>assets/images/' + esc(f.dataset.img) + '</code></div>'; };
    img.src = 'assets/images/' + f.dataset.img;
  });
}
function buildMenu() {
  const h = location.hash;
  menu.innerHTML = `<a href="#/" class="${/^#?\/?$/.test(h) ? 'on' : ''}"><i>⌂</i>Accueil</a>` +
    status.modules.map((m, i) => `<a href="#/m/${m.id}" class="${h === '#/m/' + m.id ? 'on' : ''}"><i>${ROM[i] || i + 1}</i>${esc(m.title.split(' — ')[1] || m.title)}</a>`).join('');
}
function home() {
  const mods = status.modules.map((m, i) => `<a class="mod ${m.locked ? 'lock' : ''}" href="#/m/${m.id}"><figure data-img="${COVER[m.id] || ''}" data-alt=""></figure><b>${ROM[i] || i + 1}</b><span>${esc(m.title.split(' — ')[1] || m.title)}${m.locked ? ' 🔒' : ''}</span></a>`).join('');
  app.innerHTML = `<section class="hero"><div class="hero-in"><div class="plate"><img src="assets/images/logo-gendarmerie.png" alt="Gendarmerie nationale"></div>
  <h1>Centre d'information et de recrutement de la Gendarmerie nationale</h1><p class="sub">LIVRET DE PRÉ-INCORPORATION</p>
  <p>Bienvenue, futur militaire. Ce livret vous présente l'institution, ses règles et vos premiers gestes avant votre incorporation.</p>
  <a class="btn" href="#/m/${status.modules[0]?.id}">ACCÉDER À LA FORMATION</a></div></section>
  <div class="wrap">${status.announcement ? `<div class="card">📢 ${esc(status.announcement)}</div>` : ''}
  <h2 class="sec">Les six modules</h2><div class="mods">${mods}</div>
  <div class="authors"><b>Auteurs du livret</b><p>Adjudant SENECA Emilio · Adjudant DELAMART Anthony</p><p class="note">Responsables adjoints</p></div></div>`;
  fillImages(app);
}
async function showModule(id) {
  app.innerHTML = '<div class="wrap">Chargement…</div>';
  const r = await fetch(API + '/api/module/' + id);
  if (r.status === 403) { app.innerHTML = '<div class="wrap"><div class="card">🔒 Ce module est verrouillé ou le portail est fermé.</div></div>'; return; }
  const m = await r.json(), i = status.modules.findIndex(x => x.id === id), p = status.modules[i - 1], n = status.modules[i + 1];
  const [lab, ttl] = m.title.includes(' — ') ? m.title.split(' — ') : ['', m.title];
  app.innerHTML = `<div class="mh"><small>${esc(lab)}</small><h1>${esc(ttl)}</h1></div><div class="page">${m.content}
  <div class="nav2">${p ? `<a class="btn" href="#/m/${p.id}">← PRÉCÉDENT</a>` : ''}${n ? `<a class="btn" href="#/m/${n.id}">SUIVANT →</a>` : ''}</div></div>`;
  fillImages(app);
  const fin = document.getElementById('fin'); if (fin) fin.onclick = () => alert('Pré-incorporation terminée. Présentez-vous selon les consignes reçues.');
}
async function route() {
  document.body.classList.remove('open');
  if (!status) {
    try { status = await (await fetch(API + '/api/status')).json(); } catch { app.innerHTML = '<div class="wrap"><div class="card">Service indisponible.</div></div>'; return; }
  }
  if (!status.open) { menu.innerHTML = ''; app.innerHTML = '<section class="hero"><div class="hero-in"><div class="plate"><img src="assets/images/logo-gendarmerie.png" alt="Gendarmerie nationale"></div><h1>Portail fermé</h1><p>La pré-incorporation est actuellement fermée. Revenez lors de la prochaine ouverture.</p></div></section>'; return; }
  buildMenu();
  const h = location.hash.match(/^#\/m\/(\w+)/); h ? showModule(h[1]) : home();
  window.scrollTo(0, 0);
}
document.getElementById('burger').onclick = () => document.body.classList.toggle('open');
// Rafraîchissement automatique : si le portail ferme ou si un module est verrouillé, la page se vide aussitôt
let sig = '';
const signature = s => JSON.stringify([s.open, s.announcement, (s.modules || []).map(m => [m.id, m.locked])]);
async function poll() {
  if (document.hidden && status) return;
  try {
    const s = await (await fetch(API + '/api/status', { cache: 'no-store' })).json();
    if (signature(s) !== sig) { sig = signature(s); status = s; route(); }
  } catch {}
}
setInterval(poll, 5000);
document.addEventListener('visibilitychange', poll);
window.addEventListener('hashchange', route); route().then(() => { if (status) sig = signature(status); });
