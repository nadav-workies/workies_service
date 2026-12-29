import React, { useState } from "react";
import { money } from "@/components/guest-mk/mkUtil";

// מחירי החבילות לפני מע"מ. חדרי ישיבות: קטלוג החבילות ב-AIO (meeting_pkg_10h..40h).
// משרד יומי: המחירון שנשלח לסוכן של AIO ב-28.12. תוקף שנה מיום הרכישה.
const ROOM = { unit: "שעות", per: "לשעה", base: 160, tiers: [[10, 1440], [20, 2720], [30, 3840], [40, 4800]] };
const DAY = { unit: "ימים", per: "ליום", base: 425, tiers: [[10, 4000], [20, 7500], [30, 10500]] };

const plain = (n) => `${Number(n).toLocaleString("he-IL")} ₪`;

export const packagesFor = (space) => (space?.type === "meeting_room" ? ROOM : space?.type === "daily_office" ? DAY : null);

export default function MkPackages({ space, currency, contact }) {
  const plan = packagesFor(space);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(0);
  if (!plan) return null;
  const rows = plan.tiers.map(([n, total]) => ({ n, total, each: total / n, off: Math.round((1 - total / n / plan.base) * 100) }));
  const shown = open ? rows : rows.slice(0, 1);
  const top = rows[rows.length - 1].off;
  const chosen = rows[pick];
  const label = (r) => `חבילת ${r.n} ${plan.unit}`;
  return (
    <section aria-labelledby="pkg-title" style={{ border: "1px solid #F2D58A", borderRadius: "12px", padding: "16px", background: "#FFFBF0", display: "flex", flexDirection: "column", gap: "12px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <strong id="pkg-title" style={{ color: "#040308" }}>משתלם יותר עם חבילה</strong>
        <span className="num" style={{ fontSize: "14px", color: "#33373D" }}>
          {plan === DAY ? "משרד יומי" : "שעת חדר ישיבות"} עולה {money(plan.base, currency)} {plan.per}. בחבילה משלמים פחות, וה{plan.unit} שלא נוצלו נשארים לך לשנה מיום הרכישה.
        </span>
      </div>
      <div role="radiogroup" aria-label="בחירת חבילה" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {shown.map((r, i) => (
          <label key={r.n} className="num" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px", padding: "10px 12px", borderRadius: "10px", border: `1px solid ${pick === i ? "#0F1B2D" : "#E6E6E1"}`, background: "#fff", cursor: "pointer", minHeight: "44px" }}>
            <input type="radio" name="pkg" checked={pick === i} onChange={() => setPick(i)} />
            <span style={{ flex: 1, color: "#040308" }}>{label(r)} · {money(r.total, currency)}</span>
            <span style={{ fontSize: "13px", color: "#146C3B" }}>{money(r.each, currency)} {plan.per} · {r.off}% הנחה</span>
          </label>
        ))}
      </div>
      {!open && <button type="button" className="btn-t" style={{ alignSelf: "flex-start" }} onClick={() => setOpen(true)}>חבילות גדולות יותר, עד {top}% הנחה ›</button>}
      <span style={{ fontSize: "13px", color: "#6B7280" }}>המחירים לפני מע״מ. רכישת חבילה בתוך ההזמנה עוד לא פתוחה. כדי לרכוש את {label(chosen)}, פנו לצוות Workies ונשלח לך קישור תשלום.</span>
      {(contact?.phone || contact?.email) && (
        <div className="num" style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {contact.phone && <a className="btn btn-s" href={`tel:${contact.phone}`} dir="ltr">{contact.phone}</a>}
          {contact.email && <a className="btn btn-s" href={`mailto:${contact.email}?subject=${encodeURIComponent(`בקשה ל${label(chosen)}`)}&body=${encodeURIComponent(`אני מעוניין/ת ב${label(chosen)} (${plain(chosen.total)} לפני מע״מ, ${plain(chosen.each)} ${plan.per}).`)}`} dir="ltr">{contact.email}</a>}
        </div>
      )}
    </section>
  );
}
