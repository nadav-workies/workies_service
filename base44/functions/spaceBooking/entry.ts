import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import { sendLoggedEmail } from '../../shared/messageLog.ts';
import { sendBookingEmail } from '../../shared/bookingEmailPrefs.ts';
import { bookingIcs } from '../../shared/bookingIcs.ts';
import { guestBlocks, beginPayment, sumitCreds, APP_URL } from '../../shared/guestBooking.ts';
import { PACKAGES, grossOf, confirmPackages } from '../../shared/creditPackages.ts';
import { aioCalendar, aioBusyChecked, aioRoomRates, aioPolicyFor, AIO_DOWN, AIO_DOWN_TEXT } from '../../shared/aio.ts';
import {
  aioError, aioPhone, identifyStart, identifyVerify, endSession, getSession, withTenant,
  tenantState, tenantBookings, changeable, tenantCreate, tenantUpdate, tenantCancel,
} from '../../shared/aioTenant.ts';
import { getDevice, deviceUser } from '../../shared/customerDevice.ts';
import { startLink, verifyLink, parseContact } from '../../shared/linkVerify.ts';

// Room booking, managed locally until the AIO API is connected.
// Every customer read and write goes through here: other people's bookings are masked,
// rules and credits are checked on the server, and double bookings are rejected.

const ACTIVE = ['confirmed', 'pending_approval', 'awaiting_payment'];
const DEFAULT_RULES = {
  edit_cutoff_value: 1, edit_cutoff_unit: 'hours', hours_from: '07:00', hours_to: '21:00',
  max_consecutive_hours: 4, max_advance_days: 30, min_lead_minutes: 0, slot_minutes: 30,
  recurrence_enabled: true, recurrence_max_months: 3, closed_weekdays: [5, 6],
  default_groups: ['meeting', 'daily_office', 'podcast', 'other'], default_monthly_credits: 0, customer_note: '',
};
const UNIT_MS = { minutes: 60_000, hours: 3_600_000, days: 86_400_000 };
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isStaff = (u) => ['admin', 'manager'].includes(u?.role);
const fail = (status, error, extra = {}) => Response.json({ error, ...extra }, { status });
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const naive = (date, time = '00:00') => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), +time.slice(0, 2), +time.slice(3));
const addDays = (date, n) => new Date(naive(date) + n * 86_400_000).toISOString().slice(0, 10);
const weekday = (date) => new Date(naive(date)).getUTCDay();
const round2 = (n) => Math.round(n * 100) / 100;
const normName = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const overlap = (a, b) => a.date === b.date && a.start < b.end && b.start < a.end;
const notFound = (e) => (e.status === 404 ? null : Promise.reject(e));

function nowIL() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

async function all(entity, query, sort = 'date') {
  const rows = [];
  let cursor;
  do {
    const page = await entity.filter(query, { limit: 500, cursor, sort });
    rows.push(...page.items);
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return rows;
}

async function getRules(sr) {
  const { items } = await sr.entities.BookingRules.filter({ key: 'default' }, { limit: 1 });
  const saved = items[0] || await sr.entities.BookingRules.create({ key: 'default', ...DEFAULT_RULES });
  const rules = { ...DEFAULT_RULES };
  for (const k of Object.keys(DEFAULT_RULES)) if (saved[k] !== undefined && saved[k] !== null) rules[k] = saved[k];
  return rules;
}

// Finds the active customer card this email belongs to, in the existing customers database.
async function findTenant(sr, email) {
  const emails = [...new Set([email, String(email).toLowerCase()])];
  const direct = await sr.entities.RoomTenant.filter({ email: { $in: emails } }, { limit: 10 });
  const active = direct.items.find((t) => t.customer_status !== 'archived');
  if (active) return active;
  const emp = await sr.entities.CustomerEmployee.filter({ email: { $in: emails } }, { limit: 5 });
  for (const e of emp.items) {
    const t = await sr.entities.RoomTenant.get(e.tenant_id).catch(notFound);
    if (t && t.customer_status !== 'archived') return t;
  }
  return null;
}

// The booking account of a customer card, created on first use.
async function accountForTenant(sr, tenant, rules) {
  const key = normName(tenant.customer_name);
  const found = await sr.entities.BookingAccount.filter({ name_key: key }, { limit: 1 });
  return found.items[0] || await sr.entities.BookingAccount.create({
    name: tenant.customer_name, name_key: key, room_number: tenant.room_number || '',
    monthly_credits: rules.default_monthly_credits || 0, is_active: true,
  });
}

// Staff keep full staff rights, and still get their own customer account when they have one.
async function resolveMe(sr, user, rules) {
  const me = await resolveMember(sr, user, rules);
  if (!isStaff(user)) return me;
  return { kind: 'staff', account: me.kind === 'member' ? me.account : undefined };
}

async function resolveMember(sr, user, rules) {
  // An identified device belongs to the card AIO confirmed, so it needs no link request.
  if (user.device) {
    const tenant = user.device.tenant_id ? await sr.entities.RoomTenant.get(user.device.tenant_id).catch(notFound) : null;
    const account = tenant ? await accountForTenant(sr, tenant, rules) : null;
    return account && account.is_active !== false ? { kind: 'member', account } : { kind: 'none' };
  }
  let member = (await sr.entities.BookingMember.filter({ user_id: user.id }, { limit: 1, sort: '-created_date' })).items[0];
  if (!member) {
    const tenant = await findTenant(sr, user.email);
    if (tenant) {
      const account = await accountForTenant(sr, tenant, rules);
      member = await sr.entities.BookingMember.create({
        user_id: user.id, user_name: user.full_name, user_email: user.email,
        account_id: account.id, account_name: account.name, status: 'approved', source: 'auto',
      });
    }
  }
  if (!member) return { kind: 'none' };
  if (member.status !== 'approved') return { kind: member.status, request: { text: member.requested_text || '', reason: member.reason || '' } };
  const account = await sr.entities.BookingAccount.get(member.account_id).catch(notFound);
  if (!account || account.is_active === false) return { kind: 'none' };
  return { kind: 'member', account };
}

function effectiveRules(rules, account) {
  const eff = { ...rules };
  if (account?.max_advance_days > 0) eff.max_advance_days = account.max_advance_days;
  if (account?.max_consecutive_hours > 0) eff.max_consecutive_hours = account.max_consecutive_hours;
  return eff;
}

const blockIds = (space, spaces) => [...new Set([
  space.id, ...(space.linked_space_ids || []),
  ...spaces.filter((s) => (s.linked_space_ids || []).includes(space.id)).map((s) => s.id),
])];

// Guest bookings hold their slot too, so a customer booking can never land on top of one.
const fetchActive = async (sr, ids, dates) => [
  ...await all(sr.entities.SpaceBooking, { space_id: { $in: ids }, date: { $in: dates }, status: { $in: ACTIVE } }),
  ...await guestBlocks(sr, { space_id: { $in: ids }, date: { $in: dates } }),
];

// Hours taken in the AIO calendar for these spaces. When a space mapped to AIO cannot be checked, the booking stops.
const aioTaken = async (spaces, ids, dates, today) => (await aioBusyChecked(spaces, ids, dates.filter((d) => d >= today)))
  .filter((b) => ids.includes(b.space_id));

async function usedByMonth(sr, accountId, fromDate, toDate, excludeId) {
  const rows = await all(sr.entities.SpaceBooking, {
    account_id: accountId, payment_method: 'credits', status: { $in: ACTIVE },
    date: { $gte: `${fromDate.slice(0, 7)}-01`, $lte: `${toDate.slice(0, 7)}-31` },
  });
  const used = {};
  for (const r of rows) if (r.id !== excludeId) used[r.date.slice(0, 7)] = (used[r.date.slice(0, 7)] || 0) + (r.credits || 0) - (r.credits_prepaid || 0);
  return used;
}

// Purchased packages that are still valid, earliest expiry first.
async function loadPackages(sr, accountId, today) {
  const rows = await all(sr.entities.CreditPackage, { account_id: accountId, status: 'active', expires_at: { $gte: today } }, 'expires_at');
  return rows.map((p) => ({ id: p.id, hours: p.hours, expires_at: p.expires_at, left: round2(p.hours - (p.used || 0)) }));
}

// Monthly credits are used first; whatever is missing comes from purchased packages.
function allocate(account, items, used, pkgs) {
  const out = [];
  for (const it of items) {
    const m = it.date.slice(0, 7);
    const monthlyLeft = Math.max(0, round2((account.monthly_credits || 0) - (used[m] || 0)));
    const fromMonthly = Math.min(it.credits, monthlyLeft);
    used[m] = round2((used[m] || 0) + fromMonthly);
    let rest = round2(it.credits - fromMonthly);
    const prepaidLeft = round2(pkgs.filter((p) => p.expires_at >= it.date).reduce((s, p) => s + Math.max(0, p.left), 0));
    if (rest > prepaidLeft + 1e-9) return { short: { date: it.date, needed: it.credits, monthly_left: monthlyLeft, prepaid_left: prepaidLeft, missing: round2(rest - prepaidLeft), multi: items.length > 1 } };
    const draws = [];
    for (const p of pkgs) {
      if (rest <= 1e-9) break;
      if (p.expires_at < it.date || p.left <= 0) continue;
      const d = Math.min(rest, p.left);
      p.left = round2(p.left - d);
      rest = round2(rest - d);
      draws.push({ package_id: p.id, credits: round2(d) });
    }
    out.push({ credits_prepaid: round2(it.credits - fromMonthly), prepaid_draws: draws });
  }
  return { out };
}

const drawDeltas = (rows, sign) => {
  const d = {};
  for (const r of rows) for (const x of r.prepaid_draws || []) d[x.package_id] = (d[x.package_id] || 0) + sign * x.credits;
  return d;
};
const mergeDeltas = (a, b) => {
  const o = { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = (o[k] || 0) + v;
  return o;
};
async function applyDraws(sr, deltas) {
  for (const [id, d] of Object.entries(deltas)) {
    if (Math.abs(d) < 1e-9) continue;
    const p = await sr.entities.CreditPackage.get(id).catch(notFound);
    if (p) await sr.entities.CreditPackage.update(id, { used: Math.max(0, round2((p.used || 0) + d)) });
  }
}

const shortage = (s, space) => fail(402,
  `אין מספיק קרדיטים${s.multi ? ` למופע ב-${dayMonth(s.date)}` : ''}. נדרשים ${creditsText(s.needed)}, וזמינים ${creditsText(round2(s.monthly_left + s.prepaid_left))}. חסרים ${creditsText(s.missing)}.`,
  { code: 'INSUFFICIENT_CREDITS', details: { ...s, missing_price: space.price > 0 ? round2((s.missing / (space.credit_rate || 1)) * space.price) : null } });

// What the customer sees on the credits card: this month's allocation, purchased packages and where credits went.
async function creditStatus(sr, account, now) {
  const month = now.date.slice(0, 7);
  const rows = await all(sr.entities.SpaceBooking, {
    account_id: account.id, payment_method: 'credits', status: { $in: ACTIVE }, date: { $gte: `${month}-01`, $lte: `${month}-31` },
  });
  const used = round2(rows.reduce((s, r) => s + (r.credits || 0) - (r.credits_prepaid || 0), 0));
  const pkgs = (await loadPackages(sr, account.id, now.date)).filter((p) => p.left > 0);
  const pending = (await sr.entities.CreditPackage.filter({ account_id: account.id, status: 'awaiting_payment' }, { limit: 3, sort: '-created_date' })).items;
  const monthly = account.monthly_credits || 0;
  const balance = Math.max(0, round2(monthly - used));
  const prepaid = round2(pkgs.reduce((s, p) => s + p.left, 0));
  return {
    id: account.id, name: account.name, monthly, used, balance, prepaid, available: round2(balance + prepaid), packages: pkgs,
    usage: rows.map((r) => ({ id: r.id, date: r.date, start: r.start, end: r.end, unit: r.unit, space_name: r.space_name, credits: r.credits || 0, prepaid: r.credits_prepaid || 0, user_name: r.user_name || '' })),
    pending: pending.map((p) => ({ number: p.number, hours: p.hours, price_gross: p.price_gross, payment_url: p.payment_url || '' })),
  };
}

// Returns a Hebrew error message, or null when the slot is allowed.
function checkSlot({ space, date, start, end, attendees, eff, now, staff, first }) {
  if (!DATE_RE.test(date) || !TIME_RE.test(start) || !TIME_RE.test(end) || start >= end) return 'המועד שנבחר אינו תקין';
  if (attendees && space.capacity && attendees > space.capacity) return `החלל מתאים לעד ${space.capacity} משתתפים`;
  if (staff) return null;
  if ((eff.closed_weekdays || []).includes(weekday(date))) return 'אי אפשר להזמין ביום הזה';
  if (start < eff.hours_from || end > eff.hours_to) return `אפשר להזמין בין ${eff.hours_from} ל-${eff.hours_to}`;
  if (space.booking_unit === 'hour') {
    const slot = eff.slot_minutes || 30;
    if (toMin(start) % slot || toMin(end) % slot) return `בוחרים שעות במרווחים של ${slot} דקות`;
    if (toMin(end) - toMin(start) > eff.max_consecutive_hours * 60) return `אפשר להזמין עד ${eff.max_consecutive_hours} שעות ברצף`;
  }
  const lead = (eff.min_lead_minutes || 0) * 60_000;
  if (naive(date, start) < naive(now.date, now.time) + lead) return lead ? `אפשר להזמין לפחות ${eff.min_lead_minutes} דקות מראש` : 'המועד הזה כבר עבר';
  if (first && date > addDays(now.date, eff.max_advance_days)) return `אפשר להזמין עד ${eff.max_advance_days} ימים קדימה`;
  return null;
}

// Rules of a booking in AIO, read live from AIO's availability answer. Returns a Hebrew message, or null when the slot is allowed.
// When the rules cannot be loaded nothing is assumed and the booking stops.
async function aioRuleError({ date, start, end }, now) {
  let live;
  try {
    live = await aioPolicyFor(date);
  } catch (e) {
    console.error('aio policy failed', e.message);
    throw aioError('POLICY_UNAVAILABLE', 503, 'לא ניתן לטעון כרגע את כללי ההזמנה. ההזמנה לא נשמרה, נסו שוב בעוד דקה.');
  }
  const { policy, day } = live;
  if (date < now.date || (date === now.date && start < now.time)) return 'אי אפשר להזמין מועד שכבר עבר';
  if (date > policy.lastBookableDate) return `אפשר להזמין בפורטל עד ${policy.bookingHorizonDays} ימים קדימה, עד ${policy.lastBookableDate.split('-').reverse().join('/')}`;
  if (day.closed || !day.open || !day.close) return 'אי אפשר להזמין בפורטל ביום הזה';
  if (start < day.open || end > day.close) return `אפשר להזמין בפורטל בין ${day.open} ל-${day.close}`;
  if (toMin(start) % policy.slotMinutes || toMin(end) % policy.slotMinutes) return `בפורטל מזמינים במשבצות של ${policy.slotMinutes} דקות. בחרו שעת התחלה ושעת סיום על גבול של משבצת`;
  if (toMin(end) - toMin(start) > policy.maxBookingHours * 60) return `אפשר להזמין בפורטל עד ${policy.maxBookingHours} שעות ברצף`;
  return null;
}

const bookingCredits = (space, account, start, end) => {
  if (!account || !space.credits_eligible) return 0;
  const rate = space.credit_rate ?? 1;
  return space.booking_unit === 'day' ? rate : round2(((toMin(end) - toMin(start)) / 60) * rate);
};

// Amount before VAT for a booking that is not paid with credits. Internal staff bookings carry no amount.
const bookingAmount = (space, account, credits, start, end) => {
  if (!account || credits > 0 || !(space.price > 0)) return 0;
  return space.booking_unit === 'day' ? space.price : round2(((toMin(end) - toMin(start)) / 60) * space.price);
};

const pub = (b) => ({
  id: b.id, booking_number: b.booking_number, space_id: b.space_id, space_name: b.space_name, date: b.date, start: b.start, end: b.end,
  unit: b.unit, title: b.title || '', notes: b.notes || '', attendees: b.attendees || null, credits: b.credits || 0,
  payment_method: b.payment_method, status: b.status, series_id: b.series_id || null, series_index: b.series_index || null,
  series_count: b.series_count || null, account_id: b.account_id || null, account_name: b.account_name || '', user_name: b.user_name || '',
});

// Customers never get other people's names on a booking.
const pubFor = (staff) => (staff ? pub : (b) => ({ ...pub(b), account_name: '', user_name: '' }));

// aio_rate: the credits per hour AIO charges for the room, or null when AIO could not be read.
const pubSpace = (s, rates) => ({
  ...(s.aio_id ? { aio_rate: rates?.[String(s.aio_id)] ?? null } : {}),
  id: s.id, name: s.name, group: s.group, capacity: s.capacity || null, booking_unit: s.booking_unit, booking_mode: s.booking_mode || 'instant',
  credits_eligible: !!s.credits_eligible, credit_rate: s.credit_rate ?? 1, price: s.price || null, description: s.description || '',
  amenities: s.amenities || [], images: s.images || [], color: s.color || '',
  // A room mapped to AIO is open for booking exactly when AIO lists it; a local switch never decides.
  tenant_self_booking: s.aio_id ? !!rates && String(s.aio_id) in rates && s.booking_unit !== 'day' && s.group !== 'daily_office' : s.tenant_self_booking !== false,
  tenant_default_visible: s.tenant_default_visible !== false, aio: !!s.aio_id,
});

const logLine = (b, user, action) => [...(b.log || []), { at: new Date().toISOString(), by: user.full_name || user.email, action }];
const cutoffPassed = (b, rules, now) => naive(b.date, b.start) - naive(now.date, now.time) < (rules.edit_cutoff_value || 0) * (UNIT_MS[rules.edit_cutoff_unit] || UNIT_MS.hours);
const cutoffText = (rules) => `אי אפשר לשנות או לבטל פחות מ-${rules.edit_cutoff_value} ${{ minutes: 'דקות', hours: 'שעות', days: 'ימים' }[rules.edit_cutoff_unit] || 'שעות'} לפני תחילת הפגישה. לשינוי, פנו לצוות.`;

const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const dayMonth = (d) => `${+d.slice(8, 10)}.${+d.slice(5, 7)}`;
const creditsText = (n) => (n === 1 ? 'קרדיט אחד' : `${n} קרדיטים`);

// Emails the person who made the booking, after the response is sent. A failed email never fails the booking.
function emailBooker(base44, template, key, rows, variables, extra = {}) {
  const b = rows[0];
  if (!b.user_email) return;
  const dates = rows.map((r) => r.date).sort();
  waitUntil(sendBookingEmail(base44, {
    source: 'bookings', key, to: b.user_email, template_name: template, category: 'transactional',
    variables: {
      first_name: String(b.user_name || '').trim().split(' ')[0] || 'שלום',
      space_name: b.space_name,
      when: rows.length > 1 ? `${rows.length} מופעים: ${dates.map(dayMonth).join(', ')}` : `יום ${DAY_NAMES[weekday(b.date)]}, ${dayMonth(b.date)}.${b.date.slice(0, 4)}`,
      hours: b.unit === 'day' ? 'יום שלם' : `${b.start}–${b.end}`,
      booking_number: rows.map((r) => r.booking_number).join(', '),
      cta_url: 'https://service.workies.co.il/room-booking',
      ...variables,
    },
    ...extra,
  }).catch((e) => console.error('booking email failed', e.message)));
}

// Tells the manager address from the settings that a booking waits for approval.
async function alertStaff(base44, b) {
  const rules = (await base44.asServiceRole.entities.BookingRules.filter({ key: 'default' }, { limit: 1 })).items[0];
  if (!rules?.notify_email) return;
  await sendLoggedEmail(base44, {
    source: 'bookings', key: 'booking_pending_staff', recipientType: 'manager', to: rules.notify_email,
    template_name: 'BookingStaffAlert', category: 'transactional',
    variables: {
      customer: b.account_name || b.user_name || '', space_name: b.space_name, booking_number: b.booking_number,
      when: `יום ${DAY_NAMES[weekday(b.date)]}, ${dayMonth(b.date)}.${b.date.slice(0, 4)}`,
      hours: b.unit === 'day' ? 'יום שלם' : `${b.start}–${b.end}`,
      cta_url: 'https://service.workies.co.il/room-booking/manage',
    },
  });
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const signedIn = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    const body = await req.json().catch(() => ({}));
    // A customer comes with the key of an identified device. Staff always act as themselves.
    const device = isStaff(signedIn) ? null : await getDevice(base44.asServiceRole, body.device_token);
    const user = device ? deviceUser(device) : signedIn;
    if (!user) return fail(401, 'יש להזדהות כדי להמשיך', { code: 'IDENTIFY' });
    // Occasional customers have their own bookings area and never see the building calendar.
    if (user.account_type === 'guest') return fail(403, 'היומן פתוח ללקוחות המשרדים בלבד');
    const sr = base44.asServiceRole;
    const action = body.action;
    const now = nowIL();
    const rules = await getRules(sr);
    let me = await resolveMe(sr, user, rules);
    // Staff can view the system exactly as a customer sees it. Nothing is saved in this mode.
    let preview = false;
    // Only admins and managers may act as a customer, and only to look: a regular user who sends view_as is refused outright.
    if (body.view_as && me.kind !== 'staff') return fail(403, 'Forbidden');
    if (body.view_as && me.kind === 'staff') {
      const tenant = await sr.entities.RoomTenant.get(String(body.view_as)).catch(notFound);
      if (!tenant) return fail(404, 'הלקוח לא נמצא');
      const acc = await accountForTenant(sr, tenant, rules);
      me = { kind: 'member', account: acc };
      preview = true;
    }
    // View-as is read only: nothing is booked, changed, paid or identified in a customer's name.
    if (preview && !['calendar', 'history'].includes(action)) return fail(403, 'מצב צפייה כמשתמש הוא לצפייה בלבד. אי אפשר לבצע פעולות בשם הלקוח.', { code: 'VIEW_ONLY' });
    const staff = me.kind === 'staff';
    const ownerQuery = preview ? { account_id: me.account.id } : { user_id: user.id };
    const isOwn = (b) => (preview ? b.account_id === me.account.id : b.user_id === user.id);
    const loadSpaces = async () => (await sr.entities.BookingSpace.list({ limit: 200, sort: 'sort_order' })).items;

    if (action === 'calendar') {
      const { from, to } = body;
      if (!DATE_RE.test(from || '') || !DATE_RE.test(to || '') || to < from || to > addDays(from, 45)) return fail(400, 'טווח התאריכים אינו תקין');
      // Only rooms that exist in AIO are shown, to everyone. The list of rooms is read from AIO itself;
      // when AIO cannot be read no room is shown, so nothing is offered as free on unverified local data.
      const mapped = (await loadSpaces()).filter((s) => s.is_active !== false && s.aio_id && (staff || s.tenant_default_visible !== false));
      // The identified tenant's session goes with the availability request, so AIO marks which taken hours are theirs.
      // Never in view-as mode: staff do not act with a customer's session.
      const aioSession = preview ? null : (await getSession(sr, user.id)).row?.session || null;
      const [rows, mine, aio, rates] = await Promise.all([
        all(sr.entities.SpaceBooking, { date: { $gte: from, $lte: to }, status: { $in: ACTIVE } }),
        all(sr.entities.SpaceBooking, { ...ownerQuery, date: { $gte: now.date }, status: { $in: ACTIVE } }),
        aioCalendar(mapped, from, to, now.date, aioSession),
        aioRoomRates().catch((e) => { console.error('aio rooms failed', e.message); return null; }),
      ]);
      const spaces = rates ? mapped.filter((s) => String(s.aio_id) in rates) : [];
      const view = pubFor(staff);
      const byId = Object.fromEntries(spaces.map((s) => [s.id, s]));
      // Rooms mapped to AIO: AIO is the source of truth, so a local record there is never shown as the user's own booking.
      const aioMode = true;
      const busy = [];
      for (const b of rows) {
        const space = byId[b.space_id];
        if (!space) continue;
        const own = isOwn(b) && !space.aio_id;
        for (const id of blockIds(space, spaces)) {
          const linked = id !== b.space_id;
          busy.push({
            key: `${b.id}:${id}`, space_id: id, date: b.date, start: b.start, end: b.end, linked, mine: own && !linked,
            ...((own || staff) && !linked ? { booking: view(b) } : {}),
          });
        }
      }
      for (const g of await guestBlocks(sr, { date: { $gte: from, $lte: to } })) {
        const space = byId[g.space_id];
        if (!space) continue;
        for (const id of blockIds(space, spaces)) busy.push({ key: `${g.id}:${id}`, space_id: id, date: g.date, start: g.start, end: g.end, linked: id !== g.space_id, mine: false });
      }
      // Hours taken in AIO: read-only blocks with no details, never saved as local bookings.
      for (const b of aio?.busy || []) {
        if (!byId[b.space_id]) continue;
        for (const id of blockIds(byId[b.space_id], spaces)) {
          busy.push({
            key: `${b.id}:${id}`, space_id: id, date: b.date, start: b.start, end: b.end, linked: id !== b.space_id, mine: false, aio: true,
            ...(b.aio_mine && id === b.space_id ? { aio_mine: true, aio_booking_id: b.aio_booking_id } : {}),
          });
        }
      }
      const out = { today: now.date, now: now.time, rules: effectiveRules(rules, me.account), spaces: spaces.map((s) => pubSpace(s, rates)), busy };
      out.aio = aio ? { ok: aio.ok, closed: aio.closed || [], space_ids: aio.space_ids || [], hours: aio.hours || {} } : { ok: !!rates, closed: [], space_ids: [], hours: {} };
      // The room list itself could not be read from AIO: no room is shown and nothing can be booked.
      out.aio.rooms_ok = !!rates;
      if (!rates) out.aio.ok = false;
      // The calendar's hours follow the opening hours AIO returned for the shown days.
      // Booking rules follow the policy AIO returned. Without it nothing is bookable in AIO rooms, and no local value stands in for it.
      if (aioMode && out.aio && aio) {
        const pol = aio.ok && rates ? aio.policy : null;
        out.aio.policy_ok = !!pol;
        if (pol) Object.assign(out.rules, {
          max_advance_days: pol.bookingHorizonDays, last_bookable_date: pol.lastBookableDate, slot_minutes: pol.slotMinutes,
          max_consecutive_hours: pol.maxBookingHours, edit_cutoff_value: pol.changeCutoffHours, edit_cutoff_unit: 'hours', closed_weekdays: [],
        });
      }
      const aioHours = Object.values(aio?.hours || {});
      if (aioHours.length) {
        out.rules.hours_from = aioHours.map((h) => h.open).sort()[0];
        out.rules.hours_to = aioHours.map((h) => h.close).sort().at(-1);
      }
      out.upcoming = mine.filter((b) => !byId[b.space_id]?.aio_id).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 100).map(view);
      // An identified tenant: bookings and credits are read from AIO on every load, and their own hours are marked in the calendar.
      if (!preview) {
        const { bookings = [], ...tenant } = await tenantState(sr, user.id, spaces);
        for (const e of busy) {
          if (!e.aio || e.linked) continue;
          // AIO's own mark decides first (by booking number when it sends one); otherwise an exact match with the tenant's list.
          const nid = (x) => String(x).replace(/^b_/, '');
          const own = (e.aio_booking_id && bookings.find((b) => nid(b.id) === nid(e.aio_booking_id)))
            || bookings.find((b) => b.space_id === e.space_id && b.date === e.date && b.start === e.start && b.end === e.end);
          if (own) Object.assign(e, { mine: true, booking: own });
          else if (e.aio_mine) e.mine = true;
        }
        out.upcoming = [...bookings, ...out.upcoming].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
        out.aio_tenant = tenant;
      }
      // Customer details and credits reach a customer only from AIO, after identification. Nothing local is shown before it.
      const hideLocal = aioMode && !staff;
      out.me = { kind: me.kind, name: hideLocal ? '' : preview ? me.account.name : user.full_name || '', request: me.request || null, preview };
      if (me.account && !hideLocal) {
        if (body.check_payments) await confirmPackages(sr).catch((e) => console.error('package check failed', e.message));
        out.me.account = await creditStatus(sr, me.account, now);
      }
      out.packages = PACKAGES.map((p) => ({ ...p, gross: grossOf(p.price) }));
      if (staff) {
        const accounts = await sr.entities.BookingAccount.list({ limit: 500, sort: 'name' });
        out.accounts = accounts.items.filter((a) => a.is_active !== false).map((a) => ({ id: a.id, name: a.name, monthly: a.monthly_credits || 0 }));
        const tenants = await all(sr.entities.RoomTenant, { customer_status: { $ne: 'archived' } }, 'customer_name');
        const seen = new Set();
        out.customers = tenants.filter((t) => t.customer_name && !seen.has(normName(t.customer_name)) && seen.add(normName(t.customer_name)))
          .map((t) => ({ id: t.id, name: t.customer_name, room: t.room_number || '' }));
      }
      return Response.json(out);
    }

    if (action === 'history') {
      const { items } = await sr.entities.SpaceBooking.filter(ownerQuery, { limit: 100, sort: '-date' });
      const allSpaces = await loadSpaces();
      const aioSpaces = new Set(allSpaces.filter((s) => s.aio_id).map((s) => s.id));
      // Past bookings of an identified tenant come from AIO as well.
      const session = preview ? null : (await getSession(sr, user.id)).row;
      // Where rooms are booked through AIO, a customer sees no history at all before identifying.
      if (!staff && aioSpaces.size && !session) return Response.json({ items: [] });
      const local = items.filter((b) => (b.date < now.date || !ACTIVE.includes(b.status)) && (staff || !aioSpaces.has(b.space_id))).map(pubFor(staff));
      const past = session ? await tenantBookings(session.session, 'past', allSpaces).catch((e) => (e.aio ? [] : Promise.reject(e))) : [];
      return Response.json({ items: [...past, ...local].sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start)) });
    }

    // A link request is sent only after the customer is found in AIO and the emailed code is confirmed.
    // A device identifies through the customer entrance, so the device and its AIO session always belong to the same customer.
    if (user.device && ['aio_start', 'aio_verify', 'aio_end', 'link_start', 'link_verify'].includes(action)) return fail(403, 'ההזדהות נעשית במסך הכניסה');

    if (action === 'link_start' || action === 'link_verify') {
      if (preview) return fail(403, 'שיוך אינו זמין בתצוגת לקוח');
      if (staff || me.kind === 'member') return fail(400, 'החשבון כבר משויך');
      return Response.json(action === 'link_start' ? await startLink(sr, user, body.contact) : await verifyLink(sr, user, body.code));
    }

    if (action === 'buy_package') {
      if (!me.account) return fail(403, 'רכישת קרדיטים זמינה ללקוחות משויכים');
      const pk = PACKAGES.find((p) => p.hours === Number(body.hours));
      if (!pk) return fail(400, 'החבילה לא נמצאה');
      const gross = grossOf(pk.price);
      if (preview) return Response.json({ preview: true, hours: pk.hours, price_gross: gross });
      const creds = sumitCreds();
      if (!creds) return fail(503, 'התשלום אונליין עדיין לא הוגדר. לרכישת חבילה פנו לצוות Workies.');
      const number = `PK-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const pkg = await sr.entities.CreditPackage.create({
        number, account_id: me.account.id, account_name: me.account.name, hours: pk.hours, used: 0, price_net: pk.price, price_gross: gross,
        status: 'awaiting_payment', user_id: user.id, user_name: user.full_name, user_email: user.email,
      });
      const url = await beginPayment(creds, {
        customer_name: me.account.name, customer_email: user.email, booking_number: number,
        lines: [{ name: `חבילת ${pk.hours} קרדיטים`, gross, quantity: 1, unit_price: pk.price, income_code: '' }],
      }, 'none', { returnUrl: `${APP_URL}/room-booking?package=${number}`, description: `חבילת ${pk.hours} קרדיטים · ${me.account.name}` });
      await sr.entities.CreditPackage.update(pkg.id, { payment_url: url });
      return Response.json({ payment_url: url });
    }

    // Identification against AIO: a phone from the customer card, and a code that AIO emails to that contact.
    if (['aio_start', 'aio_verify', 'aio_end'].includes(action)) {
      if (preview) return fail(403, 'הזדהות אינה זמינה בתצוגת לקוח');
      if (action === 'aio_end') { await endSession(sr, user.id); return Response.json({ ok: true }); }
      // Phone or email: exactly one of them goes to AIO, in both steps.
      const contact = parseContact(body.contact);
      if (action === 'aio_start') {
        const res = await identifyStart(contact);
        return Response.json({ ok: true, message: String(res.message || '') });
      }
      const code = String(body.code || '').trim();
      if (!/^\d{4,8}$/.test(code)) return fail(400, 'יש להזין את הקוד שהתקבל במייל');
      await identifyVerify(sr, user, contact, code);
      return Response.json({ ok: true });
    }

    // An identified tenant books the rooms mapped to AIO straight into AIO. Nothing is saved locally, so a failure never looks like a booking.
    const aioId = /^b_\d+$/.test(String(body.id || ''));
    if (!preview && (action === 'create' || (aioId && ['update', 'cancel'].includes(action)))) {
      const session = (await getSession(sr, user.id)).row;
      // Team booking (staff booking for a customer or for the team) is disabled: it never reaches AIO.
      if (action === 'create' && staff && (body.account_id || !session)) return fail(403, 'הזמנת צוות אינה זמינה בפורטל. הזמנות צוות מבוצעות ישירות ב-AIO.', { code: 'TEAM_BOOKING_DISABLED' });
      if (aioId && !session) throw aioError('TENANT_SESSION_EXPIRED');
      const spaces = session || action === 'create' ? await loadSpaces() : [];
      if (session && action === 'cancel') {
        try {
          const res = await withTenant(sr, user.id, async (s) => {
            await changeable(s, body.id, spaces);
            try {
              return await tenantCancel(s, body.id);
            } catch (e) {
              // No clear answer: the list decides. A booking that is gone was cancelled, its refund unknown.
              if (e.aio && e.status === 503) {
                const list = await tenantBookings(s, 'upcoming', spaces).catch(() => null);
                if (list && !list.some((x) => x.id === body.id)) return { creditsRefunded: null, balanceAfter: null };
              }
              throw e;
            }
          });
          return Response.json({ aio: true, cancelled: 1, credits: res.creditsRefunded ?? null, balance: res.balanceAfter ?? null });
        } catch (e) {
          // A 404 counts as "already cancelled" only when this is a repeat of a cancel that got no clear answer (body.retry).
          // Any other 404 means the booking is not in the tenant's list, so it is not reported as a success.
          if (e.aio && e.code === 'NOT_FOUND' && body.retry === true) return Response.json({ aio: true, cancelled: 1, already: true, credits: null, balance: null });
          throw e;
        }
      }
      const space = spaces.find((s) => s.id === body.space_id && s.is_active !== false && s.aio_id);
      // A room mapped to AIO is booked only in AIO, so a booking there always needs an identified session.
      if (!session && space) throw aioError('TENANT_SESSION_EXPIRED', 403, 'כדי להזמין חדר ישיבות צריך להזדהות קודם בראש העמוד.');
      if (session && (space || aioId)) {
        if (!space) return fail(422, 'החדר אינו פתוח להזמנה בפורטל', { code: 'RULE_VIOLATION' });
        if (body.repeat) return fail(422, 'הזמנה חוזרת אינה זמינה בחדרי הישיבות', { code: 'RULE_VIOLATION' });
        const slot = { date: String(body.date || ''), start: String(body.start || ''), end: String(body.end || '') };
        if (!DATE_RE.test(slot.date) || !TIME_RE.test(slot.start) || !TIME_RE.test(slot.end) || slot.start >= slot.end) return fail(422, 'המועד שנבחר אינו תקין', { code: 'RULE_VIOLATION' });
        const roomId = Number(space.aio_id);
        // Rules and room list come from AIO on every move or new booking. A change of the subject alone skips them.
        const moveChecks = async () => {
          const rates = await aioRoomRates().catch(() => null);
          if (!rates) throw aioError('POLICY_UNAVAILABLE', 503, 'לא ניתן לטעון כרגע את רשימת החדרים. ההזמנה לא נשמרה, נסו שוב בעוד דקה.');
          if (!(String(space.aio_id) in rates) || space.booking_unit === 'day' || space.group === 'daily_office') return fail(422, 'החדר אינו פתוח להזמנה בפורטל', { code: 'RULE_VIOLATION' });
          const msg = await aioRuleError(slot, now);
          if (msg) return fail(422, msg, { code: 'RULE_VIOLATION' });
          // Local holds (guest bookings, linked spaces) are unknown to AIO, so they are checked here. AIO checks its own calendar when it writes.
          const local = await fetchActive(sr, blockIds(space, spaces), [slot.date]);
          if (local.some((o) => overlap(o, slot))) return fail(409, 'המועד הזה כבר תפוס. בחרו שעה אחרת או חדר אחר.', { code: 'SLOT_TAKEN' });
          return null;
        };
        if (action === 'update') {
          // subject: left out keeps it, "" or null deletes it.
          const subject = 'subject' in body ? String(body.subject ?? '').trim().slice(0, 200) : undefined;
          let refused = null;
          const res = await withTenant(sr, user.id, async (s) => {
            const b = await changeable(s, body.id, spaces);
            const same = b.space_id === space.id && b.date === slot.date && b.start === slot.start && b.end === slot.end;
            if (!same && (refused = await moveChecks())) return null;
            try {
              return await tenantUpdate(s, body.id, { ...slot, roomId, subject });
            } catch (e) {
              // No clear answer: the booking is read first, and only an unchanged one is reported as not saved.
              if (e.aio && e.status === 503) {
                const now2 = (await tenantBookings(s, 'upcoming', spaces).catch(() => [])).find((x) => x.id === body.id);
                if (now2 && now2.space_id === space.id && now2.date === slot.date && now2.start === slot.start && now2.end === slot.end && (subject === undefined || now2.title === subject)) {
                  return { bookingId: now2.id, credits: now2.credits, balanceAfter: null };
                }
              }
              throw e;
            }
          });
          if (refused) return refused;
          return Response.json({ aio: true, booking: { id: res.bookingId, credits: res.credits || 0 }, balance: res.balanceAfter ?? null });
        }
        const refusedCreate = await moveChecks();
        if (refusedCreate) return refusedCreate;
        const idem = String(body.idem || '');
        if (!/^[\w-]{8,100}$/.test(idem)) return fail(400, 'חסר מזהה בקשה. רעננו את העמוד ונסו שוב.');
        const subject = String(body.title || '').trim().slice(0, 200);
        // When AIO answers with an error, the tenant's list is read:
        // a booking that was made anyway (a repeated request, a lost answer) is returned instead of a failure.
        const res = await withTenant(sr, user.id, async (s) => {
          try {
            return await tenantCreate(s, { ...slot, roomId, subject }, idem);
          } catch (e) {
            if (!e.aio || ['TENANT_SESSION_EXPIRED', 'INSUFFICIENT_CREDITS', 'RULE_VIOLATION'].includes(e.code)) throw e;
            const made = (await tenantBookings(s, 'upcoming', spaces).catch(() => []))
              .find((b) => b.space_id === space.id && b.date === slot.date && b.start === slot.start && b.end === slot.end);
            if (!made) throw e;
            return { bookingId: made.id, credits: made.credits, balanceAfter: null };
          }
        });
        // Only a booking AIO confirmed with a booking number counts as made.
        if (!res.bookingId) throw aioError('TEMPORARILY_UNAVAILABLE', 503);
        // Confirmed by AIO: the confirmation email goes out with the calendar invite attached.
        const made = { booking_number: res.bookingId, space_name: space.name, title: subject, user_email: user.email, user_name: user.full_name, unit: 'hour', ...slot };
        emailBooker(base44, 'BookingConfirmed', 'booking_confirmed', [made], {
          headline: 'ההזמנה אושרה',
          intro: 'החדר שמור עבורך ביומן AIO. זימון ליומן מצורף למייל הזה: פותחים את הקובץ ומוסיפים אותו ליומן שלך.',
          payment: res.credits ? creditsText(res.credits) : 'לפי AIO',
        }, { attachments: [bookingIcs(made)] });
        return Response.json({
          aio: true, skipped: [], balance: res.balanceAfter ?? null,
          created: [{ id: res.bookingId, booking_number: res.bookingId, credits: res.credits || 0, space_id: space.id, space_name: space.name, title: subject, ...slot }],
        });
      }
    }

    // Every booking is made in AIO. A room that is not an AIO room cannot be booked here by anyone, whatever the request says.
    if (action === 'create') return staff
      ? fail(403, 'הזמנת צוות אינה זמינה בפורטל. הזמנות צוות מבוצעות ישירות ב-AIO.', { code: 'TEAM_BOOKING_DISABLED' })
      : fail(403, 'החלל אינו פתוח להזמנה בפורטל', { code: 'RULE_VIOLATION' });
    if (action === 'update') return fail(403, 'את ההזמנה הזו משנים דרך צוות השירות של Workies.', { code: 'RULE_VIOLATION' });

    if (action === 'create') {
      if (!staff && me.kind !== 'member') return fail(403, 'החשבון עדיין לא שויך ללקוח. אפשר לשלוח בקשת שיוך מהמסך הזה.');
      const spaces = await loadSpaces();
      const space = spaces.find((s) => s.id === body.space_id && s.is_active !== false);
      if (!space) return fail(404, 'החלל לא נמצא');
      if (!staff && (space.tenant_self_booking === false || space.tenant_default_visible === false || space.booking_mode === 'quote_only')) return fail(403, 'החלל הזה מוזמן בתיאום עם הצוות');
      const account = staff
        ? (body.account_id ? await sr.entities.BookingAccount.get(body.account_id).catch(notFound) : null)
        : me.account;
      if (staff && body.account_id && !account) return fail(404, 'הלקוח לא נמצא');
      const eff = effectiveRules(rules, account);
      const date = String(body.date || '');
      const start = space.booking_unit === 'day' ? eff.hours_from : String(body.start || '');
      const end = space.booking_unit === 'day' ? eff.hours_to : String(body.end || '');
      const attendees = Number(body.attendees) || null;
      const invalid = checkSlot({ space, date, start, end, attendees, eff, now, staff, first: true });
      if (invalid) return fail(422, invalid, { code: 'RULE_VIOLATION' });

      const weekly = body.repeat?.type === 'weekly';
      if (weekly && (space.booking_unit !== 'hour' || (!staff && !eff.recurrence_enabled))) return fail(422, 'הזמנה חוזרת אינה זמינה לחלל הזה');
      const count = weekly ? Math.min(12, Math.max(2, Number(body.repeat.count) || 2)) : 1;
      const lastAllowed = addDays(now.date, (eff.recurrence_max_months || 3) * 31);
      const dates = Array.from({ length: count }, (_, i) => addDays(date, i * 7));
      const ids = blockIds(space, spaces);
      const existing = [...await fetchActive(sr, ids, dates), ...await aioTaken(spaces, ids, dates, now.date)];
      const skipped = [];
      const plan = [];
      for (const d of dates) {
        const slot = { date: d, start, end };
        if (count > 1 && d > lastAllowed) skipped.push({ date: d, reason: 'range' });
        else if (count > 1 && d !== date && checkSlot({ space, date: d, start, end, attendees, eff, now, staff })) skipped.push({ date: d, reason: 'closed' });
        else if (existing.some((o) => overlap(o, slot))) {
          if (count === 1 || !body.repeat?.skip_busy) return fail(409, count === 1 ? 'המועד הזה כבר תפוס. בחרו שעה אחרת או חדר אחר.' : `החדר תפוס ב-${d.slice(8)}.${d.slice(5, 7)}. אפשר לסמן דילוג על מופעים תפוסים.`, { code: 'SLOT_TAKEN' });
          skipped.push({ date: d, reason: 'busy' });
        } else plan.push(slot);
      }
      if (!plan.length) return fail(409, 'אין מופעים פנויים בסדרה הזו', { code: 'SLOT_TAKEN' });

      const credits = bookingCredits(space, account, start, end);
      let allocs = plan.map(() => ({ credits_prepaid: 0, prepaid_draws: [] }));
      if (credits > 0) {
        const used = await usedByMonth(sr, account.id, plan[0].date, plan[plan.length - 1].date);
        const res = allocate(account, plan.map((p) => ({ date: p.date, credits })), used, await loadPackages(sr, account.id, now.date));
        if (res.short) return shortage(res.short, space);
        allocs = res.out;
      }

      const seriesId = plan.length > 1 ? crypto.randomUUID() : undefined;
      const status = !staff && space.booking_mode === 'approval' ? 'pending_approval' : 'confirmed';
      const base = {
        space_id: space.id, space_name: space.name, unit: space.booking_unit, attendees,
        title: String(body.title || '').trim().slice(0, 120), notes: String(body.notes || '').trim().slice(0, 1000),
        user_id: user.id, user_name: user.full_name, user_email: user.email,
        account_id: account?.id, account_name: account?.name, credits, amount: bookingAmount(space, account, credits, start, end),
        payment_method: credits > 0 ? 'credits' : account ? 'invoice' : 'staff',
        status, source: staff ? 'staff' : 'portal', series_id: seriesId, series_count: seriesId ? plan.length : undefined,
        log: [{ at: new Date().toISOString(), by: user.full_name || user.email, action: 'ההזמנה נוצרה' }],
      };
      if (preview) {
        return Response.json({ preview: true, skipped, created: plan.map((p, i) => pub({ ...base, ...p, ...allocs[i], id: `preview-${i}`, booking_number: 'BK-PREVIEW' })) });
      }
      const created = [];
      for (let i = 0; i < plan.length; i += 6) {
        created.push(...await Promise.all(plan.slice(i, i + 6).map((p, j) => sr.entities.SpaceBooking.create({
          ...base, ...p, ...allocs[i + j], series_index: seriesId ? i + j + 1 : undefined,
          booking_number: `BK-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
        }))));
      }
      // Two people can pass the check at the same moment: the booking saved first keeps the slot.
      const mineIds = new Set(created.map((c) => c.id));
      const after = await fetchActive(sr, ids, plan.map((p) => p.date));
      const lost = created.filter((c) => after.some((o) => !mineIds.has(o.id) && overlap(o, c)
        && (o.created_date < c.created_date || (o.created_date === c.created_date && o.id < c.id))));
      for (const c of lost) await sr.entities.SpaceBooking.delete(c.id);
      const kept = created.filter((c) => !lost.includes(c));
      if (!kept.length) return fail(409, 'המועד נתפס ממש עכשיו. בחרו שעה אחרת או חדר אחר.', { code: 'SLOT_TAKEN' });
      await applyDraws(sr, drawDeltas(kept, 1));
      skipped.push(...lost.map((c) => ({ date: c.date, reason: 'busy' })));
      const charged = round2(kept.reduce((s, c) => s + (c.credits || 0), 0));
      emailBooker(base44, 'BookingConfirmed', 'booking_confirmed', kept, {
        headline: status === 'confirmed' ? 'ההזמנה אושרה' : 'הבקשה התקבלה',
        intro: status === 'confirmed' ? 'החדר שמור עבורך ונכנס ליומן.' : 'הבקשה ממתינה לאישור הצוות. אפשר לעקוב אחרי הסטטוס ברשימת ההזמנות.',
        payment: charged ? creditsText(charged) : account ? 'חשבונית ללקוח' : 'ללא חיוב',
      });
      if (status === 'pending_approval') waitUntil(alertStaff(base44, kept[0]).catch((e) => console.error('staff alert failed', e.message)));
      return Response.json({ created: kept.map(pub), skipped });
    }

    if (!['update', 'cancel', 'decide', 'mark_paid'].includes(action)) return fail(400, 'Unknown action');
    const booking = body.id ? await sr.entities.SpaceBooking.get(body.id).catch(notFound) : null;
    if (!booking) return fail(404, 'ההזמנה לא נמצאה');
    if (!staff && !isOwn(booking)) return fail(403, 'Forbidden');
    if (!ACTIVE.includes(booking.status)) return fail(409, 'ההזמנה כבר אינה פעילה');

    if (action === 'decide') {
      if (!staff) return fail(403, 'Forbidden');
      if (booking.status !== 'pending_approval') return fail(409, 'ההזמנה אינה ממתינה לאישור');
      const approve = !!body.approve;
      const reason = String(body.reason || '').trim().slice(0, 300);
      // Last check before confirming: the slot must still be free locally (guest bookings included) and in AIO.
      if (approve) {
        const spaces = await loadSpaces();
        const space = spaces.find((s) => s.id === booking.space_id);
        const ids = space ? blockIds(space, spaces) : [booking.space_id];
        const rows = [...await fetchActive(sr, ids, [booking.date]), ...await aioTaken(spaces, ids, [booking.date], now.date)];
        if (rows.some((o) => o.id !== booking.id && overlap(o, booking))) return fail(409, 'המועד כבר תפוס ביומן או ב-AIO. אי אפשר לאשר את ההזמנה.', { code: 'SLOT_TAKEN' });
      }
      // An approved booking with an amount waits for payment, and still holds its slot.
      const toPay = approve && booking.amount > 0;
      const updated = await sr.entities.SpaceBooking.update(booking.id, {
        status: !approve ? 'rejected' : toPay ? 'awaiting_payment' : 'confirmed', decision_reason: reason,
        log: logLine(booking, user, !approve ? `ההזמנה נדחתה${reason ? `: ${reason}` : ''}` : toPay ? 'ההזמנה אושרה וממתינה לתשלום' : 'ההזמנה אושרה'),
      });
      emailBooker(base44, 'BookingConfirmed', approve ? 'booking_approved' : 'booking_rejected', [updated], !approve
        ? { headline: 'הבקשה לא אושרה', intro: `${reason ? `הסיבה: ${reason}. ` : ''}המועד שוחרר ביומן. אפשר לבחור מועד אחר או לפנות לצוות.`, payment: 'ללא חיוב' }
        : toPay
          ? { headline: 'הבקשה אושרה', intro: 'המועד שמור עבורך. צוות Workies ייצור קשר להסדרת התשלום.', payment: `₪${booking.amount} + מע״מ` }
          : { headline: 'ההזמנה אושרה', intro: 'החדר שמור עבורך ונכנס ליומן.', payment: booking.credits ? creditsText(booking.credits) : 'ללא חיוב' });
      return Response.json({ booking: pub(updated) });
    }

    if (action === 'mark_paid') {
      if (!staff) return fail(403, 'Forbidden');
      if (booking.status !== 'awaiting_payment') return fail(409, 'ההזמנה אינה ממתינה לתשלום');
      const updated = await sr.entities.SpaceBooking.update(booking.id, {
        status: 'confirmed', paid_at: new Date().toISOString(), log: logLine(booking, user, 'סומנה כשולמה'),
      });
      emailBooker(base44, 'BookingConfirmed', 'booking_paid', [updated], {
        headline: 'התשלום התקבל', intro: 'ההזמנה אושרה, והחדר שמור עבורך.', payment: `₪${booking.amount} + מע״מ · שולם`,
      });
      return Response.json({ booking: pub(updated) });
    }

    if (!staff && cutoffPassed(booking, rules, now)) return fail(403, cutoffText(rules), { code: 'EDIT_CUTOFF' });

    if (action === 'cancel') {
      const targets = body.scope === 'following' && booking.series_id
        ? await all(sr.entities.SpaceBooking, { series_id: booking.series_id, date: { $gte: booking.date }, status: { $in: ACTIVE } })
        : [booking];
      if (preview) return Response.json({ preview: true, cancelled: targets.length, credits: round2(targets.reduce((s, t) => s + (t.payment_method === 'credits' ? t.credits || 0 : 0), 0)) });
      for (const t of targets) {
        await sr.entities.SpaceBooking.update(t.id, {
          status: 'cancelled', cancelled_at: new Date().toISOString(), cancelled_by: user.full_name || user.email,
          log: logLine(t, user, 'ההזמנה בוטלה'),
        });
      }
      await applyDraws(sr, drawDeltas(targets, -1));
      const refund = round2(targets.reduce((s, t) => s + (t.payment_method === 'credits' ? t.credits || 0 : 0), 0));
      emailBooker(base44, 'BookingCancelled', 'booking_cancelled', targets, {
        intro: booking.user_id === user.id ? 'ביטלת את ההזמנה, והמועד שוחרר ביומן.' : 'ההזמנה בוטלה על ידי צוות Workies, והמועד שוחרר ביומן.',
        refund: refund ? `${creditsText(refund)} חזרו ליתרה` : 'ללא חיוב',
      });
      return Response.json({ cancelled: targets.length, credits: refund });
    }

    // update
    const spaces = await loadSpaces();
    const space = spaces.find((s) => s.id === (body.space_id || booking.space_id) && s.is_active !== false);
    if (!space) return fail(404, 'החלל לא נמצא');
    if (!staff && (space.tenant_self_booking === false || space.tenant_default_visible === false || space.booking_mode === 'quote_only')) return fail(403, 'החלל הזה מוזמן בתיאום עם הצוות');
    const account = booking.account_id ? await sr.entities.BookingAccount.get(booking.account_id).catch(notFound) : null;
    const eff = effectiveRules(rules, account);
    const date = String(body.date || booking.date);
    const start = space.booking_unit === 'day' ? eff.hours_from : String(body.start || booking.start);
    const end = space.booking_unit === 'day' ? eff.hours_to : String(body.end || booking.end);
    const attendees = Number(body.attendees) || null;
    const invalid = checkSlot({ space, date, start, end, attendees, eff, now, staff, first: true });
    if (invalid) return fail(422, invalid, { code: 'RULE_VIOLATION' });
    const ids = blockIds(space, spaces);
    const slot = { date, start, end };
    const taken = (rows) => rows.some((o) => o.id !== booking.id && overlap(o, slot));
    // AIO is checked only when the time or the space changes, so editing a title never fails on it.
    const movedSlot = space.id !== booking.space_id || date !== booking.date || start !== booking.start || end !== booking.end;
    if (taken(await fetchActive(sr, ids, [date])) || (movedSlot && taken(await aioTaken(spaces, ids, [date], now.date)))) return fail(409, 'המועד הזה כבר תפוס. בחרו שעה אחרת או חדר אחר.', { code: 'SLOT_TAKEN' });
    const credits = bookingCredits(space, account, start, end);
    let alloc = { credits_prepaid: 0, prepaid_draws: [] };
    if (credits > 0) {
      const used = await usedByMonth(sr, account.id, date, date, booking.id);
      const pkgs = await loadPackages(sr, account.id, now.date);
      for (const x of booking.prepaid_draws || []) {
        const p = pkgs.find((q) => q.id === x.package_id);
        if (p) p.left = round2(p.left + x.credits);
      }
      const res = allocate(account, [{ date, credits }], used, pkgs);
      if (res.short) return shortage(res.short, space);
      alloc = res.out[0];
    }
    if (preview) return Response.json({ preview: true, booking: pub({ ...booking, space_id: space.id, space_name: space.name, date, start, end, credits }) });
    const previous = {
      space_id: booking.space_id, space_name: booking.space_name, unit: booking.unit, date: booking.date, start: booking.start, end: booking.end,
      credits: booking.credits, credits_prepaid: booking.credits_prepaid || 0, prepaid_draws: booking.prepaid_draws || [],
      amount: booking.amount || 0, payment_method: booking.payment_method,
    };
    const updated = await sr.entities.SpaceBooking.update(booking.id, {
      space_id: space.id, space_name: space.name, unit: space.booking_unit, date, start, end, attendees, credits, ...alloc, amount: bookingAmount(space, account, credits, start, end),
      payment_method: credits > 0 ? 'credits' : account ? 'invoice' : 'staff',
      title: String(body.title ?? booking.title ?? '').trim().slice(0, 120), notes: String(body.notes ?? booking.notes ?? '').trim().slice(0, 1000),
      log: logLine(booking, user, 'ההזמנה עודכנה'),
    });
    if (taken(await fetchActive(sr, ids, [date]))) {
      await sr.entities.SpaceBooking.update(booking.id, previous);
      return fail(409, 'המועד נתפס ממש עכשיו. בחרו שעה אחרת או חדר אחר.', { code: 'SLOT_TAKEN' });
    }
    await applyDraws(sr, mergeDeltas(drawDeltas([booking], -1), drawDeltas([alloc], 1)));
    return Response.json({ booking: pub(updated) });
  } catch (error) {
    if (error.code === AIO_DOWN) return fail(503, AIO_DOWN_TEXT, { code: AIO_DOWN });
    if (error.aio) return fail(error.status, error.message, { code: error.code });
    if (error.linkStatus) return fail(error.linkStatus, error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}