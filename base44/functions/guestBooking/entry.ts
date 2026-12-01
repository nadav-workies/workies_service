import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import {
  DATE_RE, TIME_RE, PAYABLE, toMin, fromMin, addDays, weekday, naive, nowIL, ilInstant, getRules, loadSpaces, loadAddons, slotFor, busyFor, clashes, isFree,
  priceBooking, modelOf, sumitCreds, beginPayment, fetchPayment, paymentMatches, markPaid, emailGuest, alertStaff, hist, canChange, publicView,
} from '../../shared/guestBooking.ts';

// Public guest booking: no login. A booking is reached only with its long random token,
// prices are calculated here from the catalog, and a payment counts only after Sumit confirms it.

const fail = (status, error, extra = {}) => Response.json({ error, ...extra }, { status });
const clean = (v, max) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Where the booking came from, as carried on the link (utm_source and friends).
function readUtm(u) {
  const out = {};
  for (const k of ['source', 'medium', 'campaign']) { const v = clean(u?.[k], 100); if (v) out[k] = v; }
  return Object.keys(out).length ? out : undefined;
}

// Best-effort limit per address, on top of the per-email limit on new bookings.
const hits = new Map();
function limited(req, action) {
  const ip = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const max = ['create', 'requestQuote', 'ticket'].includes(action) ? 6 : 60;
  const key = `${ip}:${max}`;
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

const guestSpaces = (spaces) => spaces.filter((s) => s.is_active !== false && s.guest_bookable && s.income_code && (s.guest_price > 0 || s.requires_quote));

const pubSpace = (s, addons) => ({
  id: s.id, name: s.name, capacity: s.capacity || null, base_price: s.guest_price || 0, pricing_model: modelOf(s), min_minutes: s.min_minutes || 60,
  amenities: s.amenities || [], photo_url: (s.images || [])[0] || '', images: (s.images || []).slice(0, 10), description: s.description || '', requires_quote: !!s.requires_quote,
  addons: addons.filter((a) => (a.space_ids || []).includes(s.id)).map((a) => ({ id: a.id, name: a.name, description: a.description || '', pricing: a.pricing, price: a.pricing === 'included' ? 0 : a.price || 0 })),
});

// Returns a Hebrew error, or null when the time is allowed for this space.
function checkWhen(space, { date, start, minutes, people }, rules, now) {
  if (!DATE_RE.test(date) || !TIME_RE.test(start) || !(minutes > 0)) return 'המועד שנבחר אינו תקין';
  if (date > addDays(now.date, 90)) return 'אפשר להזמין עד 90 ימים קדימה';
  if ((rules.closed_weekdays || []).includes(weekday(date))) return 'אי אפשר להזמין ביום הזה';
  if (people && space.capacity && people > space.capacity) return `החלל מתאים לעד ${space.capacity} משתתפים`;
  const slot = slotFor(space, start, minutes, rules);
  if (toMin(slot.start) % 30 || minutes % 30) return 'בוחרים שעות במרווחים של חצי שעה';
  if (slot.start < rules.hours_from || slot.end > rules.hours_to || toMin(slot.start) + (modelOf(space) === 'daily' ? 0 : minutes) > toMin(rules.hours_to)) return `אפשר להזמין בין ${rules.hours_from} ל-${rules.hours_to}`;
  if (modelOf(space) !== 'daily' && minutes < (space.min_minutes || 60)) return `מינימום ההזמנה בחלל הזה הוא ${space.min_minutes || 60} דקות`;
  if (naive(date, slot.start) <= naive(now.date, now.time)) return 'המועד הזה כבר עבר';
  return null;
}

const readWhen = (body) => ({
  date: String(body.date || ''), start: String(body.start || ''),
  minutes: Math.round(Number(body.minutes) || 0), people: Math.min(500, Math.max(1, Math.round(Number(body.people) || 1))),
});

function readCustomer(body) {
  const c = body.customer || {};
  const customer = {
    customer_name: clean(c.name, 120), customer_email: clean(c.email, 150).toLowerCase(),
    customer_phone: clean(c.phone, 30).replace(/[^\d+]/g, ''), customer_id_number: clean(c.id_number, 20).replace(/\D/g, ''),
  };
  if (customer.customer_name.length < 2) return { error: 'יש להזין שם מלא או שם עסק' };
  if (!EMAIL_RE.test(customer.customer_email)) return { error: 'כתובת המייל אינה תקינה' };
  if (customer.customer_phone.replace(/\D/g, '').length < 9) return { error: 'מספר הטלפון אינו תקין' };
  if (customer.customer_id_number.length < 8 || customer.customer_id_number.length > 9) return { error: 'יש להזין ת.ז. או ח.פ. של 9 ספרות' };
  if (body.terms_accepted !== true) return { error: 'יש לאשר את התקנון ומדיניות הביטול' };
  return { customer };
}

async function loadTerms(sr) {
  const { items } = await sr.entities.BookingTerms.filter({ doc_type: { $in: ['terms', 'cancellation'] } }, { limit: 100, sort: '-version' });
  return ['terms', 'cancellation'].map((t) => items.find((d) => d.doc_type === t)).filter(Boolean);
}

async function findCoupon(sr, code, space, date) {
  const c = clean(code, 30).toUpperCase();
  if (!c) return null;
  const coupon = (await sr.entities.BookingCoupon.filter({ code: c, is_active: true }, { limit: 1 })).items[0];
  if (!coupon || (coupon.valid_from && date < coupon.valid_from) || (coupon.valid_to && date > coupon.valid_to)) return null;
  return coupon.space_group && coupon.space_group !== space.group ? null : coupon;
}

async function byToken(sr, token) {
  if (typeof token !== 'string' || token.length < 30) return null;
  return (await sr.entities.GuestBooking.filter({ token }, { limit: 1 })).items[0] || null;
}

// Numbers run from BK-1001. Two bookings saved at the same moment are told apart after saving.
async function createNumbered(sr, data) {
  let n = 1001 + await sr.entities.GuestBooking.count({});
  let row = await sr.entities.GuestBooking.create({ ...data, booking_number: `BK-${n}` });
  for (let i = 0; i < 5; i++) {
    const same = (await sr.entities.GuestBooking.filter({ booking_number: row.booking_number }, { limit: 5, sort: 'created_date' })).items;
    if (same.length < 2 || same[0].id === row.id) break;
    n += 1 + Math.floor(Math.random() * 3);
    row = await sr.entities.GuestBooking.update(row.id, { booking_number: `BK-${n}` });
  }
  return row;
}

async function tooMany(sr, email) {
  const since = new Date(Date.now() - 3_600_000).toISOString();
  return await sr.entities.GuestBooking.count({ customer_email: email, created_date: { $gte: since } }) >= 6;
}

// Opens the Sumit page for a booking that holds its slot. Without Sumit keys the booking stays waiting.
async function openPayment(sr, booking, rules) {
  const creds = sumitCreds();
  if (!creds) return { booking, payment_url: null, payment_ready: false };
  const url = await beginPayment(creds, booking, rules.sumit_income_field);
  const updated = await sr.entities.GuestBooking.update(booking.id, { payment_url: url, history: hist(booking, 'מערכת', 'נפתח דף תשלום ב-Sumit') });
  return { booking: updated, payment_url: url, payment_ready: true };
}

const me = (base44) => base44.auth.me().catch(() => null);
const ACTIVE = ['confirmed', 'paid_pending_approval'];
const profileOf = (u) => ({ name: u.guest_profile?.name || u.full_name || '', phone: u.guest_profile?.phone || u.phone || '', id_number: u.guest_profile?.id_number || '' });

// A signed-in visitor who is not staff and not a Workies office customer becomes an occasional customer:
// they get their own bookings area instead of the building calendar.
async function asGuest(sr, user) {
  if (user.account_type === 'guest') return true;
  if (user.role !== 'user' || user.default_room_number) return false;
  const [member, tenant] = await Promise.all([
    sr.entities.BookingMember.filter({ user_id: user.id }, { limit: 1 }),
    sr.entities.RoomTenant.filter({ email: { $in: [...new Set([user.email, user.email.toLowerCase()])] } }, { limit: 1 }),
  ]);
  if (member.items.length || tenant.items.length) return false;
  await sr.entities.User.update(user.id, { account_type: 'guest' });
  return true;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const sr = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));
    const action = body.action;
    if (limited(req, action)) return fail(429, 'יותר מדי בקשות. נסו שוב בעוד דקה.');
    const now = nowIL();
    const rules = await getRules(sr);

    if (action === 'config') {
      const [terms, all, addons] = await Promise.all([loadTerms(sr), loadSpaces(sr), loadAddons(sr)]);
      return Response.json({
        spaces: guestSpaces(all).map((s) => pubSpace(s, addons)),
        today: now.date, hours_from: rules.hours_from, hours_to: rules.hours_to, closed_weekdays: rules.closed_weekdays, contact: rules.guest_contact,
        terms: terms.map((t) => ({ type: t.doc_type, title: t.title || '', version: t.version, highlights: t.highlights || '', body: t.body || '' })),
      });
    }

    // Who is signed in, for the booking page and the personal area. Never fails for a visitor.
    if (action === 'account') {
      const user = await me(base44);
      if (!user) return Response.json({ authed: false });
      const guest = body.join === true ? await asGuest(sr, user) : user.account_type === 'guest';
      return Response.json({ authed: true, guest, email: user.email, profile: profileOf(user) });
    }

    // The signed-in customer's own bookings and service calls. The email was verified at sign-in.
    if (action === 'mine') {
      const user = await me(base44);
      if (!user) return fail(401, 'יש להתחבר');
      const [rows, spaces, tickets] = await Promise.all([
        sr.entities.GuestBooking.filter({ customer_email: user.email.toLowerCase() }, { limit: 200, sort: '-date' }),
        loadSpaces(sr),
        sr.entities.ServiceTicket.filter({ created_by_id: user.id, location_type: 'guest' }, { limit: 20, sort: '-created_date' }),
      ]);
      const photo = Object.fromEntries(spaces.map((s) => [s.id, (s.images || [])[0] || '']));
      return Response.json({
        today: now.date,
        bookings: rows.items.map((b) => ({ ...publicView(b, rules), token: b.token, photo_url: photo[b.space_id] || '', can_ticket: ACTIVE.includes(b.status) })),
        tickets: tickets.items.map((t) => ({ id: t.id, ticket_number: t.ticket_number, status: t.status, room_label: t.room_label || '', issue_description: t.issue_description || '', opened_at: t.opened_at })),
      });
    }

    // A service call about a room the customer booked. Only their own active bookings can be chosen.
    if (action === 'ticket') {
      const user = await me(base44);
      if (!user) return fail(401, 'יש להתחבר');
      const booking = await byToken(sr, body.token);
      if (!booking || booking.customer_email !== user.email.toLowerCase()) return fail(404, 'ההזמנה לא נמצאה');
      if (!ACTIVE.includes(booking.status)) return fail(409, 'אפשר לפתוח קריאה רק להזמנה פעילה');
      const description = clean(body.description, 1000);
      if (description.length < 3) return fail(422, 'יש לתאר את הבקשה');
      const opened = new Date();
      const d = now.date.replace(/-/g, '').slice(2);
      const who = profileOf(user);
      // Saved as the customer, so the call belongs to them and the usual notifications apply.
      const ticket = await base44.entities.ServiceTicket.create({
        ticket_number: `BK${d}-${Math.floor(Math.random() * 9000 + 1000)}`, ticket_type: 'הזמנת חדר ישיבות',
        customer_name: booking.customer_name || who.name, phone: booking.customer_phone || who.phone, email: user.email,
        room_label: booking.space_name, room_area: 'חדרי ישיבות', location_type: 'guest', area: 'חדר ישיבות', priority: 'רגילה', status: 'פתוחה',
        issue_description: description, notes: `הזמנה ${booking.booking_number} · ${booking.date} ${booking.start}–${booking.end}`,
        opened_at: opened.toISOString(), opened_at_ms: opened.getTime(), source_system: 'Base44-ServiceTickets',
        created_by_name: who.name, update_history: [{ date: opened.toISOString(), action: 'קריאה נפתחה', user: who.name || 'לקוח מזדמן', note: '' }],
      });
      return Response.json({ ticket: { id: ticket.id, ticket_number: ticket.ticket_number } });
    }

    // Busy times of one space on one date, widened by the space's own buffers. Times only, no booking details.
    if (action === 'availability') {
      const date = String(body.date || '');
      if (!DATE_RE.test(date)) return fail(400, 'התאריך אינו תקין');
      const all = await loadSpaces(sr);
      const space = guestSpaces(all).find((s) => s.id === body.space_id);
      if (!space) return fail(404, 'החלל לא נמצא');
      const busy = (await busyFor(sr, all, date)).filter((b) => b.space_id === space.id).map((b) => ({
        start: fromMin(Math.max(0, toMin(b.start) - (space.buffer_after_min || 0))),
        end: fromMin(Math.min(1439, toMin(b.end) + (space.buffer_before_min || 0))),
      }));
      return Response.json({ busy, closed: (rules.closed_weekdays || []).includes(weekday(date)) || date > addDays(now.date, 90) });
    }

    if (action === 'search') {
      const when = readWhen(body);
      if (!DATE_RE.test(when.date) || !TIME_RE.test(when.start) || !(when.minutes > 0)) return fail(400, 'המועד שנבחר אינו תקין');
      const [all, addons] = await Promise.all([loadSpaces(sr), loadAddons(sr)]);
      const fit = guestSpaces(all).filter((s) => (!body.space_id || s.id === body.space_id) && (!s.capacity || when.people <= s.capacity));
      const busy = await busyFor(sr, all, when.date);
      const free = fit.filter((s) => !checkWhen(s, when, rules, now) && isFree(busy, s.id, slotFor(s, when.start, when.minutes, rules)));
      let suggestions = [];
      if (!free.length && fit.length) {
        const found = [];
        for (let d = 0; d < 4 && found.length < 6; d++) {
          const date = addDays(when.date, d);
          const dayBusy = d === 0 ? busy : await busyFor(sr, all, date);
          for (let m = toMin(rules.hours_from); m < toMin(rules.hours_to); m += 30) {
            const w = { ...when, date, start: fromMin(m) };
            const names = fit.filter((s) => !s.requires_quote && !checkWhen(s, w, rules, now) && isFree(dayBusy, s.id, slotFor(s, w.start, w.minutes, rules))).map((s) => s.name);
            if (names.length) found.push({ date, start: w.start, spaces: names.slice(0, 3), gap: d * 1440 + Math.abs(m - toMin(when.start)) });
          }
        }
        suggestions = found.sort((a, b) => a.gap - b.gap).slice(0, 6).map(({ gap, ...s }) => s);
      }
      return Response.json({ spaces: free.map((s) => pubSpace(s, addons)), suggestions });
    }

    if (['quote', 'create', 'requestQuote'].includes(action)) {
      const when = readWhen(body);
      const [all, addons] = await Promise.all([loadSpaces(sr), loadAddons(sr)]);
      const space = guestSpaces(all).find((s) => s.id === body.space_id);
      if (!space) return fail(404, 'החלל לא נמצא');
      const invalid = checkWhen(space, when, rules, now);
      if (invalid) return fail(422, invalid);
      const slot = slotFor(space, when.start, when.minutes, rules);
      const minutes = toMin(slot.end) - toMin(slot.start);
      const coupon = await findCoupon(sr, body.coupon, space, when.date);
      const priced = priceBooking({ space, minutes, addons, picks: body.addons, coupon });
      const view = { ...priced, lines: priced.lines.map((l) => ({ name: l.name, quantity: l.quantity, unit_price: l.unit_price, net: l.net })) };

      if (action === 'quote') return Response.json({ ...view, start: slot.start, end: slot.end, coupon_invalid: !!clean(body.coupon, 30) && !coupon });
      if (space.requires_quote !== (action === 'requestQuote')) return fail(422, space.requires_quote ? 'החלל הזה מוזמן בהצעת מחיר' : 'החלל הזה מוזמן ישירות');

      // Booking needs a signed-in customer. The booking is kept under the account's own verified email.
      const user = await me(base44);
      if (!user) return fail(401, 'יש להתחבר כדי להשלים את ההזמנה', { code: 'LOGIN_REQUIRED' });
      const { customer, error } = readCustomer({ ...body, customer: { ...body.customer, email: user.email } });
      if (error) return fail(422, error);
      if (await tooMany(sr, customer.customer_email)) return fail(429, 'נפתחו יותר מדי הזמנות מהכתובת הזו. נסו שוב מאוחר יותר או פנו לצוות.');
      if (!isFree(await busyFor(sr, all, when.date), space.id, slot)) return fail(409, 'המועד הזה כבר תפוס. בחרו שעה אחרת או חלל אחר.', { code: 'SLOT_TAKEN' });

      await asGuest(sr, user);
      waitUntil(sr.entities.User.update(user.id, { guest_profile: { name: customer.customer_name, phone: customer.customer_phone, id_number: customer.customer_id_number } })
        .catch((e) => console.error('guest profile save failed', e.message)));
      const terms = await loadTerms(sr);
      const base = {
        token: crypto.randomUUID() + crypto.randomUUID().replace(/-/g, ''),
        space_id: space.id, space_name: space.name, date: when.date, ...slot, minutes, people_count: when.people,
        start_at: ilInstant(when.date, slot.start).toISOString(), end_at: ilInstant(when.date, slot.end).toISOString(),
        ...priced, ...customer, notes: clean(body.notes, 1000),
        terms_version: terms.map((t) => `${t.doc_type} v${t.version}`).join(', '), terms_accepted_at: new Date().toISOString(),
        payment_provider: 'sumit', sync_status: 'local', utm: readUtm(body.utm),
      };

      if (action === 'requestQuote') {
        const row = await createNumbered(sr, { ...base, status: 'quote_requested', approval_reason: 'quote', history: [{ at: new Date().toISOString(), by: customer.customer_name, action: 'נשלחה בקשה להצעת מחיר' }] });
        waitUntil(alertStaff(base44, row, 'בקשה להצעת מחיר'));
        return Response.json({ token: row.token, booking: publicView(row, rules) });
      }

      const row = await createNumbered(sr, {
        ...base, status: 'awaiting_payment', hold_expires_at: new Date(Date.now() + rules.guest_hold_minutes * 60_000).toISOString(),
        history: [{ at: new Date().toISOString(), by: customer.customer_name, action: 'ההזמנה נוצרה והחלל הוחזק' }],
      });
      // Two people can pass the check at the same moment: the booking saved first keeps the slot.
      const rivals = clashes(await busyFor(sr, all, when.date, row.id), space.id, slot);
      if (rivals.some((o) => o.created_date < row.created_date || (o.created_date === row.created_date && o.id < row.id))) {
        await sr.entities.GuestBooking.delete(row.id);
        return fail(409, 'המועד נתפס ממש עכשיו. בחרו שעה אחרת או חלל אחר.', { code: 'SLOT_TAKEN' });
      }
      const pay = await openPayment(sr, row, rules).catch((e) => { console.error('sumit checkout failed', e.message); return { booking: row, payment_url: null, payment_ready: true, payment_error: true }; });
      return Response.json({ token: row.token, booking: publicView(pay.booking, rules), payment_url: pay.payment_url, payment_ready: pay.payment_ready });
    }

    if (!['status', 'checkout', 'cancel', 'move'].includes(action)) return fail(400, 'Unknown action');
    let booking = await byToken(sr, body.token);
    if (!booking) return fail(404, 'ההזמנה לא נמצאה');

    if (action === 'status') {
      // Returning from the payment page proves nothing: the payment is read from Sumit and matched to this booking.
      const creds = sumitCreds();
      const paymentId = Number(body.payment_id);
      if (creds && PAYABLE.includes(booking.status) && Number.isInteger(paymentId) && paymentId > 0) {
        const payment = await fetchPayment(creds, paymentId).catch((e) => { console.error('sumit get failed', e.message); return null; });
        if (paymentMatches(payment, booking)) booking = await markPaid(base44, booking.id, payment);
      }
      return Response.json({ booking: publicView(booking, rules), payment_ready: !!creds });
    }

    if (action === 'checkout') {
      if (!PAYABLE.includes(booking.status)) return fail(409, 'ההזמנה אינה ממתינה לתשלום');
      const all = await loadSpaces(sr);
      const slot = { block_start: booking.block_start || booking.start, block_end: booking.block_end || booking.end };
      if (naive(booking.date, booking.start) <= naive(now.date, now.time)) return fail(409, 'המועד הזה כבר עבר');
      if (!isFree(await busyFor(sr, all, booking.date, booking.id), booking.space_id, slot)) return fail(409, 'המועד כבר נתפס. אפשר לבחור מועד אחר בהזמנה חדשה.', { code: 'SLOT_TAKEN' });
      const held = await sr.entities.GuestBooking.update(booking.id, {
        status: booking.status === 'expired' ? (booking.approval_reason === 'quote' ? 'quote_sent' : 'awaiting_payment') : booking.status,
        hold_expires_at: new Date(Date.now() + rules.guest_hold_minutes * 60_000).toISOString(),
      });
      const pay = await openPayment(sr, held, rules);
      return Response.json({ booking: publicView(pay.booking, rules), payment_url: pay.payment_url, payment_ready: pay.payment_ready });
    }

    if (action === 'cancel') {
      if (['awaiting_payment', 'quote_requested', 'quote_sent'].includes(booking.status)) {
        const updated = await sr.entities.GuestBooking.update(booking.id, { status: 'cancelled', cancelled_at: new Date().toISOString(), history: hist(booking, booking.customer_name, 'ההזמנה בוטלה לפני תשלום') });
        return Response.json({ booking: publicView(updated, rules) });
      }
      if (!['confirmed', 'paid_pending_approval'].includes(booking.status)) return fail(409, 'ההזמנה כבר אינה פעילה');
      if (!canChange(booking)) return fail(403, 'אפשר לבטל עד 24 שעות לפני תחילת ההזמנה. לשינוי, פנו לצוות.', { code: 'EDIT_CUTOFF' });
      const updated = await sr.entities.GuestBooking.update(booking.id, {
        status: 'cancelled_refund_pending', cancelled_at: new Date().toISOString(), cancel_reason: clean(body.reason, 300),
        history: hist(booking, booking.customer_name, 'ההזמנה בוטלה על ידי הלקוח, ממתינה להחזר'),
      });
      waitUntil(Promise.allSettled([
        emailGuest(base44, updated, 'guest_booking_cancelled', { intro: 'ביטלת את ההזמנה, והמועד שוחרר ביומן.', refund: 'ההחזר הכספי יטופל על ידי הצוות' }, { template: 'BookingCancelled' }),
        alertStaff(base44, updated, 'ביטול שממתין להחזר כספי'),
      ]));
      return Response.json({ booking: publicView(updated, rules) });
    }

    // move: a new time in the same space. A price difference is left for the staff, nothing is charged or refunded here.
    if (!['confirmed', 'paid_pending_approval'].includes(booking.status)) return fail(409, 'ההזמנה כבר אינה פעילה');
    if (!canChange(booking)) return fail(403, 'אפשר להזיז עד 24 שעות לפני תחילת ההזמנה. לשינוי, פנו לצוות.', { code: 'EDIT_CUTOFF' });
    const [all, addons] = await Promise.all([loadSpaces(sr), loadAddons(sr)]);
    const space = all.find((s) => s.id === booking.space_id);
    if (!space) return fail(404, 'החלל לא נמצא');
    const when = { date: String(body.date || ''), start: String(body.start || booking.start), minutes: booking.minutes, people: booking.people_count };
    const invalid = checkWhen(space, when, rules, now);
    if (invalid) return fail(422, invalid);
    const slot = slotFor(space, when.start, when.minutes, rules);
    if (!isFree(await busyFor(sr, all, when.date, booking.id), space.id, slot)) return fail(409, 'המועד הזה תפוס. בחרו מועד אחר.', { code: 'SLOT_TAKEN' });
    const previous = { date: booking.date, start: booking.start, end: booking.end, block_start: booking.block_start, block_end: booking.block_end, start_at: booking.start_at, end_at: booking.end_at };
    const picks = (booking.lines || []).filter((l) => l.addon_id).map((l) => ({ id: l.addon_id, qty: l.quantity }));
    const diff = booking.approval_reason === 'quote' ? 0 : Math.round((priceBooking({ space, minutes: booking.minutes, addons, picks }).total_gross - booking.total_gross) * 100) / 100;
    const moved = await sr.entities.GuestBooking.update(booking.id, {
      date: when.date, ...slot, start_at: ilInstant(when.date, slot.start).toISOString(), end_at: ilInstant(when.date, slot.end).toISOString(),
      history: hist(booking, booking.customer_name, `ההזמנה הוזזה מ-${booking.date} ${booking.start} ל-${when.date} ${slot.start}${diff ? `. הפרש מחיר לטיפול הצוות: ₪${diff}` : ''}`),
    });
    if (!isFree(await busyFor(sr, all, when.date, booking.id), space.id, slot)) {
      await sr.entities.GuestBooking.update(booking.id, previous);
      return fail(409, 'המועד נתפס ממש עכשיו. בחרו מועד אחר.', { code: 'SLOT_TAKEN' });
    }
    waitUntil(Promise.allSettled([
      emailGuest(base44, moved, 'guest_booking_moved', { headline: 'ההזמנה הוזזה', intro: 'המועד החדש נשמר. קובץ היומן המעודכן מצורף.' }, { ics: true }),
      alertStaff(base44, moved, diff ? `הזמנה הוזזה, הפרש מחיר ₪${diff}` : 'הזמנה הוזזה על ידי הלקוח'),
    ]));
    return Response.json({ booking: publicView(moved, rules) });
  } catch (error) {
    console.error('guestBooking failed', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}