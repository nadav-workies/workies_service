import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { campaignIsActive } from '../../shared/campaignValidity.ts';
import { notifyNewLead } from '../../shared/leadNotify.ts';
import { sendLeadConfirmation } from '../../shared/campaignEmails.ts';

async function confirm(base44, campaign, lead) {
  const res = await sendLeadConfirmation(base44, campaign, lead).catch((e) => ({ success: false, message: e.message }));
  if (res?.success === false) console.error('lead confirmation failed', campaign, res.message || res.reason);
  return !!res && res.success !== false;
}
import { sendLeadWebhook } from '../../shared/leadWebhook.ts';
import { upsertContacts } from '../../shared/mailContacts.ts';
import { belongsInWaitlist, waitlistState } from '../../shared/waitlist.ts';
import { syncHunter } from '../../shared/hunterSync.ts';
import { validLeadEmail } from '../../shared/leadEmail.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const { campaign, name: rawName, phone: rawPhone } = body;
    const entity = { office: 'DailyOfficeLead', podcast: 'PodcastLead', workies_ai: 'WorkiesAILead', hr_meetup: 'HRMeetupLead', claude_marketing: 'ClaudeMarketingLead', claude_marketing_3: 'ClaudeMeeting3Lead', eventor: 'EventorLead' }[campaign];
    if (!entity) return Response.json({ error: 'קמפיין לא תקין' }, { status: 400 });
    if (!await campaignIsActive(base44, campaign)) return Response.json({ error: 'ההרשמה הסתיימה' }, { status: 400 });
    if (campaign === 'hr_meetup' && body.step === 'details') {
      const token = String(body.token || '');
      const organization = String(body.organization || '').trim().slice(0, 150);
      const job_title = String(body.job_title || '').trim().slice(0, 150);
      if (!body.lead_id || !token || !organization || !job_title) return Response.json({ error: 'יש למלא ארגון ותפקיד.' }, { status: 400 });
      const lead = await base44.asServiceRole.entities.HRMeetupLead.get(String(body.lead_id)).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!lead || !lead.details_token || lead.details_token !== token) return Response.json({ error: 'ההרשמה לא נמצאה' }, { status: 404 });
      await base44.asServiceRole.entities.HRMeetupLead.update(lead.id, { organization, job_title, details_completed: true });
      await sendLeadWebhook(base44, campaign, { step: 'details', lead_id: lead.id, name: lead.name, phone: lead.phone, email: lead.email, organization, job_title }, body.sid);
      return Response.json({ success: true });
    }
    const name = String(rawName || '').trim().slice(0, 100);
    const phone = String(rawPhone || '').trim().slice(0, 30);
    if (!name || !/^\+?[\d\s()-]+$/.test(phone) || phone.replace(/\D/g, '').length < 9) return Response.json({ error: 'יש למלא שם וטלפון תקינים' }, { status: 400 });
    const email = String(body.email || '').trim();
    if (!validLeadEmail(email)) return Response.json({ error: 'יש למלא אימייל תקין.' }, { status: 400 });
    if (campaign === 'eventor') {
      if (!/^05\d{8}$/.test(phone.replace(/[\s-]/g, ''))) return Response.json({ error: 'מספר הטלפון לא תקין.' }, { status: 400 });
      const utm = Object.fromEntries(['utm_source', 'utm_medium', 'utm_campaign'].map((k) => [k, String(body[k] || '').slice(0, 150)]).filter(([, v]) => v));
      const lead = await base44.asServiceRole.entities.EventorLead.create({ name, phone, email, status: 'new', landing_page_id: 'eventor', source: 'workies-events', ...utm });
      await notifyNewLead(base44, 'מתחם האירועים (Eventor)', { 'שם': name, 'טלפון': phone, 'מייל': email, 'מקור': [utm.utm_source, utm.utm_medium, utm.utm_campaign].filter(Boolean).join(' / ') });
      await sendLeadWebhook(base44, campaign, { lead_id: lead.id, name, phone, email, lead_source: 'workies-events', ...utm }, body.sid);
      return Response.json({ success: true });
    }
    if (campaign === 'hr_meetup') {
      const details_token = crypto.randomUUID();
      const lead = await base44.asServiceRole.entities.HRMeetupLead.create({ name, phone, email, details_token, status: 'new' });
      await notifyNewLead(base44, 'HR מחוץ לשגרה', { 'שם': name, 'טלפון': phone, 'מייל': email });
      await sendLeadWebhook(base44, campaign, { step: 'registration', lead_id: lead.id, name, phone, email }, body.sid);
      if (await confirm(base44, campaign, { name, email })) await base44.asServiceRole.entities.HRMeetupLead.update(lead.id, { confirmation_sent: true });
      return Response.json({ success: true, lead_id: lead.id, token: details_token });
    }
    if (campaign === 'claude_marketing') {
      if (!/^05\d{8}$/.test(phone.replace(/[\s-]/g, ''))) return Response.json({ error: 'מספר הטלפון לא תקין.' }, { status: 400 });
      if (body.marketing_consent !== true) return Response.json({ error: 'צריך לאשר דיוור כדי להירשם.' }, { status: 400 });
      const db = base44.asServiceRole.entities;
      const address = email.toLowerCase();
      // Already registered: confirm without exposing the existing registration's private code.
      const { items: same } = await db.ClaudeMarketingLead.filter({ email: address, status: { $ne: 'not_relevant' } }, { limit: 1 });
      if (same.length) return Response.json({ success: true, already_registered: true, waitlisted: !!same[0].waitlisted, slot: same[0].slot || 0 });
      // The date on the registrant's screen must be the one they are registered to.
      const { slot } = await waitlistState(base44, campaign);
      if (slot !== (Number(body.slot) || 0)) return Response.json({ error: 'המועד של 23.12 התמלא, ונפתח מועד נוסף: שני 28.12 ב־17:00. כדי להירשם אליו, רעננו את העמוד ולחצו שוב על הרשמה.', slot }, { status: 409 });
      const lead = await db.ClaudeMarketingLead.create({ name, phone, email: address, status: 'new', rsvp_token: crypto.randomUUID(), marketing_consent: true, consent_at: new Date().toISOString(), calendar_saved: false, waitlisted: false, slot });
      lead.slot = slot;
      lead.waitlisted = await belongsInWaitlist(base44, campaign, lead);
      if (lead.waitlisted) await db.ClaudeMarketingLead.update(lead.id, { waitlisted: true });
      await upsertContacts(db.MailContact, [{ email: address, name, phone }], { source: campaign, consent: 'subscribed' }).catch((e) => console.error('mail contact failed', e.message));
      const [, , sent] = await Promise.all([
        notifyNewLead(base44, lead.waitlisted ? 'שיווק עם Claude · רשימת המתנה' : 'שיווק עם Claude', { 'שם': name, 'טלפון': phone, 'מייל': address, 'מועד': slot ? 'שני 28.12' : 'רביעי 23.12', 'מצב': lead.waitlisted ? 'נכנס/ה לרשימת המתנה. כל המקומות תפוסים' : '' }, lead.waitlisted ? ['nadav@selfiebiz.co.il'] : []),
        sendLeadWebhook(base44, campaign, { lead_id: lead.id, name, phone, email: address, waitlisted: lead.waitlisted }, body.sid),
        confirm(base44, campaign, lead),
      ]);
      await db.ClaudeMarketingLead.update(lead.id, { confirmation_sent: sent });
      const synced = await syncHunter(campaign, lead);
      await db.ClaudeMarketingLead.update(lead.id, { hunter_synced: !!synced });
      // The second date no longer opens by itself. Nadav opens it from Hunter (workshopMove, action open_second).
      return Response.json({ success: true, token: lead.rsvp_token, waitlisted: lead.waitlisted, slot });
    }
    // Meeting 3: people from the earlier meetings register again, so it has its own list. One date, then a waiting list.
    if (campaign === 'claude_marketing_3') {
      if (!/^05\d{8}$/.test(phone.replace(/[\s-]/g, ''))) return Response.json({ error: 'מספר הטלפון לא תקין.' }, { status: 400 });
      if (body.marketing_consent !== true) return Response.json({ error: 'צריך לאשר דיוור כדי להירשם.' }, { status: 400 });
      const db = base44.asServiceRole.entities, leads = db.ClaudeMeeting3Lead;
      const address = email.toLowerCase();
      const { items: same } = await leads.filter({ email: address, status: { $ne: 'not_relevant' } }, { limit: 1 });
      if (same.length) return Response.json({ success: true, already_registered: true, waitlisted: !!same[0].waitlisted });
      const lead = await leads.create({ name, phone, email: address, status: 'new', rsvp_token: crypto.randomUUID(), marketing_consent: true, consent_at: new Date().toISOString(), calendar_saved: false, waitlisted: false, slot: 0 });
      lead.waitlisted = await belongsInWaitlist(base44, campaign, lead);
      if (lead.waitlisted) await leads.update(lead.id, { waitlisted: true });
      await upsertContacts(db.MailContact, [{ email: address, name, phone }], { source: campaign, consent: 'subscribed' }).catch((e) => console.error('mail contact failed', e.message));
      const [, , sent] = await Promise.all([
        notifyNewLead(base44, lead.waitlisted ? 'שיווק עם Claude #3 · רשימת המתנה' : 'שיווק עם Claude #3', { 'שם': name, 'טלפון': phone, 'מייל': address, 'מועד': 'רביעי 6.1, 15:00', 'מצב': lead.waitlisted ? 'נכנס/ה לרשימת המתנה. כל המקומות תפוסים' : '' }, lead.waitlisted ? ['nadav@selfiebiz.co.il'] : []),
        sendLeadWebhook(base44, campaign, { lead_id: lead.id, name, phone, email: address, waitlisted: lead.waitlisted }, body.sid),
        confirm(base44, campaign, lead),
      ]);
      await leads.update(lead.id, { confirmation_sent: sent });
      return Response.json({ success: true, token: lead.rsvp_token, waitlisted: lead.waitlisted });
    }
    if (campaign === 'workies_ai') {
      const business_name = String(body.business_name || '').trim().slice(0, 150);
      const session = String(body.session || '');
      const session_date = /^\d{4}-\d{2}-\d{2}$/.test(String(body.session_date || '')) ? String(body.session_date) : '';
      if (!business_name || !['01', '02', '03', '04', '05', '06'].includes(session) || body.terms_accepted !== true) return Response.json({ error: 'יש למלא את כל השדות ולאשר את תנאי ההשתתפות.' }, { status: 400 });
      const aiLead = await base44.asServiceRole.entities.WorkiesAILead.create({ name, phone, email, business_name, session, ...(session_date ? { session_date } : {}), terms_accepted: true, status: 'new' });
      await notifyNewLead(base44, 'Workies AI', { 'שם': name, 'טלפון': phone, 'מייל': email, 'שם העסק': business_name, 'תאריך מפגש': session_date });
      await sendLeadWebhook(base44, campaign, { lead_id: aiLead.id, name, phone, email, business_name, session, session_date }, body.sid);
      await confirm(base44, campaign, { name, email });
      return Response.json({ success: true });
    }
    const team_size = campaign === 'office' && ['1', '2-3', '4+'].includes(String(body.team_size)) ? String(body.team_size) : '';
    const lead = await base44.asServiceRole.entities[entity].create({ name, phone, email, ...(team_size ? { team_size } : {}), status: 'new' });
    await sendLeadWebhook(base44, campaign, { lead_id: lead.id, name, phone, email, ...(team_size ? { team_size } : {}) }, body.sid);
    await notifyNewLead(base44, campaign === 'office' ? 'סיור במשרד פרטי' : 'התנסות באולפן הפודקאסט', { 'שם': name, 'טלפון': phone, 'מייל': email, ...(team_size ? { 'כמה אנשים': team_size } : {}) });
    await confirm(base44, campaign, { name, email });
    return Response.json({ success: true });
  } catch (error) { return Response.json({ error: error.message }, { status: 500 }); }
}