import React, { useRef, useState } from "react";
import { money } from "@/components/guest-mk/mkUtil";
import { workies, errorOf, quoteBody } from "@/lib/guestAio";

// מחירי החבילות לפני מע"מ. חדרי ישיבות: קטלוג החבילות ב-AIO (meeting_pkg_10h..40h).
// משרד יומי: המחירון שנשלח לסוכן של AIO ב-28.12. תוקף שנה מיום הרכישה.
// AIO עוד לא מוכר חבילות דרך ה-API לאורחים, ולכן כל רכישה כאן נשלחת לצוות כבקשה.
export const PLANS = {
  meeting_room: { type: "meeting_room", name: "חבילת שעות לחדרי ישיבות", unit: "שעות", one: "שעה", per: "לשעה", base: 160, tiers: [[10, 1440], [20, 2720], [30, 3840], [40, 4800]] },
  daily_office: { type: "daily_office", name: "חבילת כניסות למשרד יומי", unit: "כניסות", one: "כניסה", per: "לכניסה", base: 425, tiers: [[10, 4000], [20, 7500], [30, 10500]] },
};
// Packages are hidden for the opening on 31.12: AIO does not sell them through the API yet (agent, 30.12). The guest-packages branch keeps them on.
// Set to true when AIO can charge for a package and load its credits.
export const PACKAGES_ENABLED = false;
export const packagesFor = (space) => (PACKAGES_ENABLED && PLANS[space?.type]) || null;
// Credits per booked hour, as AIO charges tenants: room 70 takes 1.5 credits an hour, the other meeting rooms one (agent, 30.12).
export const creditRate = (space) => (space?.type === "meeting_room" && /(^|\D)70(\D|$)/.test(space?.name || "") ? 1.5 : 1);
export const rowsOf = (plan) => plan.tiers.map(([n, total]) => ({ n, total, each: total / n, off: Math.round((1 - total / n / plan.base) * 100) }));
export const pkgLabel = (plan, r) => `${plan.name} · ${r.n} ${plan.unit}`;
export const plain = (n) => `${Number(n).toLocaleString("he-IL", { maximumFractionDigits: 2 })} ₪`;
export const qty = (n, plan) => (n === 1 ? plan.one : `${Number(n).toLocaleString("he-IL", { maximumFractionDigits: 1 })} ${plan.unit}`);

const box = { border: "1px solid #F2D58A", borderRadius: "12px", padding: "16px", background: "#FFFBF0", display: "flex", flexDirection: "column", gap: "12px" };
const row = (on, off) => ({ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px", padding: "10px 12px", borderRadius: "10px", border: `1px solid ${on ? "#0F1B2D" : "#E6E6E1"}`, background: off ? "#F7F7F5" : "#fff", cursor: off ? "not-allowed" : "pointer", minHeight: "44px", opacity: off ? 0.6 : 1 });

function Tiers({ plan, currency, pick, onPick, need = 0, none }) {
  const rows = rowsOf(plan);
  return (
    <div role="radiogroup" aria-label="בחירת חבילה" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {none && (
        <label style={row(pick == null)}>
          <input type="radio" name={`pkg-${plan.type}`} checked={pick == null} onChange={() => onPick(null)} />
          <span style={{ flex: 1, color: "#040308" }}>{none}</span>
        </label>
      )}
      {rows.map((r, i) => {
        const off = need > r.n;
        return (
          <label key={r.n} className="num" style={row(pick === i, off)}>
            <input type="radio" name={`pkg-${plan.type}`} checked={pick === i} disabled={off} onChange={() => onPick(i)} />
            <span style={{ flex: 1, color: "#040308" }}>{r.n} {plan.unit} · {money(r.total, currency)}</span>
            <span style={{ fontSize: "13px", color: off ? "#6B7280" : "#146C3B" }}>{off ? "קטנה מההזמנה הזו" : `${money(r.each, currency)} ${plan.per} · ${r.off}% הנחה`}</span>
          </label>
        );
      })}
    </div>
  );
}

// בשלב הסיכום: בחירת חבילה משנה את ההזמנה. המועד מנוכה מהחבילה, והסכום הוא מחיר החבילה.
export default function MkPackages({ plan, currency, pick, onPick, need }) {
  if (!plan) return null;
  const top = rowsOf(plan).at(-1).off;
  return (
    <section aria-labelledby="pkg-title" style={box}>
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <strong id="pkg-title" style={{ color: "#040308" }}>משתלם יותר עם חבילה, עד {top}% הנחה</strong>
        <span className="num" style={{ fontSize: "14px", color: "#33373D" }}>
          במקום {money(plan.base, currency)} {plan.per}, קונים חבילה ומנצלים ממנה כבר את ההזמנה הזו ({qty(need, plan)}). מה שנשאר בחבילה נשמר לך לשנה מיום הרכישה.
        </span>
      </div>
      <Tiers plan={plan} currency={currency} pick={pick} onPick={onPick} need={need} none="בלי חבילה, תשלום על ההזמנה בלבד" />
      <span style={{ fontSize: "13px", color: "#6B7280" }}>המחירים לפני מע״מ.</span>
    </section>
  );
}

// בדף החיפוש: שתי החבילות כמוצר בפני עצמו.
export function MkPackageTeaser({ currency, onBuy }) {
  return (
    <section aria-labelledby="pkgs-h" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <h2 id="pkgs-h" style={{ font: "600 20px 'Heebo', sans-serif", color: "#040308" }}>חבילות</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "16px" }}>
        {Object.values(PLANS).map((plan) => {
          const rows = rowsOf(plan);
          return (
            <div key={plan.type} className="card" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
              <strong style={{ fontSize: "16px", color: "#040308" }}>{plan.name}</strong>
              <span className="num" style={{ fontSize: "14px" }}>{rows[0].n} עד {rows.at(-1).n} {plan.unit} · מ־{money(rows.at(-1).each, currency)} {plan.per} · עד {rows.at(-1).off}% הנחה</span>
              <span style={{ fontSize: "13px", color: "#6B7280" }}>בתוקף לשנה מיום הרכישה. המחירים לפני מע״מ.</span>
              <button type="button" className="btn btn-s" style={{ alignSelf: "flex-start", marginTop: "4px" }} onClick={() => onBuy(plan.type)}>לבחירת חבילה ‹</button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// רכישת חבילה בלבד, בלי הזמנה. נשלחת לצוות כבקשה, כי AIO עוד לא מוכר חבילות דרך ה-API.
export function MkPackageBuy({ type, currency, onBack }) {
  const [planType, setPlanType] = useState(type || "meeting_room");
  const plan = PLANS[planType];
  const [pick, setPick] = useState(0);
  const [form, setForm] = useState({ fullName: "", phone: "", email: "", businessName: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const sending = useRef(false);
  const attempt = useRef({});
  const r = rowsOf(plan)[pick] || rowsOf(plan)[0];
  const vat = r.total * 0.18;
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  const send = async () => {
    if (sending.current) return;
    if (!form.fullName.trim() || !form.phone.trim()) return setError({ message: "חסרים שם וטלפון. השלימו אותם כדי לשלוח." });
    sending.current = true;
    const notes = `בקשה לרכישת ${pkgLabel(plan, r)}: ${plain(r.total)} לפני מע״מ (${plain(r.each)} ${plan.per}). תוקף שנה מיום הרכישה. נשלח מטופס החבילות באפליקציה.`;
    const body = quoteBody({ ...form, type: plan.type, dates: [], notes }, null);
    const key = JSON.stringify(body);
    if (attempt.current.key !== key) attempt.current = { key, id: crypto.randomUUID() };
    setBusy(true); setError(null);
    const res = await workies("quote", body, attempt.current.id);
    if (res.status !== 0) attempt.current = {};
    sending.current = false;
    setBusy(false);
    if (res.ok) { window.scrollTo({ top: 0 }); return setDone(res.data); }
    setError(errorOf(res));
  };

  if (done) {
    return (
      <section style={{ maxWidth: "760px", margin: "0 auto" }}>
        <div className="card" style={{ padding: "32px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
          <h1 style={{ font: "600 24px 'Heebo', sans-serif", color: "#040308" }}>קיבלנו את הבקשה לחבילה</h1>
          <p className="num" style={{ fontSize: "15px" }}>{pkgLabel(plan, r)} · {money(r.total, currency)} + מע״מ</p>
          {done.message && <p role="status" style={{ fontSize: "15px", whiteSpace: "pre-line" }}>{done.message}</p>}
          <button type="button" className="btn btn-s" onClick={onBack}>חזרה לחיפוש</button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="h-pkg" style={{ maxWidth: "760px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <h1 id="h-pkg" style={{ font: "600 24px 'Heebo', sans-serif", color: "#040308" }}>רכישת חבילה</h1>
        <p style={{ fontSize: "15px", color: "#6B7280" }}>בוחרים חבילה ומשאירים פרטים. צוות Workies חוזר אליך להשלמת התשלום ופותח לך גישה לאזור האישי עם יתרת החבילה.</p>
      </div>
      <form className="card" onSubmit={(e) => { e.preventDefault(); send(); }} style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
        <div role="radiogroup" aria-label="סוג החבילה" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {Object.values(PLANS).map((p) => (
            <button key={p.type} type="button" className="chip" aria-pressed={planType === p.type} onClick={() => { setPlanType(p.type); setPick(0); }}>{p.name}</button>
          ))}
        </div>
        <Tiers plan={plan} currency={currency} pick={pick} onPick={setPick} />
        <dl className="num" style={{ margin: 0, display: "flex", flexDirection: "column", gap: "8px", fontSize: "15px", borderTop: "1px solid #E6E6E1", paddingTop: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}><dt>{pkgLabel(plan, r)}</dt><dd style={{ margin: 0 }}>{money(r.total, currency)}</dd></div>
          <div style={{ display: "flex", justifyContent: "space-between" }}><dt>מע״מ 18%</dt><dd style={{ margin: 0 }}>{money(vat, currency)}</dd></div>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, color: "#040308" }}><dt>סה״כ</dt><dd style={{ margin: 0 }}>{money(r.total + vat, currency)}</dd></div>
        </dl>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "14px" }}>
          <label className="field">שם מלא<input className="inp" type="text" autoComplete="name" {...bind("fullName")} /></label>
          <label className="field">טלפון נייד<input className="inp" type="tel" dir="ltr" autoComplete="tel" {...bind("phone")} /></label>
          <label className="field">מייל<input className="inp" type="email" dir="ltr" autoComplete="email" {...bind("email")} /></label>
          <label className="field">שם העסק (לא חובה)<input className="inp" type="text" {...bind("businessName")} /></label>
        </div>
        {error && <p role="alert" style={{ fontSize: "14px", color: "#9B2C20", background: "#FDF1EF", padding: "10px 14px", borderRadius: "10px" }}>{error.message}</p>}
        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <button type="button" className="btn-back" onClick={onBack}>› חזרה</button>
          <button type="submit" className="btn btn-p" disabled={busy}>{busy ? "שולחים…" : "שליחת בקשה לחבילה ‹"}</button>
        </div>
      </form>
    </section>
  );
}
