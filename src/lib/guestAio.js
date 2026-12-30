import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { appParams } from "@/lib/app-params";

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

async function ask(action, params) {
  const res = await workies(action, params);
  if (!res.ok) throw Object.assign(new Error(errorOf(res).message), { field: errorOf(res).field, code: res.data?.error?.code });
  return res.data;
}
const KEEP = 5 * 60_000;
export const useContent = () => useQuery({ queryKey: ["aio-content"], queryFn: () => ask("content"), staleTime: KEEP });
export const useSpaces = () => useQuery({ queryKey: ["aio-spaces"], queryFn: () => ask("spaces"), staleTime: KEEP });
export const useSpace = (spaceId) => useQuery({ queryKey: ["aio-space", spaceId], queryFn: () => ask("space", { spaceId }), enabled: !!spaceId, staleTime: KEEP });
// The booking's state is always read from the server, never guessed from the address the customer came back to.
export const useBooking = (bookingId, refetchInterval) => useQuery({
  queryKey: ["aio-booking", bookingId], queryFn: () => ask("booking", { bookingId }), enabled: !!bookingId, refetchInterval,
  retry: (count, e) => e.code !== "NOT_FOUND" && count < 2,
});
// The current moment, updated every second, for countdowns.
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export const useCalendar = (spaceId, from) => useQuery({ queryKey: ["aio-calendar", spaceId, from], queryFn: () => ask("calendar", { spaceId, from, days: 7 }), placeholderData: keepPreviousData });
// The price is always the server's. It is asked again whenever the time, the people, the add-ons or the coupon change.
export const usePrice = (params) => useQuery({ queryKey: ["aio-price", params], queryFn: () => ask("price", params), enabled: !!params, placeholderData: keepPreviousData, retry: false });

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
  const text = Math.abs(n).toLocaleString("he-IL", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
  const sign = n < 0 ? "-" : "";
  return currency === "ILS" ? `${sign}₪${text}` : `${sign}${text} ${currency}`;
}

export const shortDate = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
// The shortest booking a space takes, in half-hour steps.
export const minLength = (space) => Math.max(30, Math.ceil((space.minimumMinutes || 30) / 30) * 30);

// How late a booking that starts at minute m can run on that day. Returns m itself when m cannot be booked.
export function freeEnd(day, m) {
  const today = todayIL();
  if (!day.open || day.date < today) return m;
  if (m < toMin(day.from) || (day.date === today && m < nextHalfHour())) return m;
  let end = toMin(day.to);
  for (const b of day.busy || []) {
    const from = toMin(b.from);
    if (toMin(b.to) <= m) continue;
    if (from <= m) return m;
    end = Math.min(end, from);
  }
  return Math.max(m, Math.floor(end / 30) * 30);
}

// What price and book receive. Null while the choice is not complete yet.
export function priceParams(space, sel, people, picks = {}, coupon = "") {
  const participants = Number(people);
  const byDay = space.soldBy === "day";
  if (!sel.date || !(participants >= 1) || (!byDay && !(sel.start && sel.end))) return null;
  const when = byDay ? { date: sel.date } : { start: `${sel.date}T${sel.start}`, end: `${sel.date}T${sel.end}` };
  const addons = Object.entries(picks).filter(([, q]) => q > 0).map(([addonId, quantity]) => ({ addonId, quantity }));
  return { spaceId: space.spaceId, ...when, participants, addons, couponCode: coupon || null };
}

const text = (v) => String(v || "").trim() || undefined;
export function bookBody(finish, params, title, form, terms) {
  return {
    finish, ...params, title: text(title),
    customer: {
      firstName: text(form.firstName), lastName: text(form.lastName), phone: text(form.phone), email: text(form.email),
      taxId: form.business ? text(form.companyId) : form.noIsraeliId ? undefined : text(form.idNumber),
      businessName: form.business ? text(form.businessName) : undefined,
      address: form.business ? text(form.address) : undefined,
      noIsraeliId: !!form.noIsraeliId,
    },
    acceptedTerms: terms.filter((t) => t.required).map(({ termId, version }) => ({ termId, version })),
    notes: text(form.notes),
    returnUrl: returnUrl(),
  };
}

// Where the payment page sends the customer back. AIO reads this only with the test key; with the real key it uses the
// address given to Workies. In a Base44 branch preview the page must come back with the branch's functions version,
// or it loads without the branch's server function and shows "אירעה תקלה". The last parameter is a spare, so that a
// "?booking=" added straight after the address cannot spoil the version. No sign-in token is ever put in the address.
export function returnUrl() {
  const base = `${window.location.origin}/booking`;
  const version = appParams.functionsVersion;
  if (!version || !/preview-sandbox/.test(window.location.hostname)) return base;
  return `${base}?functions_version=${encodeURIComponent(version)}&from=aio`;
}

// The booking id in the address the customer came back to, also when it was added after another parameter with a second "?".
export function bookingIdFromUrl() {
  const id = new URLSearchParams(window.location.search).get("booking");
  if (id) return id;
  const m = window.location.href.match(/[?&]booking=([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}

// A quote request. Without a chosen space, the space type is sent when one was picked.
export function quoteBody(form, space) {
  const people = Number(form.participants);
  return {
    ...(space ? { spaceId: space.spaceId } : form.type ? { type: form.type } : {}),
    dates: form.dates.filter(Boolean), hours: text(form.hours), participants: people >= 1 ? people : undefined,
    eventType: text(form.eventType), budget: text(form.budget), seating: text(form.seating),
    catering: form.catering ?? undefined, notes: text(form.notes),
    customer: { firstName: text(form.fullName), phone: text(form.phone), email: text(form.email), businessName: text(form.businessName) },
  };
}

// The payment page opens in the whole window, never inside a frame: the payment company returns the customer
// to the window the page was opened in. When this app is shown inside another site's frame, the top window is moved;
// if the browser does not allow that, a new tab opens, and only if that is blocked too does the frame itself move.
export function openPayment(url) {
  let framed = false;
  try { framed = window.self !== window.top; } catch { framed = true; }
  if (framed) {
    try { window.top.location.assign(url); return; } catch { /* the browser refused to move the top window */ }
    if (window.open(url, "_blank", "noopener")) return;
  }
  window.location.assign(url);
}

export const wazeUrl = (address) => `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;

// A calendar file for the booking, built here and downloaded.
const stamp = (moment) => `${new Date(moment).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
const icsText = (s) => String(s || "").replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
export function downloadIcs(booking, address) {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Workies//Booking//HE", "BEGIN:VEVENT",
    `UID:${booking.bookingNumber || stamp(booking.start)}@workies`, `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(booking.start)}`, `DTEND:${stamp(booking.end)}`, `SUMMARY:${icsText(booking.spaceName)}`,
    address && `LOCATION:${icsText(address)}`, "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean);
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: "workies-booking.ics" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Details kept on this device only when the customer asked for it, and never the ID number.
const SAVED = "aio_guest_details";
export function savedDetails() {
  try { return JSON.parse(localStorage.getItem(SAVED)) || {}; } catch { return {}; }
}
export function keepDetails(form) {
  if (!form.remember) return localStorage.removeItem(SAVED);
  const { firstName, lastName, phone, email, business, businessName, address } = form;
  localStorage.setItem(SAVED, JSON.stringify({ firstName, lastName, phone, email, business, businessName, address, remember: true }));
}

// Terms arrive as HTML. Anything that can run code is removed before it is shown.
export function safeHtml(html) {
  const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
  doc.querySelectorAll("script,style,iframe,object,embed,link,meta,form").forEach((n) => n.remove());
  doc.querySelectorAll("*").forEach((n) => [...n.attributes].forEach((a) => {
    if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name);
  }));
  return doc.body.innerHTML;
}