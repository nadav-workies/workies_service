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

// מדיניות הביטול לאורחים, כפי שאושרה מול AIO ב-28.12.2026 (הנוסח שהמנכ"ל בחר, דמי ביטול 10%).
// מוצגת כאן במקום הנוסח ש-AIO מחזיר, עד ש-AIO יעדכן את עיקרי התקנון ואת מסמך מדיניות הביטול.
// Customer-service phone for cancelling or changing a booking. AIO's contact phone comes first;
// this fills in only when AIO sends none (left empty until the service-line number is confirmed).
export const SERVICE_PHONE = "";
export const servicePhone = (contact) => String(contact?.phone || SERVICE_PHONE || "").trim() || null;

export const CANCEL_POLICY = [
  "ביטול הזמנה נעשה בפנייה לצוות Workies: בטלפון, במייל או בוואטסאפ.",
  "ביטול 24 שעות או יותר לפני המועד: החזר בניכוי דמי ביטול של 10% מסכום ההזמנה.",
  "ביטול פחות מ-24 שעות לפני המועד, או אי-הגעה: אין החזר.",
  "ההחזר נעשה לכרטיס שבו שולמה ההזמנה.",
  "שינוי מועד אפשרי עד 24 שעות לפני המועד, לפי המקום הפנוי ובלי עלות. פחות מ-24 שעות לפני המועד אין שינוי מועד.",
  "שינוי מועד לא דוחה את מועד הביטול: ה-24 שעות נספרות מהמועד המקורי של ההזמנה.",
  "אם Workies מבטלת את ההזמנה, כל הסכום מוחזר, בלי קשר למועד.",
  "אין באמור כדי לגרוע מזכות ביטול לפי חוק הגנת הצרכן.",
];
const CANCEL_HTML = `<ul>${CANCEL_POLICY.map((l) => `<li>${l}</li>`).join("")}</ul>`;
const isCancel = (t) => t?.type === "cancellation" || /ביטול/.test(t?.title || "");
// Terms documents from AIO, with the cancellation policy replaced by the approved text.
// AIO's own text is shown when it already carries the approved policy (AIO switched on 30.12, test key included),
// so the customer sees exactly what AIO records as accepted. The local copy only covers an old text.
const isApproved = (text) => /10%/.test(String(text || ""));
export const withPolicy = (terms = []) => terms.map((t) => (isCancel(t) && !isApproved(t.html) ? { ...t, html: CANCEL_HTML } : t));
// The terms points as AIO sends them; only if they still hold the old cancellation text are those lines swapped for the approved policy.
export const termsPoints = (raw) => {
  const lines = String(raw || "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (isApproved(raw) || !lines.length) return lines.length ? lines : CANCEL_POLICY;
  return [...lines.filter((l) => !/ביטול|שינוי מועד|שינוי או|דחייה/.test(l)), ...CANCEL_POLICY];
};

// The Workies logo, the same file the existing booking pages and emails use (white on black).
export const LOGO = "https://media.base44.com/images/public/6a1d5a36316988d9f113f88e/1c0d76342_1.png";
