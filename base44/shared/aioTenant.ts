import { secrets } from 'base44:runtime';

// The tenant side of the AIO API: identification by phone and an emailed code, and the tenant's own bookings and credits.
// AIO is the source of truth, so nothing here is copied into local bookings. The session token never leaves the server.

const read = (name) => { try { return String(secrets.get(name) || '').trim(); } catch { return ''; } };
const DOWN = 'מערכת החדרים לא זמינה כרגע. הפעולה לא נשמרה, נסו שוב בעוד דקה.';
const CONFIG = 'השירות אינו זמין כרגע. פנו לצוות Workies.';
const TEXT = {
  KEY_REVOKED: CONFIG, SCOPE_MISSING: CONFIG, ORIGIN_NOT_ALLOWED: CONFIG,
  CODE_INVALID: 'הקוד שגוי או שפג תוקפו. אפשר לבקש קוד חדש.',
  TENANT_SESSION_EXPIRED: 'ההזדהות פגה. יש להזדהות שוב בראש העמוד כדי להמשיך.',
  INSUFFICIENT_CREDITS: 'אין מספיק קרדיטים להזמנה הזו. ההזמנה לא נוצרה.',
  EDIT_CUTOFF: 'המועד האחרון לשינוי או ביטול בפורטל עבר. לשינוי, פנו לצוות.',
  NOT_FOUND: 'ההזמנה לא נמצאה ביומן AIO.',
  SLOT_TAKEN: 'המועד נתפס בינתיים. בחרו שעה אחרת או חדר אחר.',
  IDEMPOTENCY_CONFLICT: 'הבקשה כבר נשלחה עם פרטים אחרים. בדקו את רשימת ההזמנות ונסו שוב.',
  RATE_LIMITED: 'נשלחו יותר מדי בקשות. נסו שוב בעוד כמה דקות.',
  INTERNAL: DOWN, TEMPORARILY_UNAVAILABLE: DOWN,
};
// 401 is kept for the app's own sign-in, so AIO's 401 answers are returned with another status.
const HTTP = { CODE_INVALID: 400, TENANT_SESSION_EXPIRED: 403, KEY_REVOKED: 503, INTERNAL: 503 };

// When AIO explains a rejection, its own wording is shown. Configuration and outage messages stay ours.
const OWN_TEXT = ['KEY_REVOKED', 'SCOPE_MISSING', 'ORIGIN_NOT_ALLOWED', 'INTERNAL', 'TEMPORARILY_UNAVAILABLE'];
export const aioError = (code, status, message) => Object.assign(new Error((!OWN_TEXT.includes(code) && message) || TEXT[code] || DOWN), { aio: true, code, status: HTTP[code] || status || 503 });

async function once(path, { method = 'GET', body, session, idem }) {
  const url = read('AIO_API_URL').replace(/\/+$/, ''), key = read('AIO_API_KEY');
  if (!/^https:\/\//i.test(url) || !key) throw aioError('KEY_REVOKED');
  const headers = { Authorization: `Bearer ${key}`, Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (session) headers['X-Tenant-Session'] = session;
  if (idem) headers['Idempotency-Key'] = idem;
  let res;
  try {
    res = await fetch(`${url}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(method === 'GET' ? 12_000 : 25_000) });
  } catch {
    throw aioError('TEMPORARILY_UNAVAILABLE', 503);
  }
  const data = await res.json().catch(() => null);
  if (res.ok && data) return data;
  const err = data?.error || {};
  console.error('aio call failed', method, path.split('?')[0], res.status, err.code || '');
  throw aioError(err.code || (res.status >= 500 ? 'TEMPORARILY_UNAVAILABLE' : 'BAD_REQUEST'), res.status, err.message);
}

// A temporary failure is tried once more, only where repeating is safe: reads, and a create that carries its idempotency key.
export async function aioCall(path, opts = {}) {
  try {
    return await once(path, opts);
  } catch (e) {
    const safe = !opts.method || opts.method === 'GET' || opts.idem;
    if (!safe || e.status !== 503 || e.code === 'KEY_REVOKED') throw e;
  }
  // Same request, same Idempotency-Key, after a short pause. Never a new key here.
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    try {
      return await once(path, opts);
    } catch (e) {
      if (e.status !== 503 || e.code === 'KEY_REVOKED' || i === 2) throw e;
    }
  }
}

const drop = (sr, id) => sr.entities.AioTenantSession.delete(id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));

// The saved session of this user, when it is still valid.
export async function getSession(sr, userId) {
  const { items } = await sr.entities.AioTenantSession.filter({ user_id: userId }, { limit: 1, sort: '-created_date' });
  const row = items[0];
  if (!row) return { row: null, expired: false };
  if (new Date(row.expires_at).getTime() > Date.now()) return { row, expired: false };
  await drop(sr, row.id);
  return { row: null, expired: true };
}

// Runs a tenant call with the saved session. When AIO says the session ended, it is removed so the user identifies again.
export async function withTenant(sr, userId, fn) {
  const { row } = await getSession(sr, userId);
  if (!row) throw aioError('TENANT_SESSION_EXPIRED');
  try {
    return await fn(row.session);
  } catch (e) {
    if (e.code === 'TENANT_SESSION_EXPIRED') await drop(sr, row.id);
    throw e;
  }
}

// AIO expects the phone as 05X-XXXXXXX.
export function aioPhone(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (!/^0\d{8,9}$/.test(d)) return null;
  return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 2)}-${d.slice(2)}`;
}

// contact is exactly one of { phone } or { email }, sent the same way to both identification steps.
export const identifyStart = (contact) => aioCall('/tenant/identify/start', { method: 'POST', body: contact });

// The session is kept until the expiry AIO returns (up to a week), or until AIO says it ended.
export async function requestSession(contact, code) {
  const res = await aioCall('/tenant/identify/verify', { method: 'POST', body: { ...contact, code } });
  if (!res.tenantSession || !res.expiresAt) throw aioError('TEMPORARILY_UNAVAILABLE', 503);
  return res;
}

export const identifyVerify = async (sr, user, contact, code) => saveSession(sr, user, contact, await requestSession(contact, code));

export async function saveSession(sr, user, contact, res) {
  const old = await sr.entities.AioTenantSession.filter({ user_id: user.id }, { limit: 20 });
  for (const o of old.items) await drop(sr, o.id);
  await sr.entities.AioTenantSession.create({
    user_id: user.id, user_email: user.email, session: res.tenantSession, expires_at: new Date(res.expiresAt).toISOString(), phone: contact.phone || '', email: contact.email || '',
    company_name: res.customer?.companyName || '', office_number: String(res.customer?.officeNumber || ''),
  });
}

export async function endSession(sr, userId) {
  const { row } = await getSession(sr, userId);
  if (!row) return;
  await aioCall('/tenant/session/end', { method: 'POST', session: row.session, body: {} }).catch((e) => console.error('aio session end failed', e.code));
  await drop(sr, row.id);
}

// AIO answers in Israel time with an offset, so the date and the hour are read straight from the text.
const toBooking = (b, rooms) => {
  const space = rooms[String(b.roomId)];
  return {
    id: b.bookingId, aio: true, booking_number: b.bookingId, space_id: space?.id || null, space_name: space?.name || b.roomName || '',
    date: String(b.start).slice(0, 10), start: String(b.start).slice(11, 16), end: String(b.end).slice(11, 16), unit: 'hour',
    title: b.subject || '', channel: b.channel || '', notes: '', credits: b.credits || 0, payment_method: 'credits',
    status: /cancel/i.test(b.status || '') ? 'cancelled' : 'confirmed', can_change_until: b.canChangeUntil || null,
  };
};

export async function tenantBookings(session, tab, spaces) {
  const res = await aioCall(`/tenant/bookings?tab=${tab}`, { session });
  const rooms = Object.fromEntries(spaces.filter((s) => s.aio_id).map((s) => [String(s.aio_id), s]));
  return (res.bookings || []).map((b) => toBooking(b, rooms));
}

// What the calendar shows for this user: not identified, or the customer with the bookings and credits read from AIO right now.
export async function tenantState(sr, userId, spaces) {
  const { row, expired } = await getSession(sr, userId);
  if (!row) return { identified: false, expired };
  const who = { identified: true, company: row.company_name || '', office: row.office_number || '', expires_at: row.expires_at };
  try {
    const [bookings, c] = await Promise.all([tenantBookings(row.session, 'upcoming', spaces), aioCall('/tenant/credits', { session: row.session })]);
    return {
      ...who, ok: true, bookings,
      credits: { available: c.available ?? 0, monthly: c.monthlyAllotment ?? 0, monthly_left: c.monthlyLeft ?? 0, package_left: c.packageLeft ?? 0, as_of: c.asOf || null },
    };
  } catch (e) {
    if (!e.aio) throw e;
    if (e.code !== 'TENANT_SESSION_EXPIRED') return { ...who, ok: false };
    await drop(sr, row.id);
    return { identified: false, expired: true };
  }
}

// Read fresh from AIO before a change or a cancel: the booking must be the tenant's own and still inside its change window.
// Only canChangeUntil decides: a booking made by the staff is changeable when AIO gives it a deadline.
export async function changeable(session, id, spaces) {
  const b = (await tenantBookings(session, 'upcoming', spaces)).find((x) => x.id === id);
  if (!b) throw aioError('NOT_FOUND', 404);
  if (!b.can_change_until) throw aioError('RULE_VIOLATION', 422, 'את ההזמנה הזו משנים דרך צוות השירות של Workies.');
  if (new Date(b.can_change_until).getTime() <= Date.now()) throw aioError('EDIT_CUTOFF', 403);
  return b;
}

const times = ({ date, start, end }) => ({ start: `${date}T${start}`, end: `${date}T${end}` });
// subject: absent keeps it, "" or null deletes it, text replaces it (200 characters at most).
const subjectPart = (s) => (s === undefined ? {} : { subject: s === null || s === '' ? '' : String(s).slice(0, 200) });

export const tenantCreate = (session, slot, idem) => aioCall('/tenant/bookings', {
  method: 'POST', session, idem, body: { roomId: slot.roomId, ...times(slot), ...(slot.subject ? { subject: String(slot.subject).slice(0, 200) } : {}) },
});
export const tenantUpdate = (session, id, slot) => aioCall(`/tenant/bookings/${id}`, { method: 'PATCH', session, body: { ...times(slot), roomId: slot.roomId, ...subjectPart(slot.subject) } });
export const tenantCancel = (session, id) => aioCall(`/tenant/bookings/${id}/cancel`, { method: 'POST', session, body: {} });