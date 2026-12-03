import { MAIL_STYLES } from "@/lib/mailTemplates";

export const SITE = "https://service.workies.co.il";

export const STEPS = [
  { n: 1, label: "שיוך", hint: "קמפיין, עמוד ורשימה" },
  { n: 2, label: "עריכת תוכן", hint: "כותרת, טקסט וכפתור" },
  { n: 3, label: "בדיקה ושליחה", hint: "נמענים ומייל בדיקה" },
];

export const STATUS = {
  draft: { label: "טיוטה", tone: "gray" },
  sending: { label: "בשליחה", tone: "yellow" },
  sent: { label: "נשלח", tone: "green" },
};

export const LINKS = [
  { label: "משרד יומי", url: `${SITE}/daily-office` },
  { label: "פודקאסט", url: `${SITE}/podcast` },
  { label: "HR מחוץ לשגרה", url: `${SITE}/hr-meetup` },
  { label: "אירועי Workies", url: `${SITE}/workies-events` },
];

export const CONTENT_FIELDS = ["headline", "subheadline", "body", "cta_label", "cta_url", "event_date", "event_time", "event_location"];
export const SAVED_FIELDS = ["campaign", "style", "list_id", "list_name", ...CONTENT_FIELDS];

export const styleOf = (key) => MAIL_STYLES.find((s) => s.key === key);

export const fromSample = (style) => Object.fromEntries(CONTENT_FIELDS.map((f) => [f, style?.sample?.[f] || ""]));

export function assignIssue(m) {
  if (!String(m.campaign || "").trim()) return "בחרו קמפיין או הקלידו שם לקמפיין חדש";
  if (!m.style) return "בחרו עמוד דיוור";
  if (!m.list_id) return "בחרו רשימת תפוצה";
  return "";
}

export function contentIssue(m) {
  if (!String(m.headline || "").trim()) return "חסרה כותרת";
  if (!String(m.body || "").trim()) return "חסר טקסט הדיוור";
  if (!String(m.cta_label || "").trim()) return "חסר טקסט לכפתור";
  if (!String(m.cta_url || "").startsWith(`${SITE}/`)) return `קישור הכפתור חייב להתחיל ב-${SITE}/`;
  return "";
}

export const pick = (m) => Object.fromEntries(SAVED_FIELDS.map((f) => [f, m[f] ?? ""]));