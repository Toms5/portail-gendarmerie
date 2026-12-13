// Application du site public. Le contenu des modules est demandé au serveur (jamais stocké ici).
const app = document.getElementById('app'), nav = document.getElementById('nav');
let status = null;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Transforme <figure data-img="dossier/fichier.jpg" data-alt="..."> en image, ou en emplacement propre si absente
function fillImages(root) {
  root.querySelectorAll('[data-img]').forEach(f => {
    const img = new Image(); img.alt = f.dataset.alt || '';
    img.onload = () => f.replaceChildren(img);
    img.onerror = () => { f.innerHTML = '<div class="ph">Image à ajouter :<br><code>assets/images/' + esc(f.dataset.img) + '</code></div>'; };
    img.src = 'assets/images/' + f.dataset.img;
  });
}
function home() {
  const mods = status.modules.map((m, i) => `<a class="card" href="#/m/${m.id}" style="text-decoration:none;color:inherit"><b>${esc(m.title)}</b>${m.locked ? ' 🔒' : ''}</a>`).join('');
  app.innerHTML = `<section class="hero"><p>Logo : <code>assets/images/logo-gendarmerie.png</code></p>
  <h1>CENTRE D'INFORMATION ET DE RECRUTEMENT DE LA GENDARMERIE NATIONALE</h1><h2>LIVRET DE PRÉ-INCORPORATION</h2>
  <p>Bienvenue, futur militaire. Ce livret vous présente l'institution et les règles à connaître avant votre incorporation.</p>
  <a class="btn" href="#/m/${status.modules[0]?.id}">ACCÉDER À LA FORMATION</a></section>
  ${status.announcement ? `<div class="card">📢 ${esc(status.announcement)}</div>` : ''}
  <h2>Les six modules</h2><div class="grid">${mods}</div>
  <div class="card"><b>Auteurs du livret</b><br>Adjudant SENECA Emilio<br>Adjudant DELAMART Anthony<br><i>Responsables adjoints</i></div>`;
}
async function module(id) {
  app.innerHTML = '<p>Chargement…</p>';
  const r = await fetch(API + '/api/module/' + id);
  if (r.status === 403) { app.innerHTML = '<div class="card">🔒 Ce module est actuellement verrouillé ou le portail est fermé.</div>'; return; }
  const m = await r.json(), i = status.modules.findIndex(x => x.id === id);
  const prev = status.modules[i - 1], next = status.modules[i + 1];
  app.innerHTML = `<h1>${esc(m.title)}</h1>${m.content}<p>${prev ? `<a class="btn" href="#/m/${prev.id}">← Précédent</a> ` : ''}${next ? `<a class="btn" href="#/m/${next.id}">Suivant →</a>` : ''}</p>`;
  fillImages(app);
  const fin = document.getElementById('fin'); if (fin) fin.onclick = () => alert('Pré-incorporation terminée. Présentez-vous selon les consignes reçues.');
}
async function route() {
  if (!status) {
    try { status = await (await fetch(API + '/api/status')).json(); } catch { app.innerHTML = '<div class="card">Service indisponible.</div>'; return; }
  }
  if (!status.open) { nav.innerHTML = ''; app.innerHTML = '<section class="hero"><h1>PORTAIL FERMÉ</h1><p>La pré-incorporation est actuellement fermée. Revenez lors de la prochaine ouverture.</p></section>'; return; }
  nav.innerHTML = '<a href="#/">Accueil</a>' + status.modules.map((m, i) => `<a href="#/m/${m.id}" class="${location.hash.endsWith('/' + m.id) ? 'on' : ''}">${['I','II','III','IV','V','VI'][i] || i + 1}</a>`).join('') + '';
  const h = location.hash.match(/^#\/m\/(\w+)/); h ? module(h[1]) : home();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route); route();
