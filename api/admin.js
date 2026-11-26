// Actions réservées au propriétaire de la liste (ajout / suppression).
// Protégées par le code ADMIN_CODE et exécutées avec la clé secrète Supabase,
// qui ne quitte jamais le serveur.

const crypto = require('crypto');

function sameCode(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}

async function rest(path, method, body) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const headers = { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=representation' };
  if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key; // ancienne clé service_role
  const r = await fetch(process.env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/' + path, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  if (!r.ok) {
    let msg = text;
    try { msg = JSON.parse(text).message || text; } catch {}
    throw new Error(msg);
  }
  return text ? JSON.parse(text) : null;
}

const clean = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const cleanUrl = v => (typeof v === 'string' && /^https?:\/\//i.test(v) ? v.slice(0, 2000) : null);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  if (!process.env.ADMIN_CODE || !process.env.SUPABASE_SECRET_KEY || !process.env.SUPABASE_URL) {
    return res.status(500).json({ error: 'Variables ADMIN_CODE / SUPABASE_SECRET_KEY / SUPABASE_URL manquantes dans Vercel' });
  }
  if (!sameCode(req.headers['x-admin-code'], process.env.ADMIN_CODE)) {
    return res.status(401).json({ error: 'Code incorrect' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  try {
    switch (body.action) {
      case 'check':
        return res.status(200).json({ ok: true });

      case 'add': {
        const g = body.gift || {};
        const title = clean(g.title, 300);
        if (!title) return res.status(400).json({ error: 'Titre manquant' });
        const rows = await rest('gifts', 'POST', {
          title, price: clean(g.price, 40), url: cleanUrl(g.url), image: cleanUrl(g.image),
        });
        return res.status(200).json({ gift: rows && rows[0] });
      }

      case 'delete': {
        if (!/^[0-9a-f-]{36}$/i.test(body.id || '')) return res.status(400).json({ error: 'id invalide' });
        await rest('gifts?id=eq.' + body.id, 'DELETE');
        return res.status(200).json({ ok: true });
      }

      default:
        return res.status(400).json({ error: 'Action inconnue' });
    }
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};
