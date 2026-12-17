import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { phoneKey, emailKey } from '../../shared/registrantHistory.ts';
import { openSecondDate, waitlistState } from '../../shared/waitlist.ts';
import { EMAIL_CAMPAIGNS } from '../../shared/campaignEmails.ts';

// "שיווק עם Claude": the coordinator in Workies Hunter moves a registrant who cannot come on 23.12.
// Called only by Hunter, server to server, with the shared key (header x-lookup-key).
//   second_date:   the registrant moves to the additional date (slot 1). Their 23.12 seat is freed.
//   next_workshop: cannot come on either date. Marked as not attending, so the seat is freed and no reminder goes out.
// Nothing is sent to the registrant from here.
const read = (name) => { try { return String(secrets.get(name) || '').trim(); } catch { return ''; } };
const same = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
const CAPACITY = 25;

async function findLead(db, phone, email) {
  const ek = emailKey(email), pk = phoneKey(phone);
  if (ek) {
    const { items } = await db.ClaudeMarketingLead.filter({ email: ek }, { sort: '-created_date', limit: 5 });
    const hit = items.find((l) => l.status !== 'not_relevant') || items[0];
    if (hit) return hit;
  }
  if (pk.length >= 8) {
    const { items } = await db.ClaudeMarketingLead.filter({ phone: { $regex: pk.split('').join('\\D*') + '\\D*$' } }, { sort: '-created_date', limit: 10 });
    return items.find((l) => phoneKey(l.phone) === pk) || null;
  }
  return null;
}

export default async function(req) {
  try {
    if (!same(req.headers.get('x-lookup-key') || '', read('REGISTRANT_LOOKUP_KEY'))) return Response.json({ error: 'Forbidden' }, { status: 403 });
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;
    const body = await req.json().catch(() => ({}));
    if (body.action === 'open_second') {
      // Nadav pressed "open the additional date" in Hunter. Opening emails everyone waiting a link to the new date.
      const campaign = 'claude_marketing', min = EMAIL_CAMPAIGNS[campaign].second.min_waiting;
      const st = await waitlistState(base44, campaign);
      const wanting = st.waiting.length + st.of(1).seats.length + st.of(1).waiting.length;
      if (st.opened) return Response.json({ opened: true, already: true, wanting });
      if (wanting < min) return Response.json({ error: `יש ${wanting} מתוך ${min} נרשמים למועד הנוסף. אפשר לפתוח רק מ-${min}.`, wanting }, { status: 409 });
      const opened = await openSecondDate(base44, campaign, { manual: true });
      return Response.json({ opened, wanting });
    }
    if (!['second_date', 'next_workshop'].includes(body.action)) return Response.json({ error: 'Unknown action' }, { status: 400 });
    const lead = await findLead(db, body.phone, body.email);
    if (!lead) return Response.json({ error: 'הנרשם/ת לא נמצא/ה באפליקציית השירות' }, { status: 404 });
    const by = String(body.by || 'נציג/ה').slice(0, 150);
    const now = new Date().toISOString();

    if (body.action === 'second_date') {
      if ((lead.slot || 0) !== 1) {
        const { items } = await db.ClaudeMarketingLead.filter({ slot: 1, waitlisted: { $ne: true }, status: { $ne: 'not_relevant' }, rsvp_status: { $ne: 'not_attending' } }, { limit: 200 });
        if (items.length >= CAPACITY) return Response.json({ error: 'המועד הנוסף מלא' }, { status: 409 });
      }
      await db.ClaudeMarketingLead.update(lead.id, { slot: 1, waitlisted: false, promoted_at: now });
      return Response.json({ ok: true, lead_id: lead.id, slot: 1 });
    }
    await db.ClaudeMarketingLead.update(lead.id, { rsvp_status: 'not_attending', rsvp_at: now, rsvp_source: 'representative', rsvp_by: by });
    return Response.json({ ok: true, lead_id: lead.id, next_workshop: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
