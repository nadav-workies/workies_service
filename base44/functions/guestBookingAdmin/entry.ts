import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import { getRules, loadSpaces, busyFor, isFree, priceBooking, emailGuest, hist, notFound, runPaymentSync, sumitCreds, round2 } from '../../shared/guestBooking.ts';
import { AIO_DOWN, AIO_DOWN_TEXT } from '../../shared/aio.ts';

// Staff actions on guest bookings: approve, reject, send a quote, mark a refund, and check payments now.

const fail = (status, error) => Response.json({ error }, { status });

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return fail(401, 'Unauthorized');
    if (!['admin', 'manager'].includes(user.role)) return fail(403, 'Forbidden');
    const sr = base44.asServiceRole;
    const body = await req.json().catch(() => ({}));
    const by = user.full_name || user.email;

    if (body.action === 'sync') return Response.json(await runPaymentSync(base44));
    if (body.action === 'payment_status') return Response.json({ configured: !!sumitCreds() });

    if (!['approve', 'reject', 'send_quote', 'mark_refunded'].includes(body.action)) return fail(400, 'Unknown action');
    const b = body.id ? await sr.entities.GuestBooking.get(body.id).catch(notFound) : null;
    if (!b) return fail(404, 'ההזמנה לא נמצאה');
    const reason = String(body.reason || '').trim().slice(0, 300);

    if (body.action === 'approve') {
      if (b.status !== 'paid_pending_approval') return fail(409, 'ההזמנה אינה ממתינה לאישור');
      // Last check before confirming: the slot must still be free locally and in AIO.
      const all = await loadSpaces(sr);
      const held = { block_start: b.block_start || b.start, block_end: b.block_end || b.end };
      if (!isFree(await busyFor(sr, all, b.date, b.id, { spaceId: b.space_id }), b.space_id, held)) return fail(409, 'המועד כבר תפוס ביומן או ב-AIO. אי אפשר לאשר את ההזמנה למועד הזה.');
      const updated = await sr.entities.GuestBooking.update(b.id, { status: 'confirmed', approved_by: by, approved_at: new Date().toISOString(), history: hist(b, by, 'ההזמנה אושרה') });
      waitUntil(emailGuest(base44, updated, 'guest_booking_confirmed', { headline: 'ההזמנה אושרה', intro: 'החלל שמור עבורך. חשבונית מס תישלח אליך במייל. בקישור אפשר לצפות בהזמנה, להזיז או לבטל.' }, { ics: true }));
      return Response.json({ booking: updated });
    }

    if (body.action === 'reject') {
      if (!['paid_pending_approval', 'quote_requested', 'quote_sent', 'awaiting_payment'].includes(b.status)) return fail(409, 'אי אפשר לדחות את ההזמנה במצב הזה');
      const paid = b.status === 'paid_pending_approval';
      const updated = await sr.entities.GuestBooking.update(b.id, {
        status: paid ? 'cancelled_refund_pending' : 'cancelled', cancelled_at: new Date().toISOString(), cancel_reason: reason,
        history: hist(b, by, `ההזמנה נדחתה${reason ? `: ${reason}` : ''}`),
      });
      waitUntil(emailGuest(base44, updated, 'guest_booking_rejected', {
        intro: `לא הצלחנו לאשר את ההזמנה${reason ? `: ${reason}` : ''}. אפשר לבחור מועד אחר או לפנות אלינו.`, refund: paid ? 'ההחזר הכספי יטופל על ידי הצוות' : 'ללא חיוב',
      }, { template: 'BookingCancelled' }));
      return Response.json({ booking: updated });
    }

    if (body.action === 'mark_refunded') {
      if (b.status !== 'cancelled_refund_pending') return fail(409, 'ההזמנה אינה ממתינה להחזר');
      const updated = await sr.entities.GuestBooking.update(b.id, { status: 'refunded', refund_done_by: by, refund_done_at: new Date().toISOString(), history: hist(b, by, 'ההחזר הכספי בוצע') });
      return Response.json({ booking: updated });
    }

    // send_quote: the staff sets the price before VAT, the slot is held for two days and the customer gets a payment link.
    if (!['quote_requested', 'quote_sent'].includes(b.status)) return fail(409, 'ההזמנה אינה בקשה להצעת מחיר');
    const price = round2(Number(body.price));
    if (!(price > 0)) return fail(400, 'יש להזין מחיר לפני מע״מ');
    const [spaces, rules] = await Promise.all([loadSpaces(sr), getRules(sr)]);
    const space = spaces.find((s) => s.id === b.space_id);
    if (!space?.income_code) return fail(422, 'לחלל הזה לא הוגדר קוד חשבון הכנסה');
    const slot = { block_start: b.block_start || b.start, block_end: b.block_end || b.end };
    if (!isFree(await busyFor(sr, spaces, b.date, b.id, { spaceId: b.space_id }), b.space_id, slot)) return fail(409, 'המועד כבר תפוס ביומן. אי אפשר לשלוח הצעה למועד הזה.');
    const addons = (await sr.entities.BookingAddon.list({ limit: 200 })).items;
    const picks = (b.lines || []).filter((l) => l.addon_id).map((l) => ({ id: l.addon_id, qty: l.quantity }));
    const priced = priceBooking({ space, minutes: b.minutes, addons, picks, override: price });
    const updated = await sr.entities.GuestBooking.update(b.id, {
      ...priced, status: 'quote_sent', hold_expires_at: new Date(Date.now() + 48 * 3_600_000).toISOString(),
      history: hist(b, by, `נשלחה הצעת מחיר: ₪${priced.total_gross} כולל מע״מ`),
    });
    waitUntil(emailGuest(base44, updated, 'guest_booking_quote', { headline: 'הצעת המחיר מוכנה', intro: 'המועד שמור עבורך ל-48 שעות. בקישור אפשר לראות את הפרטים ולשלם.' }));
    return Response.json({ booking: updated, hold_minutes: rules.guest_hold_minutes });
  } catch (error) {
    if (error.code === AIO_DOWN) return fail(503, AIO_DOWN_TEXT);
    console.error('guestBookingAdmin failed', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}