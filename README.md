# Portail de pré-incorporation — Gendarmerie nationale (GTA RP)

## Comment ça marche (important)
- `docs/` = le site public (GitHub Pages). Il ne contient AUCUN texte de cours.
- `worker/` = le serveur (Cloudflare). Les cours sont dans sa base D1 et ne sont envoyés que si le portail est ouvert et le module non verrouillé. Fermé = le serveur répond « 403 », rien à récupérer.
- Les textes des cours sont dans `worker/seed.sql` : **ce fichier reste sur ton PC** (il est dans `.gitignore`). Ne le publie pas.
- Les prérogatives judiciaires décrites sont celles du serveur RP, pas le droit français réel.

## Étape 1 — Discord
1. https://discord.com/developers/applications → New Application.
2. OAuth2 : copie le **Client ID** et le **Client Secret**.
3. Redirects : ajoute `https://portail-gn.TONCOMPTE.workers.dev/auth/callback` (à ajuster après l'étape 2).
4. Ton ID Discord : Paramètres > Avancés > Mode développeur, puis clic droit sur ton profil > Copier l'identifiant.

## Étape 2 — Cloudflare (sur ton PC, avec Node.js installé)
```
cd worker
npx wrangler login
npx wrangler d1 create portail          # copie database_id dans wrangler.toml
npx wrangler d1 execute portail --remote --file=schema.sql
npx wrangler d1 execute portail --remote --file=seed.sql
npx wrangler secret put DISCORD_CLIENT_ID
npx wrangler secret put DISCORD_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET   # une longue chaîne aléatoire
npx wrangler deploy                      # affiche l'URL du Worker
```
Dans `wrangler.toml`, remplis `FRONT_URL` et `ADMIN_IDS`, puis relance `npx wrangler deploy`.
Dans `docs/js/config.js`, mets l'URL du Worker.

## Étape 3 — GitHub
1. Crée un dépôt, envoie tout le dossier (`seed.sql` sera ignoré).
2. Settings > Pages > Source : branche `main`, dossier `/docs`.
3. Le site sera sur `https://TONPSEUDO.github.io/NOM-DU-DEPOT/`.
4. Ouvre `/admin.html`, connecte-toi avec Discord, coche « Portail ouvert ».

## Images (dans `docs/assets/images/`)
Les illustrations, logos et insignes que tu as fournis sont déjà en place. Il ne manque que les 6 images de gestes (`gestes/`).

| Fichier | Usage |
|---|---|
| `logo-gendarmerie.png` | logo en en-tête |
| `couverture.jpg` | prévu pour la bannière (à brancher dans `css/style.css`, classe `.hero`) |
| `corg.jpg` | module I |
| `grades/<nom>.jpg` | insignes (module II) |
| `gestes/garde-a-vous.jpg, repos.jpg, saluer.jpg, pompes.jpg, tractions.jpg, abdominaux.jpg` | module V |

Remplacer une image : dépose un fichier du même nom sur GitHub (Add file > Upload files, « Commit »). Si une image manque, le site affiche son nom exact.
Ajouter un insigne : dans l'admin, module II, ajoute `<figure data-img="grades/nom.jpg" data-alt="Description"></figure>`.

## Modifier un texte
Admin > Modules > modifier le texte (HTML simple) > Enregistrer. Effet immédiat, sans toucher à GitHub.
Modifier les couleurs / la page d'accueil : `docs/css/style.css`, `docs/js/app.js`.
