import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

const FALLBACK = "אירעה תקלה, נסו שוב";

// The only way the new guest flow talks to the server. Always answers { ok, status, data, retryAfter }.
export async function workies(action, params = {}, clickId) {
  try {
    return (await base44.functions.invoke("workies", { action, params, clickId })).data;
  } catch (e) {
    const body = e.response?.data;
    return body?.data ? body : { ok: false, status: 0, data: { error: { message: FALLBACK } }, retryAfter: null };
  }
}

// What the customer sees when a call fails: the message, and the field it belongs to when there is one.
export const errorOf = (res) => ({ message: res?.data?.error?.message || FALLBACK, field: res?.data?.error?.field || null });

const load = (action) => async () => {
  const res = await workies(action);
  if (!res.ok) throw new Error(errorOf(res).message);
  return res.data;
};
const KEEP = 5 * 60_000;
export const useContent = () => useQuery({ queryKey: ["aio-content"], queryFn: load("content"), staleTime: KEEP });
export const useSpaces = () => useQuery({ queryKey: ["aio-spaces"], queryFn: load("spaces"), staleTime: KEEP });

const IL = "Asia/Jerusalem";
export const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
// The hour of a moment the server returned, e.g. 2027-01-12T10:00:00+02:00 -> 10:00
export const clock = (moment) => moment.slice(11, 16);
export const showDate = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
export const todayIL = () => new Date().toLocaleDateString("en-CA", { timeZone: IL });
export const nextHalfHour = () => {
  const now = new Date().toLocaleTimeString("en-GB", { timeZone: IL, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return Math.min(Math.ceil(toMin(now) / 30) * 30, 23 * 60 + 30);
};
const utc = (d, plus = 0) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + plus));
export const addDays = (d, n) => utc(d, n).toISOString().slice(0, 10);

const CLOSED = { open: false, byQuote: false };
export const hoursOf = (weekly, date) => weekly.find((h) => h.day === utc(date).getUTCDay()) || CLOSED;

// Start times that can still be chosen on a day, in minutes, in half-hour steps.
export function startsOf(hours, date) {
  if (!hours.open) return [];
  const first = date === todayIL() ? Math.max(toMin(hours.from), nextHalfHour()) : toMin(hours.from);
  const list = [];
  for (let m = Math.ceil(first / 30) * 30; m + 30 <= toMin(hours.to); m += 30) list.push(m);
  return list;
}

// Keeps the chosen hours when they fit the day, otherwise picks the nearest sensible ones.
export function fitTimes(hours, date, prev = {}) {
  const starts = startsOf(hours, date);
  if (!starts.length) return { start: "", end: "" };
  const want = prev.start ? toMin(prev.start) : 600;
  const start = starts.includes(want) ? want : starts[0];
  const length = prev.start && prev.end ? Math.max(toMin(prev.end) - toMin(prev.start), 30) : 60;
  return { start: toTime(start), end: toTime(Math.min(start + length, toMin(hours.to))) };
}

export function minDate(weekly) {
  const today = todayIL();
  const hours = hoursOf(weekly, today);
  return hours.open && !startsOf(hours, today).length ? addDays(today, 1) : today;
}

export function defaultWhen(weekly) {
  let date = todayIL();
  for (let i = 0; i < 14 && !startsOf(hoursOf(weekly, date), date).length; i++) date = addDays(date, 1);
  return { date, ...fitTimes(hoursOf(weekly, date), date), people: 2, type: "" };
}

export function money(amount, currency = "ILS") {
  const n = Number(amount);
  const text = n.toLocaleString("he-IL", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
  return currency === "ILS" ? `₪${text}` : `${text} ${currency}`;
}