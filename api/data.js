import { getSessionUser } from '../shared/auth.js';
import { enforceRateLimit } from '../server/rateLimit.js';

export const COLLECTIONS = [
  'projects', 'tasks', 'clients', 'briefs', 'invoices', 'emails', 'messages', 'followUps',
  'calendarEvents', 'meetings', 'documents', 'ragChunks', 'automations', 'activityLog', 'meta'
];
const MAX_BATCH = 500;
const MAX_RECORD_BYTES = 400_000;
const PAGE = 1000;

function cfg() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url: url.replace(/\/$/, ''), key } : null;
}

async function rest(c, path, init = {}) {
  const r = await fetch(`${c.url}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: c.key, Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json', ...(init.headers || {}) }
  });
  if (!r.ok) {
    const detail = await r.text().catch(() => '');
    throw new Error(`db ${r.status} ${detail.slice(0, 200)}`);
  }
  return r;
}

// Postgres jsonb rejects \u0000 and lone surrogates (e.g. from OCR/PDF text)
function cleanJson(v) {
  return JSON.parse(
    JSON.stringify(v).replace(/\\u0000/g, '').replace(/\\u(d[89ab][0-9a-f]{2})(?!\\u(?:d[c-f][0-9a-f]{2}))/gi, '')
      .replace(/(?<!\\u(?:d[89ab][0-9a-f]{2}))\\u(d[c-f][0-9a-f]{2})/gi, '')
  );
}

const q = (v) => encodeURIComponent(v);

export default async function handler(req, res) {
  if (!(await enforceRateLimit(req, res, { scope: 'data', maxRequests: 60, windowMs: 60_000 }))) return;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Sign in to sync your workspace.' });
  const c = cfg();
  if (!c) return res.status(503).json({ error: 'Cloud sync is not configured.', configured: false });

  const owner = String(user.id || user.email).toLowerCase();
  const body = req.body || {};
  const action = body.action;

  try {
    if (action === 'pull') {
      const records = [];
      for (let from = 0; ; from += PAGE) {
        const r = await rest(c, `workspace_records?owner_id=eq.${q(owner)}&select=collection,id,data&order=collection,id`, {
          headers: { Range: `${from}-${from + PAGE - 1}`, 'Range-Unit': 'items' }
        });
        const rows = await r.json();
        records.push(...rows);
        if (rows.length < PAGE) break;
      }
      return res.status(200).json({ records });
    }

    if (action === 'push') {
      const upserts = Array.isArray(body.upserts) ? body.upserts : [];
      const deletes = Array.isArray(body.deletes) ? body.deletes : [];
      if (upserts.length + deletes.length > MAX_BATCH) return res.status(413).json({ error: 'Batch too large.' });
      const byKey = new Map();
      for (const u of upserts) {
        if (!u || !COLLECTIONS.includes(u.collection)) return res.status(400).json({ error: 'Invalid collection.' });
        const id = String(u.id ?? '');
        if (!id || id.length > 200) return res.status(400).json({ error: 'Invalid id.' });
        if (u.data === null) continue; // skip empty records instead of failing the batch
        if (u.data === undefined || JSON.stringify(u.data).length > MAX_RECORD_BYTES) return res.status(413).json({ error: 'Record too large.' });
        // last write wins; Postgres rejects duplicate keys within one upsert batch
        byKey.set(`${u.collection}\u0000${id}`, { owner_id: owner, collection: u.collection, id, data: cleanJson(u.data) });
      }
      const rows = [...byKey.values()];
      if (rows.length) {
        await rest(c, 'workspace_records?on_conflict=owner_id,collection,id', {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows)
        });
      }
      for (const d of deletes) {
        if (!d || !COLLECTIONS.includes(d.collection) || !d.id) continue;
        await rest(c, `workspace_records?owner_id=eq.${q(owner)}&collection=eq.${q(d.collection)}&id=eq.${q(String(d.id).slice(0, 200))}`, { method: 'DELETE' });
      }
      return res.status(200).json({ ok: true, upserted: rows.length, deleted: deletes.length });
    }

    if (action === 'wipe') {
      await rest(c, `workspace_records?owner_id=eq.${q(owner)}`, { method: 'DELETE' });
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Unknown data action.' });
  } catch (err) {
    console.error('[api/data]', err.message);
    return res.status(502).json({ error: 'Cloud storage unavailable.' });
  }
}
