import { format } from "date-fns";
import { PAYMENT, creditsLabel } from "@/lib/roomBooking";

// Back office navigation. An item with `to` leaves the back office.
export const SECTIONS = [
  { key: "bookings", label: "כל ההזמנות", desc: "כל הזמנה בשורה משלה, עם הסטטוס והפעולות. אישור, דחייה, ביטול וסימון תשלום נעשים מכאן, בלי לעבור מסך." },
  { key: "guests", label: "הזמנות אורחים", desc: "הזמנות של לקוחות מזדמנים מדף ההזמנה הציבורי. הזמנה ששולמה ממתינה כאן לאישור מול היומן, ומכאן שולחים הצעות מחיר ומסמנים החזרים." },
  { key: "calendar", label: "יומן וזמינות", to: "/room-booking" },
  { key: "spaces", label: "חללים ומוצרים", desc: "החללים שמוצגים ביומן, המחיר שלהם, התמונות ואופן ההזמנה." },
  { key: "addons", label: "תוספות", desc: "כל תוספת שייכת למוצר אחד לפחות. תוספת בלי מוצר לא ניתנת להפעלה. תוספת ״בהצעת מחיר״ נכנסת להזמנה בלי מחיר, והצוות חוזר ללקוח." },
  { key: "packages", label: "חבילות שעות", title: "חבילות שעות (קרדיטים)", desc: "המחירים נמשכים מהמחירון הראשי בחוזים. רכישת חבילה פותחת ללקוח חשבון במערכת: השעות נטענות לחשבון ומנוצלות בהזמנות הבאות, ולא נסגרות כעסקה חד־פעמית." },
  { key: "coupons", label: "קופונים", desc: "קוד שהלקוח מזין בשלב התשלום. אפשר להגביל לחללים ולתקופה." },
  { key: "terms", label: "הסכמים ומדיניות", desc: "לכל מסמך עיקרי הדברים, שמוצגים ליד האישור, ונוסח מלא. שמירה יוצרת גרסה חדשה." },
  { key: "settings", label: "הגדרות", desc: "הגדרות כלליות של מערכת ההזמנות." },
  { key: "links", label: "אישור שיוך משתמשים", desc: "מי שכתובת המייל שלו מופיעה במאגר הלקוחות משויך אוטומטית. כל השאר שולחים בקשה, ומזמינים על חשבון הלקוח רק אחרי אישור כאן." },
  { key: "accounts", label: "לקוחות וקרדיטים", desc: "ההקצאה החודשית של כל לקוח וחריגות מהכללים הכלליים." },
  { key: "rules", label: "כללי הזמנה ללקוחות", desc: "מתי, לכמה זמן ועד מתי לקוחות מזמינים, משנים ומבטלים בעצמם." },
];

export const ADMIN_STATUS = {
  pending_approval: { label: "ממתינה לאישור", tag: "bg-amber-100 text-amber-900", bar: "bg-amber-400" },
  awaiting_payment: { label: "ממתינה לתשלום", tag: "bg-blue-100 text-blue-900", bar: "bg-blue-500" },
  confirmed: { label: "אושרה", tag: "bg-emerald-100 text-emerald-800", bar: "bg-emerald-500" },
  done: { label: "התקיימה", tag: "bg-muted text-muted-foreground", bar: "bg-slate-400" },
  cancelled: { label: "בוטלה", tag: "bg-muted text-muted-foreground", bar: "bg-slate-300" },
  rejected: { label: "נדחתה", tag: "bg-red-100 text-red-800", bar: "bg-red-400" },
};

export const ADDON_PRICING = { fixed: "מחיר קבוע", quantity: "לפי כמות", per_person: "מחיר לאדם", included: "כלול", quote: "בהצעת מחיר" };
export const addonPrice = (a) => (a.pricing === "quote" || a.pricing === "included" ? ADDON_PRICING[a.pricing] : `${shekel(a.price)}${a.pricing === "per_person" ? " לאדם" : a.pricing === "quantity" ? " ליחידה" : ""}`);

// Source: the main price list in the contracts. Prices before VAT.
export const PACKAGES = [
  { hours: 10, price: 1440, discount: 10 },
  { hours: 20, price: 2720, discount: 15 },
  { hours: 30, price: 3840, discount: 20 },
  { hours: 40, price: 4800, discount: 25 },
];

export const TERMS_DOCS = [
  { type: "terms", title: "תנאי שימוש", applies: "כל ההזמנות" },
  { type: "cancellation", title: "מדיניות ביטולים", applies: "כל ההזמנות" },
  { type: "privacy", title: "מדיניות פרטיות", applies: "כל ההזמנות" },
  { type: "package_terms", title: "תנאי רכישת חבילת שעות", applies: "רכישת חבילת שעות" },
];

export const CARD = "rounded-2xl bg-card border border-border";
export const TAG = "rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap";
export const fullDate = (s) => (s ? `${s.slice(8, 10)}.${s.slice(5, 7)}.${s.slice(0, 4)}` : "");

export const SOURCE = { portal: "פורטל לקוח", staff: "הזמנת צוות" };

// A confirmed booking whose date passed is shown as "took place".
export const adminStatus = (b, today) => (b.status === "confirmed" && b.date < today ? "done" : b.status);
export const stamp = (iso) => (iso ? format(new Date(iso), "dd.MM.yyyy HH:mm") : "");
export const shekel = (n) => `₪${Number(n || 0).toLocaleString("he-IL", { maximumFractionDigits: 2 })}`;
export const withVat = (n) => Math.round(Number(n || 0) * 118) / 100;

export function paymentSummary(b) {
  if (b.payment_method === "credits") return { main: creditsLabel(b.credits || 0), sub: "קרדיטים" };
  if (b.amount > 0) {
    const sub = b.paid_at ? "שולם" : b.status === "awaiting_payment" ? "טרם שולם" : b.payment_method === "invoice" ? "חשבונית ללקוח" : "טרם שולם";
    return { main: `${shekel(withVat(b.amount))} כולל מע״מ`, sub };
  }
  return { main: "ללא סכום", sub: PAYMENT[b.payment_method] || "" };
}