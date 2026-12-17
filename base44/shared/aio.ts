import { secrets } from 'base44:runtime';

// Read-only view of the AIO calendar: which hours are taken in each room, with no booking details.
// Nothing here is saved locally; the blocks are read fresh on every request.

const TIME_RE = /^\d{2}:\d{2}$/;
const read = (name) => { try { return String(secrets.get(name) || '').trim(); } catch { return ''; } };
const dayMs = (date) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));
const addDays = (date, n) => new Date(dayMs(date) + n * 86_400_000).toISOString().slice(0, 10);

// session: the identified tenant's AIO session, when there is one. AIO then marks which taken hours are the tenant's own.
// A request with a session that AIO refuses is sent once more without it, so a lapsed session never hides the calendar.
async function fetchDays(from, days, session = null) {
  const url = read('AIO_API_URL').replace(/\/+$/, ''), key = read('AIO_API_KEY');
  if (!/^https:\/\//i.test(url) || !key) throw new Error('AIO is not configured');
  const headers = { Authorization: `Bearer ${key}`, 'x-api-key': key, Accept: 'application/json' };
  if (session) headers['X-Tenant-Session'] = session;
  const res = await fetch(`${url}/availability?from=${from}&days=${days}`, { headers, signal: AbortSignal.timeout(10_000) });
  if (!res.ok && session && res.status < 500) {
    console.error('aio availability with tenant session refused', res.status);
    return fetchDays(from, days, null);
  }
  if (!res.ok) throw new Error(`AIO availability returned ${res.status}`);
  const body = await res.json();
  if (!Array.isArray(body?.days)) throw new Error('AIO availability: unexpected response');
  return { days: body.days, policy: readPolicy(body) };
}

// The booking policy AIO returns at the top of every availability answer. Null when any value is missing, so nothing is guessed.
function readPolicy(b) {
  const n = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
  if (!n(b.bookingHorizonDays) || !n(b.slotMinutes) || !n(b.maxBookingHours) || !n(b.changeCutoffHours) || !/^\d{4}-\d{2}-\d{2}$/.test(b.lastBookableDate || '')) return null;
  return { bookingHorizonDays: b.bookingHorizonDays, lastBookableDate: b.lastBookableDate, slotMinutes: b.slotMinutes, maxBookingHours: b.maxBookingHours, changeCutoffHours: b.changeCutoffHours };
}

// The live policy and the opening hours of one day, read right before a booking is written. Throws when AIO cannot be read or sends no policy.
export async function aioPolicyFor(date) {
  const { days, policy } = await fetchDays(date, 1);
  const day = days.find((d) => d.date === date);
  if (!policy || !day) throw new Error('AIO availability: no booking policy');
  return { policy, day: { closed: !!day.closed, open: day.open || null, close: day.close || null } };
}

// AIO's mark that a taken hour is the identified tenant's own booking.
const ownMark = (b) => b.mine === true || b.own === true || b.isMine === true || b.yours === true;

// Runs the requests six at a time and maps AIO rooms to the local spaces by their aio_id.
async function load(spaces, requests, session = null) {
  const byRoom = Object.fromEntries(spaces.filter((s) => s.aio_id).map((s) => [String(s.aio_id), s.id]));
  const busy = [], closed = [], hours = {};
  let policy = null;
  if (!Object.keys(byRoom).length) return null;
  for (let i = 0; i < requests.length; i += 6) {
    const pages = await Promise.all(requests.slice(i, i + 6).map((r) => fetchDays(r.from, r.days, session)));
    for (const pg of pages) policy = policy || pg.policy;
    for (const day of pages.flatMap((pg) => pg.days)) {
      if (day.closed) closed.push(day.date);
      // Opening hours come with every availability answer, per day.
      if (TIME_RE.test(day.open || '') && TIME_RE.test(day.close || '')) hours[day.date] = { open: day.open, close: day.close };
      for (const room of day.rooms || []) {
        const space_id = byRoom[String(room.roomId)];
        if (!space_id) continue;
        for (const b of room.busy || []) {
          if (!TIME_RE.test(b.start || '') || !TIME_RE.test(b.end || '') || b.start >= b.end) continue;
          busy.push({
            id: `aio:${room.roomId}:${day.date}:${b.start}`, space_id, date: day.date, start: b.start, end: b.end, aio: true,
            ...(session && ownMark(b) ? { aio_mine: true, aio_booking_id: b.bookingId ? String(b.bookingId) : null } : {}),
          });
        }
      }
    }
  }
  return { busy, closed, hours, policy, space_ids: Object.values(byRoom) };
}

// For the calendar: the shown range from today on, in calls of up to 7 days.
// Returns null when no space is mapped to AIO, and { ok: false } when AIO could not be read.
export async function aioCalendar(spaces, from, to, today, session = null) {
  const start = from < today ? today : from;
  if (to < start) return null;
  const requests = [];
  for (let d = start; d <= to; d = addDays(d, 7)) requests.push({ from: d, days: Math.min(7, Math.round((dayMs(to) - dayMs(d)) / 86_400_000) + 1) });
  try {
    const res = await load(spaces, requests, session);
    return res && { ok: true, ...res };
  } catch (e) {
    console.error('aio availability failed', e.message);
    return { ok: false };
  }
}

// Credits per hour of each AIO room, as AIO charges them. Keyed by AIO room id.
export async function aioRoomRates() {
  const url = read('AIO_API_URL').replace(/\/+$/, ''), key = read('AIO_API_KEY');
  if (!/^https:\/\//i.test(url) || !key) throw new Error('AIO is not configured');
  const res = await fetch(`${url}/rooms`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8_000) });
  if (!res.ok) throw new Error(`AIO rooms returned ${res.status}`);
  const body = await res.json();
  return Object.fromEntries((body?.rooms || []).filter((r) => typeof r.creditsPerHour === 'number').map((r) => [String(r.roomId), r.creditsPerHour]));
}

export const AIO_DOWN = 'AIO_UNAVAILABLE';
export const AIO_DOWN_TEXT = 'לא הצלחנו לאמת כרגע את הזמינות מול מערכת החדרים. ההזמנה לא נשמרה, נסו שוב בעוד כמה דקות.';

// The last check before a booking is saved or confirmed. Returns [] when none of these spaces is mapped to AIO.
// When a mapped space cannot be checked the booking must stop, so this throws an AIO_UNAVAILABLE error.
export async function aioBusyChecked(spaces, ids, dates) {
  if (!dates.length || !spaces.some((s) => s.aio_id && ids.includes(s.id))) return [];
  try {
    return await aioBusyOn(spaces, dates);
  } catch (e) {
    console.error('aio check failed', e.message);
    throw Object.assign(new Error(AIO_DOWN), { code: AIO_DOWN });
  }
}

// For saving: the AIO blocks on specific dates. Throws when AIO cannot be read.
export async function aioBusyOn(spaces, dates) {
  const res = dates.length ? await load(spaces, dates.map((d) => ({ from: d, days: 1 }))) : null;
  return res ? res.busy : [];
}