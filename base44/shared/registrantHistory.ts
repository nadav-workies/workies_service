// Internal "already known" indicator for "שיווק עם Claude" registrants: what this app already holds for each phone/email.
// Read only. Nothing is saved and nothing is sent. The result is shown to Nadav only, never to the registrant.

export const OWNER_EMAILS = ['nadav@workies.co.il', 'nadav@selfiebiz.co.il'];

export function phoneKey(phone) {
  let d = String(phone ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('972')) d = d.slice(3);
  return d.replace(/^0+/, '');
}
export const emailKey = (email) => String(email ?? '').trim().toLowerCase();

const phonePattern = (key) => key.split('').join('\\D*') + '\\D*$';
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Dates arrive as ISO or as dd/mm/yyyy (imported files); both become yyyy-mm-dd so they sort.
const day = (v) => {
  const s = String(v ?? '').trim();
  const m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s.slice(0, 10);
};
const TENANT = { active: 'פעיל', inactive: 'לא פעיל', former: 'עזב/ה' };
const CONSENT = { subscribed: 'מנוי/ה', pending: 'ממתין לאישור', unsubscribed: 'הסיר/ה את עצמו/ה', bounced: 'כתובת לא תקינה', complained: 'דיווח/ה ספאם' };
const join = (...parts) => parts.filter((p) => p !== undefined && p !== null && String(p).trim()).join(' · ');
const LEAD = { new: 'חדש', contacted: 'נוצר קשר', scheduled: 'תואם', completed: 'בוצע', not_relevant: 'לא רלוונטי' };
const lead = (detail) => (r) => ({ name: r.name, date: r.created_date, status: LEAD[r.status] || r.status, detail: detail(r) });

// [entity, kind, label, phone field, email field, pick]
const SOURCES = [
  ['DailyOfficeLead', 'office', 'השאיר/ה פרטים למשרד (עמוד נחיתה)', 'phone', 'email', lead((r) => (r.team_size ? `${r.team_size} אנשים` : ''))],
  ['PodcastLead', 'podcast', 'התנסות באולפן הפודקאסט (עמוד נחיתה)', 'phone', 'email', lead(() => '')],
  ['WorkiesAILead', 'event', 'נרשם/ה ל-Workies AI', 'phone', 'email', lead((r) => join(r.business_name, r.session_date))],
  ['HRMeetupLead', 'event', 'נרשם/ה למיטאפ HR', 'phone', 'email', lead((r) => join(r.organization, r.job_title))],
  ['EventorLead', 'event', 'התעניין/ה במתחם האירועים', 'phone', 'email', lead((r) => r.utm_source || r.source || '')],
  ['RoomTenant', 'tenant', 'דייר/ת או לקוח במתחם', 'phone', 'email', (r) => ({
    name: r.contact_name || r.customer_name, date: r.lease_start_date || r.created_date, status: r.archived_at ? 'עזב/ה' : (TENANT[r.customer_status] || r.customer_status || 'פעיל'),
    detail: join(r.customer_name, r.room_number && `משרד ${r.room_number}`),
  })],
  ['CustomerEmployee', 'tenant', 'עובד/ת אצל לקוח במתחם', 'phone', 'email', (r) => ({ name: r.name, date: r.created_date, detail: join(r.customer_name, r.room_number && `משרד ${r.room_number}`, r.role) })],
  ['ImportedUser', 'tenant', 'משתמש/ת באפליקציית השירות', 'phone', 'email', (r) => ({ name: r.full_name, date: r.imported_at || r.created_date, detail: join(r.room_label || r.room_number) })],
  ['GuestBooking', 'booking', 'הזמנת חלל באתר', 'customer_phone', 'customer_email', (r) => ({ name: r.customer_name, date: r.date || r.created_date, status: r.status, detail: join(r.space_name, r.people_count && `${r.people_count} אנשים`) })],
  ['CateringOrder', 'event', 'הזמנת קייטרינג לאירוע', 'contact_phone', 'contact_email', (r) => ({ name: r.contact_name, date: r.event_date || r.created_date, status: r.status, detail: join(r.company, r.event_name) })],
  ['Referral', 'referral', 'הופנה/תה בחבר מביא חבר', 'friend_phone', 'friend_email', (r) => ({ name: r.friend_name, date: r.created_date, status: r.status, detail: r.referrer_name ? `הפנה/תה: ${r.referrer_name}` : '' })],
  ['MailContact', 'mailing', 'ברשימת התפוצה', 'phone', 'email', (r) => {
    const sources = (Array.isArray(r.sources) ? r.sources : [r.sources]).filter((s) => s && s !== 'claude_marketing');
    if (!sources.length) return null;
    return { name: r.name, date: r.created_date, status: CONSENT[r.consent] || r.consent, detail: join(r.company, `מקור: ${sources.join(', ')}`) };
  }],
];

// keys: [{ phone_key, email_key }] -> one list of items per key, in the same order.
export async function serviceMatches(db, keys) {
  const phones = [...new Set(keys.map((k) => k.phone_key).filter((p) => p && p.length >= 8))];
  const emails = [...new Set(keys.map((k) => k.email_key).filter(Boolean))];
  const out = keys.map(() => []);
  if (!phones.length && !emails.length) return out;
  const tasks = SOURCES.map(([entity, kind, label, pf, ef, pick]) => async () => {
    const ors = [
      ...phones.map((p) => ({ [pf]: { $regex: phonePattern(p) } })),
      ...emails.map((e) => ({ [ef]: { $regex: `^\\s*${escapeRe(e)}\\s*$`, $options: 'i' } })),
    ];
    const res = await db[entity].filter(ors.length === 1 ? ors[0] : { $or: ors }, { sort: '-created_date', limit: 500 }).catch((e) => { console.error('history lookup failed', entity, e.message); return { items: [] }; });
    for (const r of res.items || []) {
      const info = pick(r);
      if (!info) continue;
      const pk = phoneKey(r[pf]), ek = emailKey(r[ef]);
      keys.forEach((k, i) => {
        if ((k.phone_key && pk === k.phone_key) || (k.email_key && ek === k.email_key)) out[i].push({ kind, label, ...info, date: day(info.date), system: 'שירות', id: r.id });
      });
    }
  });
  for (let i = 0; i < tasks.length; i += 5) await Promise.all(tasks.slice(i, i + 5).map((t) => t()));
  return out;
}

export function summarize(items) {
  const sorted = [...items].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const kinds = [...new Set(sorted.map((i) => i.kind))];
  return { existing: sorted.some((i) => i.kind !== 'blocked'), blocked: kinds.includes('blocked'), kinds, items: sorted.slice(0, 30) };
}

export function cleanKeys(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, 300).map((k) => ({ phone_key: phoneKey(k?.phone_key ?? k?.phone).slice(0, 15), email_key: emailKey(k?.email_key ?? k?.email).slice(0, 150) }));
}
