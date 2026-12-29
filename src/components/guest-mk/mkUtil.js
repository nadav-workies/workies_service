import { money as fmt, toMin, toTime } from "@/lib/guestAio";

// Small helpers for the guest booking screens that follow the Workies client-portal mockup.
export const DOW = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
export const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
export const dowOf = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();
// 2026-12-30 -> 30.12
export const short = (d) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}`;
// 2026-12-30 -> יום ד׳ 30.12
export const dayShort = (d) => `יום ${DOW[dowOf(d)]} ${short(d)}`;
export const hm = (t) => t;
// A time range that reads left to right inside Hebrew text: 10:00–12:00, not 12:00–10:00.
export const rng = (a, b) => `\u2066${a}–${b}\u2069`;

export function durLabel(m) {
  if (m < 60) return `${m} דק׳`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  let s = h === 1 ? "שעה" : h === 2 ? "שעתיים" : `${h} שעות`;
  if (r) s += " וחצי";
  return s;
}
export const durOf = (start, end) => (start && end ? toMin(end) - toMin(start) : 0);
// Amounts are isolated too, so the shekel sign stays before the number inside Hebrew text.
export const money = (n, currency = "ILS") => `\u2066${fmt(n, currency)}\u2069`;
// "₪320 + מע״מ"
export const plusVat = (n, currency) => `${money(n, currency)} + מע״מ`;
export const PER = { hour: "לשעה", day: "ליום" };
export const unitPrice = (space, currency) => (space?.price && space.bookingMode !== "quote" ? `${money(space.price.beforeVat, currency)} ${PER[space.price.per] || ""}`.trim() : "בהצעת מחיר");

// Half-hour times between two clock times, both ends included.
export function times(from, to) {
  const list = [];
  for (let m = toMin(from); m <= toMin(to); m += 30) list.push(toTime(m));
  return list;
}

// A soft colour for a space that has no picture, the same for the same space every time.
const BG = ["#E9E4D8", "#DCE6EE", "#E4E9DC", "#EEE1DC", "#E2DDEC", "#DDE9E6"];
export const bgOf = (id = "") => BG[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % BG.length];
