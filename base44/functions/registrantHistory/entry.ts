import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { serviceMatches, summarize, cleanKeys, phoneKey, emailKey, OWNER_EMAILS } from '../../shared/registrantHistory.ts';

// Internal indicator for "שיווק עם Claude" registrants: is this person already known to Workies, and what did they ask about before.
// Two modes:
// 1. lookup: Workies Hunter asks what this app holds (header x-lookup-key with the shared secret).
// 2. Nadav signed in: one summary per registrant, merged with what Hunter holds.
// Nothing here is ever returned to the registrant or shown on the public page.
const HUNTER = 'https://workies-lead-pulse.base44.app/functions/registrantHistory';
const read = (name) => { try { return String(secrets.get(name) || '').trim(); } catch { return ''; } };
const same = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

async function hunterMatches(keys) {
  const key = read('REGISTRANT_LOOKUP_KEY');
  if (!key || !keys.length) return null;
  const res = await fetch(HUNTER, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lookup-key': key }, signal: AbortSignal.timeout(25000),
    body: JSON.stringify({ mode: 'lookup', keys }),
  }).catch((e) => ({ ok: false, status: e.message }));
  if (!res.ok) { console.error('hunter lookup failed', res.status); return null; }
  const body = await res.json().catch(() => null);
  return Array.isArray(body?.results) && body.results.length === keys.length ? body.results : null;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;
    const body = await req.json().catch(() => ({}));
    const given = req.headers.get('x-lookup-key');

    if (given) {
      if (!same(given, read('REGISTRANT_LOOKUP_KEY'))) return Response.json({ error: 'Forbidden' }, { status: 403 });
      return Response.json({ results: await serviceMatches(db, cleanKeys(body.keys)) });
    }

    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!OWNER_EMAILS.includes(String(user.email || '').toLowerCase())) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const leads = [];
    let cursor = null;
    do {
      const page = await db.ClaudeMarketingLead.filter({}, { sort: '-created_date', limit: 200, ...(cursor ? { cursor } : {}) });
      leads.push(...page.items);
      cursor = page.has_more && leads.length < 2000 ? page.next_cursor : null;
    } while (cursor);
    const keys = leads.map((l) => ({ phone_key: phoneKey(l.phone), email_key: emailKey(l.email) }));
    const [local, remote] = await Promise.all([serviceMatches(db, keys), hunterMatches(keys)]);
    const matches = {};
    leads.forEach((l, i) => { matches[l.id] = summarize([...local[i], ...(remote?.[i] || [])]); });
    return Response.json({ matches, remote_ok: !!remote, checked_at: new Date().toISOString() });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
