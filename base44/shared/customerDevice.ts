import { identifyStart, requestSession, saveSession, endSession, aioError } from './aioTenant.ts';

// A customer without a Base44 account: identified once against AIO, then recognized by a random key kept on the device.
// Only the hash of the key is stored. Who the customer is always comes from here, never from the request.

const DAY = 86_400_000;
const DEVICE_DAYS = 90;
const WINDOW_MS = 3_600_000;
const RESEND_GAP_MS = 60_000;
const MAX_SENDS = 5;
const MAX_FAILS = 8;
const TOKEN_RE = /^[0-9a-f]{64}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const RECEPTION = 'אם הפרטים שלך לא רשומים בכרטיס החברה, יש לפנות לקבלה של Workies כדי להוסיף אותם.';

const notFound = (e) => (e.status === 404 ? null : Promise.reject(e));
const iso = (ms) => new Date(ms).toISOString();
const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const limit = (message) => aioError('RATE_LIMITED', 429, message);

export const deviceUser = (row) => ({ id: `device:${row.id}`, email: row.email || '', full_name: row.person_name || row.company_name || '', role: 'user', device: row });

// The device behind this key, or null. A customer whose card was archived is signed out at once.
export async function getDevice(sr, token) {
  if (typeof token !== 'string' || !TOKEN_RE.test(token)) return null;
  const row = (await sr.entities.CustomerDevice.filter({ token_hash: await sha(token) }, { limit: 1 })).items[0];
  if (!row) return null;
  const tenant = row.tenant_id ? await sr.entities.RoomTenant.get(row.tenant_id).catch(notFound) : null;
  const closed = row.tenant_id && (!tenant || tenant.customer_status === 'archived');
  if (closed || new Date(row.expires_at).getTime() <= Date.now()) {
    await sr.entities.CustomerDevice.delete(row.id).catch(notFound);
    return null;
  }
  // Renewed by use, at most once a day. Without a matching card the device lives only as long as the AIO session.
  if (tenant && Date.now() - new Date(row.last_seen_at || 0).getTime() > DAY) {
    return sr.entities.CustomerDevice.update(row.id, { last_seen_at: iso(Date.now()), expires_at: iso(Date.now() + DEVICE_DAYS * DAY) });
  }
  return row;
}

async function attempts(sr, contact) {
  const contact_hash = await sha(`identify:${contact.email || contact.phone}`);
  const row = (await sr.entities.CustomerIdentifyAttempt.filter({ contact_hash }, { limit: 1, sort: '-created_date' })).items[0];
  if (!row) return sr.entities.CustomerIdentifyAttempt.create({ contact_hash, window_start: iso(Date.now()), sends: 0, fails: 0 });
  if (Date.now() - new Date(row.window_start || 0).getTime() < WINDOW_MS) return row;
  return sr.entities.CustomerIdentifyAttempt.update(row.id, { window_start: iso(Date.now()), sends: 0, fails: 0 });
}

export async function startIdentify(sr, contact) {
  const row = await attempts(sr, contact);
  if (row.last_sent_at && Date.now() - new Date(row.last_sent_at).getTime() < RESEND_GAP_MS) throw limit('קוד נשלח ממש עכשיו. אפשר לבקש קוד חדש בעוד דקה.');
  if ((row.sends || 0) >= MAX_SENDS) throw limit('נשלחו יותר מדי קודים. נסו שוב בעוד שעה או פנו לקבלה.');
  await sr.entities.CustomerIdentifyAttempt.update(row.id, { sends: (row.sends || 0) + 1, last_sent_at: iso(Date.now()) });
  try {
    await identifyStart(contact);
  } catch (e) {
    if (e.code === 'NOT_FOUND') throw aioError('NOT_REGISTERED', 404, `לא מצאנו לקוח עם הפרטים האלה. ${RECEPTION}`);
    throw e;
  }
}

const phoneForms = (p) => {
  const d = p.replace(/\D/g, '');
  return [p, d, `+972${d.slice(1)}`, `972${d.slice(1)}`];
};

// The local card of the contact AIO just verified. It counts only when it belongs to the company AIO named.
async function localCard(sr, contact, key) {
  const query = contact.email ? { email: { $in: [contact.email] } } : { phone: { $in: phoneForms(contact.phone) } };
  const same = (t) => t && t.customer_status !== 'archived' && norm(t.customer_name) === key;
  const tenant = (await sr.entities.RoomTenant.filter(query, { limit: 20 })).items.find(same);
  if (tenant) return { tenant, name: tenant.contact_name, email: tenant.email };
  for (const e of (await sr.entities.CustomerEmployee.filter(query, { limit: 10 })).items) {
    const t = await sr.entities.RoomTenant.get(e.tenant_id).catch(notFound);
    if (same(t)) return { tenant: t, name: e.name, email: e.email || t.email };
  }
  return {};
}

// Checks the code with AIO and returns a new device key. An older key of the same device is dropped.
export async function verifyIdentify(sr, contact, code, oldToken) {
  const tries = await attempts(sr, contact);
  if ((tries.fails || 0) >= MAX_FAILS) throw limit('יותר מדי ניסיונות שגויים. נסו שוב בעוד שעה או פנו לקבלה.');
  let res;
  try {
    res = await requestSession(contact, code);
  } catch (e) {
    if (e.code === 'CODE_INVALID') await sr.entities.CustomerIdentifyAttempt.update(tries.id, { fails: (tries.fails || 0) + 1 });
    throw e;
  }
  const c = res.customer || {};
  const company = String(c.companyName || '').trim();
  if (!company) throw aioError('NOT_REGISTERED', 404, `הזיהוי הצליח, אבל לא נמצאה חברה בכרטיס. ${RECEPTION}`);
  const key = norm(company);
  const card = await localCard(sr, contact, key);
  const email = contact.email || (EMAIL_RE.test(c.email || '') ? c.email : '') || card.email || '';
  const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const row = await sr.entities.CustomerDevice.create({
    token_hash: await sha(token), customer_key: key, company_name: company, office_number: String(c.officeNumber || card.tenant?.room_number || ''),
    aio_customer_id: String(c.id ?? c.customerId ?? ''), tenant_id: card.tenant?.id || '', person_name: card.name || '',
    email: String(email).toLowerCase(), phone: contact.phone || '', last_seen_at: iso(Date.now()),
    expires_at: card.tenant ? iso(Date.now() + DEVICE_DAYS * DAY) : new Date(res.expiresAt).toISOString(),
  });
  await saveSession(sr, deviceUser(row), contact, res);
  await sr.entities.CustomerIdentifyAttempt.update(tries.id, { fails: 0, sends: 0 });
  await endDevice(sr, oldToken);
  return { token, row };
}

export async function endDevice(sr, token) {
  const row = await getDevice(sr, token);
  if (!row) return;
  await endSession(sr, `device:${row.id}`);
  await sr.entities.CustomerDevice.delete(row.id).catch(notFound);
}
