import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { sendLoggedEmail } from '../../shared/messageLog.ts';

// Sends a mailing to the approved contacts of its list, in batches the page keeps requesting until done.
const TEMPLATES = { office: 'MailingOffice', event: 'MailingEvent', podcast: 'MailingPodcast' };
const SITE = 'https://service.workies.co.il/';
const BATCH = 25;
const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const fail = (status, error) => Response.json({ error }, { status });

function problem(m) {
  if (!TEMPLATES[m.style]) return 'לא נבחר עמוד דיוור';
  if (!m.list_id) return 'לא נבחרה רשימת תפוצה';
  if (!clip(m.headline, 1) || !clip(m.body, 1) || !clip(m.cta_label, 1)) return 'חסרים כותרת, תוכן או טקסט כפתור';
  if (!String(m.cta_url || '').startsWith(SITE)) return 'קישור הכפתור חייב להיות באתר Workies';
  return '';
}

// Only contacts approved for mailing, narrowed by the list. Null when the list can never match.
function recipientQuery(list) {
  if (list.type === 'dynamic' && list.rule_consent && list.rule_consent !== 'subscribed') return null;
  const q = { consent: 'subscribed' };
  if (list.type === 'static') q.list_ids = list.id;
  else {
    if (list.rule_source) q.sources = list.rule_source;
    if (list.rule_tag) q.tags = list.rule_tag;
  }
  return q;
}

const variables = (m, first) => ({
  first_name: first || 'שלום', headline: clip(m.headline, 120), subheadline: clip(m.subheadline, 200), body: clip(m.body, 1500),
  cta_label: clip(m.cta_label, 40), cta_url: clip(m.cta_url, 300),
  event_date: clip(m.event_date, 60), event_time: clip(m.event_time, 60), event_location: clip(m.event_location, 200),
});

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return fail(401, 'Unauthorized');
    if (!['admin', 'manager'].includes(user.role)) return fail(403, 'Forbidden');
    const sr = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));
    const m = body.id ? await sr.entities.Mailing.get(String(body.id)).catch((e) => (e.status === 404 ? null : Promise.reject(e))) : null;
    if (!m) return fail(404, 'הדיוור לא נמצא');
    const list = m.list_id ? await sr.entities.MailList.get(m.list_id).catch((e) => (e.status === 404 ? null : Promise.reject(e))) : null;
    const query = list ? recipientQuery(list) : null;

    if (body.action === 'recipients') {
      return Response.json({ count: query ? await sr.entities.MailContact.count(query) : 0, list_found: !!list });
    }

    if (body.action === 'test') {
      const bad = problem(m);
      if (bad) return fail(422, bad);
      const res = await sr.integrations.Core.SendEmail({
        to: user.email, template_name: TEMPLATES[m.style], from_name: 'Workies',
        variables: variables(m, clip(user.full_name, 100).split(' ')[0]),
      });
      if (res?.success === false) return Response.json({ sent: false, message: res.message || res.reason || '' });
      return Response.json({ sent: true, to: user.email });
    }

    if (body.action !== 'send_batch') return fail(400, 'Unknown action');
    if (m.status === 'sent') return Response.json({ mailing: m });
    const bad = problem(m);
    if (bad) return fail(422, bad);
    if (!list) return fail(422, 'רשימת התפוצה לא נמצאה');
    if (!query) return fail(422, 'ברשימה הזו אין נמענים מאושרים לדיוור');

    let cur = m;
    if (m.status !== 'sending') {
      const total = await sr.entities.MailContact.count(query);
      if (!total) return fail(422, 'ברשימה הזו אין נמענים מאושרים לדיוור');
      cur = await sr.entities.Mailing.update(m.id, {
        status: 'sending', total, sent_count: 0, skipped_count: 0, failed_count: 0, last_email: '',
        started_at: new Date().toISOString(), started_by: user.full_name || user.email,
      });
    }

    const page = await sr.entities.MailContact.filter(
      { ...query, ...(cur.last_email ? { email: { $gt: cur.last_email } } : {}) }, { sort: 'email', limit: BATCH });
    let sent = cur.sent_count || 0, skipped = cur.skipped_count || 0, failed = cur.failed_count || 0;
    for (let i = 0; i < page.items.length; i += 5) {
      const results = await Promise.all(page.items.slice(i, i + 5).map((c) => sendLoggedEmail(base44, {
        source: 'mailing', key: `mailing_${m.id}`, recipientType: 'contact', to: c.email,
        template_name: TEMPLATES[m.style], from_name: 'Workies',
        variables: variables(m, clip(c.name, 100).split(' ')[0]),
      }).then((r) => (r?.success === false ? 'skipped' : 'sent')).catch(() => 'failed')));
      for (const r of results) { if (r === 'sent') sent++; else if (r === 'skipped') skipped++; else failed++; }
    }
    const done = page.items.length < BATCH;
    const updated = await sr.entities.Mailing.update(m.id, {
      sent_count: sent, skipped_count: skipped, failed_count: failed,
      last_email: page.items.length ? page.items[page.items.length - 1].email : cur.last_email,
      ...(done ? { status: 'sent', sent_at: new Date().toISOString() } : {}),
    });
    return Response.json({ mailing: updated });
  } catch (error) {
    console.error('mailingSend failed', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}