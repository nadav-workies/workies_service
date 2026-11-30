import { base44 } from "@/api/base44Client";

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

const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
export const money = (n) => `₪${Number(n || 0).toLocaleString("he-IL", { maximumFractionDigits: 2 })}`;
export const niceDate = (s) => (s ? `יום ${DAYS[new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)).getDay()]}, ${+s.slice(8, 10)}.${+s.slice(5, 7)}.${s.slice(0, 4)}` : "");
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