import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { viewAsGuest } from "@/lib/viewAs";

export async function guestApi(action, payload = {}) {
  try {
    return (await base44.functions.invoke("guestBooking", { action, ...payload })).data;
  } catch (e) {
    throw new Error(e.response?.data?.error || "משהו השתבש. נסו שוב.");
  }
}

export async function guestAdminApi(action, payload = {}) {
  try {
    return (await base44.functions.invoke("guestBookingAdmin", { action, ...payload })).data;
  } catch (e) {
    throw new Error(e.response?.data?.error || "הפעולה נכשלה");
  }
}

// Who is signed in on the public booking pages.
export const useAccount = () => useQuery({ queryKey: ["guest-account"], queryFn: () => guestApi("account").then(asPreview), staleTime: 60_000 });

// Staff previewing as an occasional customer: shown as one, while nothing they do is saved.
export const asPreview = (a) => (a.authed && viewAsGuest() ? { ...a, guest: true, preview: true } : a);

// The choice made before signing in. It lives in the browser tab, so it survives the trip to Google and back.
const DRAFT = "book_draft";
export const saveDraft = (d) => sessionStorage.setItem(DRAFT, JSON.stringify(d));
export function takeDraft() {
  try { return JSON.parse(sessionStorage.getItem(DRAFT)); } catch { return null; } finally { sessionStorage.removeItem(DRAFT); }
}

const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
export const money = (n) => `₪${Number(n || 0).toLocaleString("he-IL", { maximumFractionDigits: 2 })}`;
export const niceDate = (s) => (s ? `יום ${DAYS[new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).getDay()]}, ${+s.slice(8, 10)}.${+s.slice(5, 7)}.${s.slice(0, 4)}` : "");
export const PRICE_UNIT = { hourly: "לשעה", daily: "ליום", package: "לחבילה" };
export const priceLabel = (s) => (s.requires_quote ? "בהצעת מחיר" : `${money(s.base_price)} ${PRICE_UNIT[s.pricing_model] || ""} + מע״מ`);
export const durationLabel = (m) => (m === 30 ? "חצי שעה" : m === 90 ? "שעה וחצי" : m % 60 ? `${Math.floor(m / 60)}.5 שעות` : m === 60 ? "שעה" : m === 120 ? "שעתיים" : `${m / 60} שעות`);
export const tMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export const tStr = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const utcDay = (d, n = 0) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n));
export const shiftDate = (d, n) => utcDay(d, n).toISOString().slice(0, 10);
export const weekdayOf = (d) => utcDay(d).getUTCDay();
export const nowTimeIL = () => new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
// True when every half hour from start (minutes) is inside opening hours, not past and not busy.
export function rangeOpen({ busy, start, minutes, earliest, close }) {
  for (let m = start; m < start + minutes; m += 30) {
    if (m < earliest || m + 30 > close || busy.some((b) => tMin(b.start) < m + 30 && m < tMin(b.end))) return false;
  }
  return true;
}
export const GUEST_FIELD = "h-12 w-full rounded-xl border border-input bg-card px-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export const GUEST_STATUS = {
  awaiting_payment: { label: "ממתינה לתשלום", tag: "bg-blue-100 text-blue-900" },
  paid_pending_approval: { label: "שולמה, ממתינה לאישור", tag: "bg-amber-100 text-amber-900" },
  confirmed: { label: "אושרה", tag: "bg-emerald-100 text-emerald-800" },
  quote_requested: { label: "בקשה להצעת מחיר", tag: "bg-purple-100 text-purple-900" },
  quote_sent: { label: "הצעת מחיר נשלחה", tag: "bg-blue-100 text-blue-900" },
  cancelled_refund_pending: { label: "בוטלה, ממתינה להחזר", tag: "bg-red-100 text-red-800" },
  refunded: { label: "בוטלה והוחזרה", tag: "bg-muted text-muted-foreground" },
  expired: { label: "פג תוקף", tag: "bg-muted text-muted-foreground" },
  cancelled: { label: "בוטלה", tag: "bg-muted text-muted-foreground" },
};

// SAP income accounts, as listed in the AIO.
export const INCOME_CODES = [
  ["7000", "הכנסות ניהול סוהו"], ["7001", "מענקי מלחמה פטורות ממע״מ"], ["7002", "הכנסות מחיובים"], ["7008", "הכנסות אופן ספייס"],
  ["7009", "הכנסות ממתן שירות"], ["7010", "הכנסות כיתת לימוד"], ["7011", "הכנסות מקליניקות"], ["7012", "הכנסות משרד יומי"],
  ["7013", "הכנסות מדמי שכירות"], ["7014", "הכנסות מאיוונטור"], ["7015", "הכנסות מחדרי ישיבות"], ["7025", "הסעדה"],
  ["7026", "הכנסות כיתה ממ״ד"], ["7027", "הכנסות פודקאסט"],
];