import { sendLoggedEmail } from './messageLog.ts';

// Room booking update emails can be muted per email address. Other emails are never affected.
const APP_URL = 'https://service.workies.co.il';
export const TOKEN_RE = /^[0-9a-f-]{36}$/i;

const norm = (email) => String(email || '').trim().toLowerCase();

export async function prefFor(sr, email) {
  const e = norm(email);
  const { items } = await sr.entities.BookingEmailPref.filter({ email: e }, { limit: 1 });
  return items[0] || await sr.entities.BookingEmailPref.create({ email: e, muted: false, token: crypto.randomUUID() });
}

export const prefByToken = async (sr, token) => (TOKEN_RE.test(String(token || ''))
  ? (await sr.entities.BookingEmailPref.filter({ token }, { limit: 1 })).items[0] || null
  : null);

export const setMuted = (sr, pref, muted, via) => sr.entities.BookingEmailPref.update(pref.id, { muted: !!muted, changed_at: new Date().toISOString(), changed_via: via });

// Sends a booking update email unless the recipient muted them. Every email carries its mute link.
export async function sendBookingEmail(base44, opts) {
  const pref = await prefFor(base44.asServiceRole, opts.to);
  if (pref.muted) {
    await base44.asServiceRole.entities.NotificationLog.create({
      source: 'bookings', notification_key: opts.key, recipient_email: opts.to, recipient_type: opts.recipientType || 'user',
      subject: opts.template_name || '', template_name: opts.template_name || '', status: 'skipped',
      error_message: 'עדכוני הזמנות מושתקים לבקשת הנמען', sent_at: new Date().toISOString(), ticket_id: '', ticket_number: '',
    }).catch((e) => console.error('message log failed', e.message));
    return { skipped: true };
  }
  return sendLoggedEmail(base44, { ...opts, variables: { ...(opts.variables || {}), mute_url: `${APP_URL}/booking-emails?t=${pref.token}` } });
}