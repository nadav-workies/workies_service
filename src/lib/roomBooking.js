import { base44 } from "@/api/base44Client";
import { viewAsId } from "@/lib/viewAs";

export const GROUPS = [
  { key: "meeting", label: "חדרי ישיבות" },
  { key: "daily_office", label: "משרד יומי" },
  { key: "podcast", label: "חדר פודקאסט" },
  { key: "other", label: "היתר" },
  { key: "events", label: "איוונטור וכיתות לימוד" },
];

export const STATUS = {
  confirmed: { label: "מאושרת", cls: "bg-emerald-100 text-emerald-800" },
  pending_approval: { label: "ממתינה לאישור", cls: "bg-amber-100 text-amber-900" },
  awaiting_payment: { label: "ממתינה לתשלום", cls: "bg-blue-100 text-blue-900" },
  cancelled: { label: "בוטלה", cls: "bg-muted text-muted-foreground" },
  rejected: { label: "נדחתה", cls: "bg-red-100 text-red-800" },
};

export const PAYMENT = { credits: "קרדיטים", invoice: "חשבונית ללקוח", staff: "הזמנת צוות" };
export const CUTOFF_UNITS = { minutes: "דקות", hours: "שעות", days: "ימים" };
export const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const SHORT_DAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
export const FIELD = "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export const pad = (n) => String(n).padStart(2, "0");
export const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
export const weekStart = (s) => addDays(s, -parseYmd(s).getDay());
export const shortDate = (s) => `${+s.slice(8, 10)}.${+s.slice(5, 7)}`;
export const dayLabel = (s) => `יום ${SHORT_DAYS[parseYmd(s).getDay()]} · ${shortDate(s)}`;
export const longDayLabel = (s) => `יום ${WEEKDAYS[parseYmd(s).getDay()]} · ${shortDate(s)}.${s.slice(0, 4)}`;
export const creditsLabel = (n) => (n === 1 ? "קרדיט אחד" : `${ltr(n)} קרדיטים`);
export const normName = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

// Keeps times and numbers left-to-right inside Hebrew text, so 08:30–17:30 never shows reversed.
export const ltr = (s) => `\u2066${s}\u2069`;
export const timeRange = (start, end) => ltr(`${start}–${end}`);

export function durationLabel(start, end) {
  const m = toMin(end) - toMin(start);
  const h = Math.floor(m / 60), rest = m % 60;
  const hours = h === 1 ? "שעה" : h === 2 ? "שעתיים" : `${h} שעות`;
  if (!rest) return hours;
  if (rest === 30) return h ? `${hours} וחצי` : "חצי שעה";
  return h ? `${hours} ו-${rest} דקות` : `${rest} דקות`;
}

// When a booking stops being changeable: its start minus the change window from the rules.
const UNIT_MIN = { minutes: 1, hours: 60, days: 1440 };
const stampMin = (date, time) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), +time.slice(0, 2), +time.slice(3)) / 60000;
export function changeDeadline(rules, date, start, today, now) {
  const at = stampMin(date, start) - rules.edit_cutoff_value * (UNIT_MIN[rules.edit_cutoff_unit] || 60);
  const label = new Date(at * 60000).toLocaleString("he-IL", { timeZone: "UTC", weekday: "long", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
  return { label, passed: at <= stampMin(today, now) };
}

// day: the opening hours AIO returned for the chosen date; without it the shown range's hours are used.
export function timeOptions(rules, day) {
  const open = day?.open || rules.hours_from, close = day?.close || rules.hours_to;
  const out = [];
  for (let m = toMin(open); m <= toMin(close); m += rules.slot_minutes || 30) out.push(fromMin(m));
  return out;
}

// AIO answers after which the screen must reload, and answers after which the same request may be sent again.
export const AIO_STALE = ["TENANT_SESSION_EXPIRED", "SLOT_TAKEN", "IDEMPOTENCY_CONFLICT", "NOT_FOUND"];
export const AIO_RETRY = ["AIO_UNAVAILABLE", "TEMPORARILY_UNAVAILABLE", "INTERNAL", "RATE_LIMITED"];

export const cutoffLabel = (rules) => `${rules.edit_cutoff_value} ${CUTOFF_UNITS[rules.edit_cutoff_unit] || "שעות"}`;

// Calls the booking service and turns a refusal into a readable error.
export async function bookingApi(action, payload = {}) {
  try {
    const view_as = viewAsId();
    return (await base44.functions.invoke("spaceBooking", { action, ...payload, ...(view_as ? { view_as } : {}) })).data;
  } catch (e) {
    const err = new Error(e.response?.data?.error || "משהו השתבש. נסו שוב.");
    err.code = e.response?.data?.code;
    err.details = e.response?.data?.details;
    throw err;
  }
}