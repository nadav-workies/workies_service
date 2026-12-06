import { aioCall, aioPhone } from './aioTenant.ts';

// Verifying a link request: the contact the user typed is checked against AIO, and Workies emails a code
// to the address linked to that customer. The user never chooses where the code goes.

const CODE_TTL_MS = 10 * 60_000;
const RESEND_GAP_MS = 60_000;
const WINDOW_MS = 60 * 60_000;
const MAX_SENDS = 5;
const MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const err = (status, message) => Object.assign(new Error(message), { linkStatus: status });
const notFound = (e) => (e.status === 404 ? null : Promise.reject(e));

async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const maskEmail = (email) => {
  const [name, domain] = String(email).split('@');
  return `${name.slice(0, 2)}${'*'.repeat(Math.max(2, name.length - 2))}@${domain}`;
};

// Email or phone, normalized. Throws when it is neither.
export function parseContact(raw) {
  const v = String(raw || '').trim();
  if (EMAIL_RE.test(v) && v.length <= 150) return { email: v.toLowerCase() };
  const phone = aioPhone(v);
  if (phone) return { phone };
  throw err(400, 'יש להזין כתובת מייל או מספר טלפון תקינים');
}

// AIO answers POST /tenant/lookup with { found, customer: { email, companyName, officeNumber } }.
// While AIO does not expose this endpoint yet (404), the customer cards synced from AIO are checked instead.
async function lookupAio(contact) {
  try {
    const res = await aioCall('/tenant/lookup', { method: 'POST', body: contact });
    const c = res.customer || {};
    return { checked: true, match: res.found && EMAIL_RE.test(c.email || '') ? { email: c.email, name: c.companyName || '', office: String(c.officeNumber || ''), source: 'aio' } : null };
  } catch (e) {
    if (e.status === 404 && e.code === 'BAD_REQUEST') return { checked: false };
    throw e;
  }
}

const phoneVariants = (p) => {
  const d = p.replace(/\D/g, '');
  return [p, d, `+972${d.slice(1)}`, `972${d.slice(1)}`, `${d.slice(0, 3)} ${d.slice(3)}`];
};

async function lookupLocal(sr, contact) {
  const field = contact.email ? 'email' : 'phone';
  const values = contact.email ? [contact.email] : phoneVariants(contact.phone);
  const tenants = (await sr.entities.RoomTenant.filter({ [field]: { $in: values } }, { limit: 10 })).items;
  const t = tenants.find((x) => x.customer_status !== 'archived' && EMAIL_RE.test(x.email || ''));
  if (t) return { email: t.email, name: t.customer_name || '', office: t.room_number || '', source: 'local' };
  for (const e of (await sr.entities.CustomerEmployee.filter({ [field]: { $in: values } }, { limit: 10 })).items) {
    const tenant = await sr.entities.RoomTenant.get(e.tenant_id).catch(notFound);
    if (tenant && tenant.customer_status !== 'archived' && EMAIL_RE.test(e.email || tenant.email || '')) {
      return { email: e.email || tenant.email, name: tenant.customer_name || '', office: tenant.room_number || '', source: 'local' };
    }
  }
  return null;
}

// Step 1: find the customer and email a fresh code to the linked address.
export async function startLink(sr, user, raw) {
  const contact = parseContact(raw);
  const prev = (await sr.entities.LinkVerification.filter({ user_id: user.id }, { limit: 1, sort: '-created_date' })).items[0];
  const now = Date.now();
  const inWindow = prev?.window_start && now - new Date(prev.window_start).getTime() < WINDOW_MS;
  if (prev?.last_sent_at && now - new Date(prev.last_sent_at).getTime() < RESEND_GAP_MS) throw err(429, 'קוד נשלח ממש עכשיו. אפשר לבקש קוד חדש בעוד דקה.');
  if (inWindow && (prev.sends || 0) >= MAX_SENDS) throw err(429, 'נשלחו יותר מדי קודים. נסו שוב בעוד שעה.');

  const aio = await lookupAio(contact);
  const match = aio.checked ? aio.match : await lookupLocal(sr, contact);
  if (!match) throw err(404, 'לא מצאנו לקוח עם הפרטים האלה במערכת. בדקו את המייל או הטלפון, או פנו לצוות Workies.');

  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
  const salt = crypto.randomUUID();
  const row = {
    user_id: user.id, contact: contact.email || contact.phone, target_email: match.email,
    code_hash: await sha(`${salt}:${code}`), salt, attempts: 0,
    expires_at: new Date(now + CODE_TTL_MS).toISOString(), last_sent_at: new Date(now).toISOString(),
    sends: inWindow ? (prev.sends || 0) + 1 : 1, window_start: inWindow ? prev.window_start : new Date(now).toISOString(),
    customer_name: match.name, office_number: match.office, source: match.source,
  };
  if (prev) await sr.entities.LinkVerification.update(prev.id, row);
  else await sr.entities.LinkVerification.create(row);

  // The code is sent directly and kept out of the message log.
  const res = await sr.integrations.Core.SendEmail({
    to: match.email, template_name: 'LinkVerificationCode', category: 'transactional',
    variables: { code, customer: match.name || 'הלקוח', first_name: String(user.full_name || '').trim().split(' ')[0] || 'שלום' },
  });
  const failed = res?.success === false;
  await sr.entities.NotificationLog.create({
    source: 'bookings', notification_key: 'link_verification_code', recipient_email: match.email, recipient_type: 'user',
    subject: 'קוד אימות לשיוך חשבון', template_name: 'LinkVerificationCode', status: failed ? 'failed' : 'sent',
    sent_at: new Date().toISOString(), ...(failed ? { error_message: res.reason || res.message || '' } : {}),
  });
  if (failed) throw err(502, 'לא הצלחנו לשלוח את הקוד למייל המקושר. פנו לצוות Workies.');
  return { email: maskEmail(match.email) };
}

// Step 2: check the code. On success the verified link request is saved for the team.
export async function verifyLink(sr, user, rawCode) {
  const code = String(rawCode || '').trim();
  if (!/^\d{6}$/.test(code)) throw err(400, 'יש להזין את 6 הספרות שהתקבלו במייל');
  const row = (await sr.entities.LinkVerification.filter({ user_id: user.id }, { limit: 1, sort: '-created_date' })).items[0];
  if (!row?.code_hash) throw err(400, 'לא נמצא קוד פעיל. בקשו קוד חדש.');
  if (new Date(row.expires_at).getTime() < Date.now()) throw err(400, 'פג תוקף הקוד. בקשו קוד חדש.');
  if ((row.attempts || 0) >= MAX_ATTEMPTS) throw err(429, 'יותר מדי ניסיונות שגויים. בקשו קוד חדש.');
  if (await sha(`${row.salt}:${code}`) !== row.code_hash) {
    await sr.entities.LinkVerification.update(row.id, { attempts: (row.attempts || 0) + 1 });
    const left = MAX_ATTEMPTS - (row.attempts || 0) - 1;
    throw err(400, left > 0 ? `הקוד שגוי. נותרו ${left} ניסיונות.` : 'הקוד שגוי. בקשו קוד חדש.');
  }
  await sr.entities.LinkVerification.update(row.id, { code_hash: '', attempts: 0 });

  const text = [row.customer_name, row.office_number && `משרד ${row.office_number}`].filter(Boolean).join(' · ') || row.contact;
  const data = {
    user_id: user.id, user_name: user.full_name, user_email: user.email, status: 'pending', source: 'request', reason: '',
    requested_text: text.slice(0, 150), verified_contact: row.contact, verified_email: row.target_email,
    verified_at: new Date().toISOString(), verified_source: row.source,
  };
  const existing = (await sr.entities.BookingMember.filter({ user_id: user.id }, { limit: 1, sort: '-created_date' })).items[0];
  if (existing) await sr.entities.BookingMember.update(existing.id, data);
  else await sr.entities.BookingMember.create(data);
  return { ok: true };
}