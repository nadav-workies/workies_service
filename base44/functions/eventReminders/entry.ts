import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { sendLoggedEmail } from '../../shared/messageLog.ts';
import { EMAIL_CAMPAIGNS, campaignSettings, eventVariables, personalVariables } from '../../shared/campaignEmails.ts';

const KINDS = { 3: { kind: 'three_days', template: 'EventReminderThreeDays' }, 1: { kind: 'one_day', template: 'EventReminderTomorrow' } };
// Morning of the event: only for campaigns with their own reminder email.
const MORNING = { kind: 'same_day' };

async function pageAll(entity, query) {
  const out = [];
  let cursor = null;
  do {
    const page = await entity.filter(query, { sort: '-created_date', limit: 200, ...(cursor ? { cursor } : {}) });
    out.push(...page.items);
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return out;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const body = await req.json().catch(() => ({}));
    const today = body.date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
    const db = base44.asServiceRole.entities;
    const report = [];
    // Addresses that already failed for good (typo domain, bounce, spam, unsubscribed) are not retried.
    const undeliverable = new Set((await pageAll(db.NotificationLog, { status: 'failed', error_message: { $regex: "can't receive email|^bounced$|^spam$|^unsubscribed$" } }))
      .map((l) => String(l.recipient_email).trim().toLowerCase()));

    // A campaign with an open second date is handled once per date.
    const runs = [];
    for (const campaign of Object.keys(EMAIL_CAMPAIGNS)) {
      const first = await campaignSettings(base44, campaign);
      runs.push([campaign, first]);
      if (first.second_opened) runs.push([campaign, await campaignSettings(base44, campaign, 1)]);
    }

    for (const [campaign, s] of runs) {
      if (s.page_type !== 'event' || !s.reminders || !s.event_date) continue;
      const days = Math.round((Date.parse(s.event_date) - Date.parse(today)) / 86400000);
      const reminder = KINDS[days] || (days === 0 && s.reminder_template ? MORNING : null);
      if (!reminder) continue;
      const key = `event_reminder_${reminder.kind}_${campaign}${s.slot ? '_2' : ''}`;
      const done = new Set((await pageAll(db.NotificationLog, { notification_key: key, status: 'sent' })).map((l) => String(l.recipient_email).toLowerCase()));
      const seen = new Set();
      let skipped = 0;
      const pending = (await pageAll(db[s.entity], { status: { $ne: 'not_relevant' } })).filter((l) => {
        const email = String(l.email || '').trim().toLowerCase();
        if ((l.slot || 0) !== s.slot) return false;
        if (s.reminder_template && (!l.rsvp_token || l.rsvp_status === 'not_attending' || l.waitlisted)) return false;
        if (!email || done.has(email) || seen.has(email)) return false;
        if (undeliverable.has(email)) { seen.add(email); skipped++; return false; }
        seen.add(email);
        return true;
      });
      let sent = 0, failed = 0;
      for (let i = 0; i < pending.length; i += 6) {
        const results = await Promise.allSettled(pending.slice(i, i + 6).map(async (lead) => {
          const res = await sendLoggedEmail(base44, { source: campaign === 'hr_meetup' ? 'hr_meetup' : 'events', key,
            to: lead.email.trim(), template_name: s.reminder_template || reminder.template, category: 'transactional', from_name: 'Workies',
            variables: s.reminder_template ? personalVariables(s, lead, days) : eventVariables(s, lead.name) });
          if (res?.success === false) throw new Error(res.reason || res.message);
        }));
        results.forEach((r) => { if (r.status === 'fulfilled') sent++; else { failed++; console.error('reminder failed', campaign, r.reason?.message); } });
      }
      report.push({ campaign, slot: s.slot, reminder: reminder.kind, sent, failed, skipped });
    }
    return Response.json({ today, report });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}