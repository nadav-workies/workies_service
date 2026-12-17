import { secrets } from 'base44:runtime';
import { sendLoggedEmail } from './messageLog.ts';
import { sendBookingEmail } from './bookingEmailPrefs.ts';
import { aioBusyChecked } from './aio.ts';

// Guest room booking. This module is the single layer that reads the catalog and the calendar.
// It works on the local copy until the AIO API is ready; only this file changes when it is.

export const APP_URL = 'https://service.workies.co.il';
export const VAT_RATE = 0.18;
export const HOLDING = ['awaiting_payment', 'quote_sent', 'paid_pending_approval', 'confirmed'];
export const PAYABLE = ['awaiting_payment', 'quote_sent', 'expired'];
const UNPAID_HOLD = ['awaiting_payment', 'quote_sent'];
const TENANT_ACTIVE = ['confirmed', 'pending_approval', 'awaiting_payment'];
const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const RULE_DEFAULTS = { hours_from: '07:00', hours_to: '21:00', closed_weekdays: [5, 6], guest_hold_minutes: 15, sumit_income_field: 'none', notify_email: '', guest_contact: '' };

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const pad = (n) => String(n).padStart(2, '0');
export const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const naive = (date, time = '00:00') => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), +time.slice(0, 2), +time.slice(3));
export const addDays = (date, n) => new Date(naive(date) + n * 86_400_000).toISOString().slice(0, 10);
export const weekday = (date) => new Date(naive(date)).getUTCDay();
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const notFound = (e) => (e.status === 404 ? null : Promise.reject(e));
export const modelOf = (s) => s.pricing_model || 'hourly';

function ilParts(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export const nowIL = () => ilParts(new Date());
// The real instant of a wall-clock time in Israel.
export function ilInstant(date, time) {
  const guess = naive(date, time);
  const shown = ilParts(new Date(guess));
  return new Date(guess - (naive(shown.date, shown.time) - guess));
}

export async function all(entity, query, sort = 'date') {
  const rows = [];
  let cursor;
  do {
    const page = await entity.filter(query, { limit: 500, cursor, sort });
    rows.push(...page.items);
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return rows;
}

export async function getRules(sr) {
  const saved = (await sr.entities.BookingRules.filter({ key: 'default' }, { limit: 1 })).items[0] || {};
  const rules = { ...RULE_DEFAULTS };
  for (const k of Object.keys(RULE_DEFAULTS)) if (saved[k] !== undefined && saved[k] !== null && saved[k] !== '') rules[k] = saved[k];
  return rules;
}

export const loadSpaces = async (sr) => (await sr.entities.BookingSpace.list({ limit: 200, sort: 'sort_order' })).items;
export const loadAddons = async (sr) => (await sr.entities.BookingAddon.list({ limit: 200, sort: 'sort_order' })).items.filter((a) => a.is_active && a.pricing !== 'quote');

const blockIds = (space, spaces) => [...new Set([
  space.id, ...(space.linked_space_ids || []),
  ...spaces.filter((s) => (s.linked_space_ids || []).includes(space.id)).map((s) => s.id),
])];

// The booked hours, and the calendar block around them including the space's buffers.
export function slotFor(space, start, minutes, rules) {
  const daily = modelOf(space) === 'daily';
  const s = daily ? rules.hours_from : start;
  const e = daily ? rules.hours_to : fromMin(toMin(start) + minutes);
  return {
    start: s, end: e,
    block_start: fromMin(Math.max(0, toMin(s) - (space.buffer_before_min || 0))),
    block_end: fromMin(Math.min(1439, toMin(e) + (space.buffer_after_min || 0))),
  };
}

// Guest bookings that hold a slot right now, in the shape the calendar uses.
export async function guestBlocks(sr, query) {
  const nowIso = new Date().toISOString();
  const rows = await all(sr.entities.GuestBooking, { ...query, status: { $in: HOLDING } });
  return rows
    .filter((g) => !UNPAID_HOLD.includes(g.status) || (g.hold_expires_at || '') > nowIso)
    .map((g) => ({ id: g.id, space_id: g.space_id, date: g.date, start: g.block_start || g.start, end: g.block_end || g.end, created_date: g.created_date, guest: true }));
}

// Hours taken in AIO on one date. 'strict' stops when AIO cannot be read (used right before saving or confirming),
// 'soft' shows the local picture when AIO is down (search and the time picker), 'off' skips AIO.
async function aioFor(spaces, date, spaceId, mode) {
  if (mode === 'off' || date < nowIL().date) return [];
  const space = spaces.find((s) => s.id === spaceId);
  const ids = space ? blockIds(space, spaces) : spaces.map((s) => s.id);
  const read = aioBusyChecked(spaces, ids, [date]);
  // Soft: null marks that AIO could not be read, so the caller never offers an AIO-bound space as free.
  return mode === 'soft' ? read.catch(() => null) : read;
}

// True when a space shares its calendar with a room in AIO (itself or a linked space).
export const aioBound = (space, spaces) => blockIds(space, spaces).some((id) => spaces.find((s) => s.id === id)?.aio_id);

// Everything that blocks a space on one date: customer bookings, guest bookings and AIO, spread to linked spaces.
export async function busyFor(sr, spaces, date, excludeId, { aio = 'strict', spaceId } = {}) {
  const [tenant, guests, remote] = await Promise.all([
    all(sr.entities.SpaceBooking, { date, status: { $in: TENANT_ACTIVE } }),
    guestBlocks(sr, { date }),
    aioFor(spaces, date, spaceId, aio),
  ]);
  const byId = Object.fromEntries(spaces.map((s) => [s.id, s]));
  const out = [];
  for (const r of [...tenant, ...guests, ...(remote || [])]) {
    const space = byId[r.space_id];
    if (!space || r.id === excludeId) continue;
    for (const id of blockIds(space, spaces)) out.push({ id: r.id, space_id: id, start: r.start, end: r.end, created_date: r.created_date });
  }
  // aioDown: in 'soft' mode AIO could not be read. AIO-bound spaces must then be shown as unverified, not free.
  return Object.assign(out, { aioDown: remote === null });
}
export const clashes = (busy, spaceId, slot) => busy.filter((b) => b.space_id === spaceId && b.start < slot.block_end && slot.block_start < b.end);
export const isFree = (busy, spaceId, slot) => clashes(busy, spaceId, slot).length === 0;

// The only place a price is calculated. Amounts never come from the browser.
export function priceBooking({ space, minutes, addons, picks, coupon, override }) {
  const line = (kind, name, quantity, unit_price, income_code, extra = {}) => {
    const net = round2(quantity * unit_price);
    const vat = round2(net * VAT_RATE);
    return { kind, name, quantity, unit_price, net, vat, gross: round2(net + vat), income_code: income_code || '', ...extra };
  };
  const hours = round2(Math.max(minutes, space.min_minutes || 60) / 60);
  const lines = [override != null
    ? line('space', space.name, 1, override, space.income_code)
    : line('space', space.name, modelOf(space) === 'hourly' ? hours : 1, space.guest_price || 0, space.income_code)];
  const seen = new Set();
  for (const p of Array.isArray(picks) ? picks : []) {
    const a = addons.find((x) => x.id === p?.id && (x.space_ids || []).includes(space.id));
    if (!a || seen.has(a.id)) continue;
    seen.add(a.id);
    const counted = ['quantity', 'per_person'].includes(a.pricing);
    const qty = counted ? Math.min(500, Math.max(1, Math.round(Number(p.qty) || 1))) : 1;
    lines.push(line('addon', a.name, qty, a.pricing === 'included' ? 0 : a.price || 0, a.income_code, { addon_id: a.id }));
  }
  let discount = 0;
  if (coupon) {
    const sp = lines[0];
    discount = round2(Math.min(sp.net, coupon.discount_type === 'percent' ? (sp.net * coupon.value) / 100 : coupon.value));
    if (discount > 0) lines[0] = line('space', `${sp.name} (קופון ${coupon.code})`, 1, round2(sp.net - discount), sp.income_code);
  }
  const sum = (k) => round2(lines.reduce((s, l) => s + l[k], 0));
  return { lines, total_net: sum('net'), total_vat: sum('vat'), total_gross: sum('gross'), discount_total: discount, coupon_code: discount > 0 ? coupon.code : '' };
}

// ---- Sumit ----
export function sumitCreds() {
  const id = secrets.get('SUMIT_COMPANY_ID');
  const key = secrets.get('SUMIT_API_KEY');
  return id && key ? { CompanyID: Number(id), APIKey: key } : null;
}

async function sumit(path, body) {
  const res = await fetch(`https://api.sumit.co.il${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000),
  });
  const json = await res.json();
  if (json.Status !== 0) throw new Error(json.UserErrorMessage || json.TechnicalErrorDetails || 'Sumit request failed');
  return json.Data || {};
}

// Opens a Sumit payment page: one line per item, each carrying its own income code.
export async function beginPayment(creds, b, incomeField, opts = {}) {
  const data = await sumit('/billing/payments/beginredirect/', {
    Credentials: creds,
    Customer: { Name: b.customer_name, Phone: b.customer_phone, EmailAddress: b.customer_email, CompanyNumber: b.customer_id_number, SearchMode: 0 },
    Items: b.lines.filter((l) => l.gross > 0).map((l) => ({
      Item: {
        Name: l.name,
        ...(incomeField === 'sku' ? { SKU: l.income_code } : incomeField === 'external_identifier' ? { ExternalIdentifier: l.income_code } : {}),
      },
      Quantity: 1, UnitPrice: l.gross,
      Description: l.quantity !== 1 ? `${l.quantity} × ₪${l.unit_price} + מע״מ` : undefined,
    })),
    VATIncluded: true,
    ExternalIdentifier: b.booking_number,
    RedirectURL: opts.returnUrl || `${APP_URL}/book/${b.token}`,
    CancelRedirectURL: opts.returnUrl || `${APP_URL}/book/${b.token}`,
    MaximumPayments: 1, ExpirationHours: 1,
    DocumentDescription: opts.description || `הזמנה ${b.booking_number} · ${b.space_name} · ${b.date} ${b.start}–${b.end}`,
  });
  if (!data.RedirectURL) throw new Error('Sumit did not return a payment link');
  return data.RedirectURL;
}

export const fetchPayment = async (creds, paymentId) => (await sumit('/billing/payments/get/', { Credentials: creds, PaymentID: paymentId })).Payment;

export async function listValidPayments(creds, from, to) {
  const out = [];
  for (let start = 0; start < 5000; start += 1000) {
    const data = await sumit('/billing/payments/list/', { Credentials: creds, Date_From: from, Date_To: to, Valid: true, StartIndex: start });
    out.push(...(data.Payments || []));
    if (!data.HasNextPage) break;
  }
  return out;
}

// A payment counts only when Sumit says it is valid, it carries this booking's number, and it covers the total.
export const paymentMatches = (p, b) => !!p && p.ValidPayment === true && p.ExternalIdentifier === b.booking_number && Number(p.Amount) + 0.01 >= b.total_gross;

// ---- Emails ----
const whenText = (b) => `יום ${DAY_NAMES[weekday(b.date)]}, ${+b.date.slice(8, 10)}.${+b.date.slice(5, 7)}.${b.date.slice(0, 4)}`;
const firstName = (b) => String(b.customer_name || '').trim().split(' ')[0] || 'שלום';
const common = (b) => ({ space_name: b.space_name, when: whenText(b), hours: `${b.start}–${b.end}`, booking_number: b.booking_number });

function icsFile(b) {
  const f = (iso) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Workies//Booking//HE', 'BEGIN:VEVENT', `UID:${b.booking_number}@service.workies.co.il`,
    `DTSTAMP:${f(new Date().toISOString())}`, `DTSTART:${f(b.start_at)}`, `DTEND:${f(b.end_at)}`, `SUMMARY:${b.space_name} · Workies`,
    'LOCATION:Workies באר שבע', `DESCRIPTION:הזמנה ${b.booking_number}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return { filename: 'booking.ics', content: btoa(String.fromCharCode(...new TextEncoder().encode(text))) };
}

// A failed email never fails the booking; the failure is kept in the messages log.
export function emailGuest(base44, b, key, vars, { ics = false, template = 'BookingConfirmed' } = {}) {
  if (!b.customer_email) return Promise.resolve();
  return sendBookingEmail(base44, {
    source: 'bookings', key, recipientType: 'guest', to: b.customer_email, template_name: template, category: 'transactional',
    variables: { first_name: firstName(b), ...common(b), cta_url: `${APP_URL}/book/${b.token}`, payment: `₪${b.total_gross} כולל מע״מ`, ...vars },
    ...(ics ? { attachments: [icsFile(b)] } : {}),
  }).catch((e) => console.error('guest email failed', e.message));
}

export async function alertStaff(base44, b, label) {
  const rules = await getRules(base44.asServiceRole);
  if (!rules.notify_email) return;
  await sendLoggedEmail(base44, {
    source: 'bookings', key: 'guest_booking_staff', recipientType: 'manager', to: rules.notify_email, template_name: 'BookingStaffAlert', category: 'transactional',
    variables: { customer: `${label} · ${b.customer_name}`, ...common(b), cta_url: `${APP_URL}/room-booking/manage?tab=guests` },
  }).catch((e) => console.error('guest staff alert failed', e.message));
}

export const hist = (b, by, action) => [...(b.history || []), { at: new Date().toISOString(), by, action }];

// Safe to call twice: a booking that is no longer waiting for payment is left as it is.
// Until the calendar is synced live with the AIO, a paid booking waits for staff approval.
export async function markPaid(base44, id, payment) {
  const sr = base44.asServiceRole;
  const b = await sr.entities.GuestBooking.get(id);
  if (!PAYABLE.includes(b.status)) return b;
  const late = b.status === 'expired';
  const updated = await sr.entities.GuestBooking.update(id, {
    status: 'paid_pending_approval', approval_reason: b.approval_reason === 'quote' ? 'quote' : 'no_live_sync',
    paid_at: new Date().toISOString(), payment_external_id: String(payment.ID),
    history: hist(b, 'Sumit', late ? 'התשלום התקבל אחרי שפג תוקף ההחזקה. יש לוודא שהחלל עדיין פנוי' : 'התשלום אומת מול Sumit'),
  });
  await Promise.allSettled([
    emailGuest(base44, updated, 'guest_booking_paid', { headline: 'קיבלנו את התשלום', intro: 'ההזמנה ממתינה לאישור הצוות. נאשר תוך זמן קצר ונשלח הודעה נוספת.' }),
    alertStaff(base44, updated, 'הזמנת אורח שולמה וממתינה לאישור'),
  ]);
  return updated;
}

// Checks Sumit for payments of waiting bookings, then releases holds whose time passed.
export async function runPaymentSync(base44) {
  const sr = base44.asServiceRole;
  const creds = sumitCreds();
  const open = await all(sr.entities.GuestBooking, { status: { $in: UNPAID_HOLD } }, 'created_date');
  const lately = new Date(Date.now() - 3 * 3_600_000).toISOString();
  const expiredLately = (await sr.entities.GuestBooking.filter({ status: 'expired', updated_date: { $gte: lately } }, { limit: 200 })).items;
  const paidIds = new Set();
  let error = null;
  if (creds && open.length + expiredLately.length) {
    try {
      const payments = await listValidPayments(creds, new Date(Date.now() - 2 * 86_400_000).toISOString(), new Date(Date.now() + 86_400_000).toISOString());
      const byNumber = new Map(payments.filter((p) => p.ExternalIdentifier).map((p) => [p.ExternalIdentifier, p]));
      for (const b of [...open, ...expiredLately]) {
        const p = byNumber.get(b.booking_number);
        if (paymentMatches(p, b)) { await markPaid(base44, b.id, p); paidIds.add(b.id); }
      }
    } catch (e) { error = e.message; console.error('sumit sync failed', e.message); }
  }
  const cutoff = new Date(Date.now() - 60_000).toISOString();
  const stale = open.filter((b) => !paidIds.has(b.id) && (b.hold_expires_at || '') < cutoff);
  for (const b of stale) await sr.entities.GuestBooking.update(b.id, { status: 'expired', history: hist(b, 'מערכת', 'פג תוקף ההחזקה, החלל שוחרר') });
  return { checked: open.length, paid: paidIds.size, expired: stale.length, configured: !!creds, error };
}

// Cancelling and moving are open until 24 hours before the start, or within 15 minutes of making the booking.
export const canChange = (b) => ilInstant(b.date, b.start).getTime() - Date.now() >= 24 * 3_600_000 || Date.now() - new Date(b.created_date).getTime() <= 15 * 60_000;

export const publicView = (b, rules) => ({
  booking_number: b.booking_number, status: b.status, space_name: b.space_name, date: b.date, start: b.start, end: b.end, people_count: b.people_count || null,
  lines: (b.lines || []).map((l) => ({ name: l.name, quantity: l.quantity, unit_price: l.unit_price, net: l.net })),
  total_net: b.total_net || 0, total_vat: b.total_vat || 0, total_gross: b.total_gross || 0, customer_name: b.customer_name || '',
  hold_expires_at: b.hold_expires_at || null, can_change: ['confirmed', 'paid_pending_approval'].includes(b.status) && canChange(b),
  contact: rules.guest_contact || '',
});