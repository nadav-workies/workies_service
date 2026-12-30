// workies: one server function for all guest-booking screens (AIO guest doc v1.0, chapter 3).
// The key stays on the server. Screens never call Workies directly.
// Reads the AIO_GUEST_API_KEY secret (the real guest key) and, while it is missing, AIO_TEST_API_KEY.
// It does not touch AIO_API_KEY (the tenants' key), aio.ts or any table.
// Calls only /api/ext/v1/guest paths, plus /api/ext/v1/ping for the connection check (chapter 7).
import { secrets } from 'base44:runtime';

const ROOT = 'https://workies-aio-docs-production.up.railway.app/api/ext/v1';
const BASE = ROOT + '/guest';
const enc = encodeURIComponent;
const query = (p) => new URLSearchParams(
  Object.entries(p || {}).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)]),
);

// Only these actions are open to the screens (ping is the connection check only)
const ACTIONS = {
  ping: () => ['GET', null],
  content: () => ['GET', '/content'],
  spaces: () => ['GET', '/spaces'],
  space: (p) => ['GET', `/spaces/${enc(p.spaceId)}`],
  calendar: (p) => ['GET', `/spaces/${enc(p.spaceId)}/calendar?${query({ from: p.from, days: p.days })}`],
  search: (p) => ['GET', `/search?${query(p)}`],
  price: (p) => ['POST', '/price', p],
  book: (p) => ['POST', '/bookings', p],
  booking: (p) => ['GET', `/bookings/${enc(p.bookingId)}`],
  pay: (p) => ['POST', `/bookings/${enc(p.bookingId)}/payment`, {}],
  quote: (p) => ['POST', '/quote-requests', p],
};

const fail = (code, message, retryable) => ({ ok: false, status: 0, data: { error: { code, message, retryable } }, retryAfter: null });

export default async function (req) {
  try {
    const { action, params = {}, clickId } = await req.json().catch(() => ({}));
    if (typeof action !== 'string' || !Object.hasOwn(ACTIONS, action)) {
      return Response.json(fail('BAD_REQUEST', 'פעולה לא מוכרת', false));
    }
    const key = String(secrets.get('AIO_TEST_API_KEY') || '').trim(); // guest-final-test: test key only, for checking screens in the preview
    if (!key) return Response.json(fail('KEY_REVOKED', 'ההזמנה באינטרנט סגורה כרגע', false));

    const [method, path, body] = ACTIONS[action](params || {});
    const url = action === 'ping' ? ROOT + '/ping' : BASE + path;
    const headers = { Authorization: `Bearer ${key}`, Accept: 'application/json' };
    if (body) headers['Content-Type'] = 'application/json';
    if (clickId) headers['Idempotency-Key'] = String(clickId);

    // The visitor's network address: limits flooding by one visitor, and is recorded next to the terms acceptance
    const visitorIp = (req.headers.get('x-forwarded-for') ?? req.headers.get('cf-connecting-ip') ?? '').split(',')[0].trim() || undefined;

    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify({ ...body, visitorIp }) : undefined,
        signal: AbortSignal.timeout(60_000),
      });
    } catch {
      return Response.json(fail('TEMPORARILY_UNAVAILABLE', 'אין תשובה כרגע. נסו שוב בעוד רגע', true));
    }
    const data = await res.json().catch(() => ({ error: { code: 'INTERNAL', message: 'אירעה תקלה, נסו שוב', retryable: true } }));
    return Response.json({ ok: res.ok, status: res.status, data, retryAfter: res.headers.get('Retry-After') });
  } catch (error) {
    return Response.json(fail('INTERNAL', 'אירעה תקלה, נסו שוב', true), { status: 500 });
  }
}