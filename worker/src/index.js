// Backend sécurisé : c'est LUI qui décide qui voit quoi. Rien de secret n'est dans le dépôt public.
const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
const un64 = s => atob(s.replace(/-/g,'+').replace(/_/g,'/'));
async function sign(d, secret) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', k, enc.encode(d)));
}
async function mkToken(payload, env) { const p = b64(enc.encode(JSON.stringify(payload))); return p + '.' + await sign(p, env.SESSION_SECRET); }
async function readToken(t, env) {
  const [p, s] = (t || '').split('.');
  if (!p || !s || s !== await sign(p, env.SESSION_SECRET)) return null;
  const d = JSON.parse(un64(p));
  return d.exp > Date.now() ? d : null;
}
async function settings(env) {
  const r = await env.DB.prepare('SELECT key,value FROM settings').all();
  return Object.fromEntries(r.results.map(x => [x.key, x.value]));
}
function isOpen(s) {
  if (s.auto_enabled === '1' && s.open_at && s.close_at) {
    const n = Date.now(); return n >= Date.parse(s.open_at) && n < Date.parse(s.close_at);
  }
  return s.portal_open === '1';
}
async function isAdmin(id, env) {
  if ((env.ADMIN_IDS || '').split(',').map(x => x.trim()).includes(id)) return true;
  return !!(await env.DB.prepare('SELECT 1 FROM admins WHERE discord_id=?').bind(id).first());
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;
    const cors = { 'Access-Control-Allow-Origin': new URL(env.FRONT_URL).origin, 'Access-Control-Allow-Headers': 'Authorization,Content-Type', 'Cache-Control': 'no-store' };
    const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    // --- Connexion Discord OAuth2 ---
    if (path === '/auth/login') {
      const ts = Date.now().toString(), state = ts + '.' + await sign('state' + ts, env.SESSION_SECRET);
      const q = new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, redirect_uri: url.origin + '/auth/callback', response_type: 'code', scope: 'identify', state });
      return Response.redirect('https://discord.com/oauth2/authorize?' + q, 302);
    }
    if (path === '/auth/callback') {
      const [ts, sg] = (url.searchParams.get('state') || '').split('.');
      if (!ts || sg !== await sign('state' + ts, env.SESSION_SECRET) || Date.now() - +ts > 600000) return Response.redirect(env.FRONT_URL + '/admin.html#error=state', 302);
      const tr = await fetch('https://discord.com/api/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET, grant_type: 'authorization_code', code: url.searchParams.get('code') || '', redirect_uri: url.origin + '/auth/callback' }) });
      const tk = await tr.json();
      if (!tk.access_token) return Response.redirect(env.FRONT_URL + '/admin.html#error=oauth', 302);
      const me = await (await fetch('https://discord.com/api/users/@me', { headers: { Authorization: 'Bearer ' + tk.access_token } })).json();
      if (!me.id || !(await isAdmin(me.id, env))) return Response.redirect(env.FRONT_URL + '/admin.html#error=denied', 302);
      const t = await mkToken({ id: me.id, exp: Date.now() + 6 * 3600e3 }, env);
      return Response.redirect(env.FRONT_URL + '/admin.html#token=' + t, 302);
    }

    // --- Public : statut + contenu (uniquement si ouvert et non verrouillé) ---
    if (path === '/api/status') {
      const s = await settings(env); if (!isOpen(s)) return json({ open: false });
      const m = await env.DB.prepare('SELECT id,title,locked FROM modules ORDER BY position').all();
      return json({ open: true, announcement: s.announcement, modules: m.results });
    }
    const mm = path.match(/^\/api\/module\/(\w+)$/);
    if (mm) {
      if (!isOpen(await settings(env))) return json({ error: 'closed' }, 403);
      const m = await env.DB.prepare('SELECT id,title,content,locked FROM modules WHERE id=?').bind(mm[1]).first();
      if (!m) return json({ error: 'notfound' }, 404);
      if (m.locked) return json({ error: 'locked' }, 403);
      return json(m);
    }

    // --- Admin : jeton signé + ID Discord revérifié à chaque requête ---
    if (path.startsWith('/api/admin/')) {
      const sess = await readToken((req.headers.get('Authorization') || '').replace('Bearer ', ''), env);
      if (!sess || !(await isAdmin(sess.id, env))) return json({ error: 'unauthorized' }, 401);
      if (path === '/api/admin/state') {
        const m = await env.DB.prepare('SELECT * FROM modules ORDER BY position').all();
        const a = await env.DB.prepare('SELECT discord_id FROM admins').all();
        return json({ settings: await settings(env), modules: m.results, admins: a.results.map(x => x.discord_id), env_admins: env.ADMIN_IDS });
      }
      const b = await req.json().catch(() => ({}));
      if (path === '/api/admin/settings') {
        for (const k of ['portal_open', 'auto_enabled', 'open_at', 'close_at', 'announcement'])
          if (k in b) await env.DB.prepare('INSERT OR REPLACE INTO settings VALUES (?,?)').bind(k, String(b[k])).run();
        return json({ ok: true });
      }
      if (path === '/api/admin/module') {
        await env.DB.prepare('UPDATE modules SET title=?, content=?, locked=? WHERE id=?').bind(b.title, b.content, b.locked ? 1 : 0, b.id).run();
        return json({ ok: true });
      }
      if (path === '/api/admin/admins') {
        if (!/^\d{15,22}$/.test(b.id || '')) return json({ error: 'id invalide' }, 400);
        await env.DB.prepare(b.remove ? 'DELETE FROM admins WHERE discord_id=?' : 'INSERT OR IGNORE INTO admins VALUES (?)').bind(b.id).run();
        return json({ ok: true });
      }
    }
    return json({ error: 'notfound' }, 404);
  }
};
