// Dissuasion : copie, impression, clic droit, enregistrement. Ce n'est PAS une protection absolue
// (une capture d'écran ou l'outil de développement restent possibles) ; la vraie protection est côté serveur.
(() => {
  const st = document.createElement('style');
  st.textContent = 'body{-webkit-user-select:none;user-select:none}input,textarea{-webkit-user-select:text;user-select:text}img{-webkit-user-drag:none}@media print{html{display:none!important}}';
  document.head.appendChild(st);
  const inField = e => /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
  ['copy', 'cut', 'dragstart', 'contextmenu'].forEach(t => addEventListener(t, e => { if (t === 'contextmenu' || !inField(e)) e.preventDefault(); }));
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ['p', 's', 'u'].includes(k)) e.preventDefault();
    if ((e.ctrlKey || e.metaKey) && ['c', 'x'].includes(k) && !inField(e)) e.preventDefault();
    if (e.key === 'F12') e.preventDefault();
  });
  addEventListener('keyup', e => { if (e.key === 'PrintScreen') try { navigator.clipboard.writeText(''); } catch (x) {} });
})();
