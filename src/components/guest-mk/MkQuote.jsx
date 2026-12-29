import { useRef, useState } from "react";
import { workies, errorOf, useSpace, quoteBody, todayIL } from "@/lib/guestAio";
import { short } from "@/components/guest-mk/mkUtil";

const LABELS = ["מועד ומשתתפים", "פרטי האירוע", "פרטי קשר"];
const STEP_OF = { type: 1, dates: 1, hours: 1, participants: 1, eventType: 2, budget: 2, seating: 2, catering: 2, notes: 2, firstName: 3, phone: 3, email: 3, businessName: 3 };
const EVENTS = ["כנס / הרצאה", "סדנה", "אירוע חברה", "השקה", "ישיבה", "אחר"];
const SEATS = ["תיאטרון", "כיתה", "שולחנות עגולים", "קוקטייל"];
const err = { fontSize: "13px", color: "#9B2C20" };
const okIcon = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#146C3B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);

// Screen 7 of the mockup: a quote request in three short steps. Nothing is booked or charged.
export default function MkQuote({ target, types = [], onBack }) {
  const info = useSpace(target.space?.spaceId);
  const space = info.data?.space || target.space;
  const seats = space?.seating?.length ? space.seating.map((s) => ({ v: s.id, l: s.label })) : SEATS.map((s) => ({ v: s, l: s }));
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    fullName: "", phone: "", email: "", businessName: "", dates: target.date ? [target.date] : [], hours: target.hours || "",
    participants: target.people || "", eventType: "", budget: "", seating: "", catering: null, notes: target.notes || "", type: target.type || "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const sending = useRef(false);
  const attempt = useRef({});
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const at = (f) => (error?.field === f ? error.message : null);

  const send = async () => {
    if (sending.current) return;
    if (!form.fullName.trim() || !form.phone.trim()) return setError({ message: "חסרים שם וטלפון. השלימו אותם כדי לשלוח.", field: !form.fullName.trim() ? "firstName" : "phone" });
    sending.current = true;
    const body = quoteBody(form, target.space);
    const key = JSON.stringify(body);
    if (attempt.current.key !== key) attempt.current = { key, id: crypto.randomUUID() };
    setBusy(true); setError(null);
    const res = await workies("quote", body, attempt.current.id);
    if (res.status !== 0) attempt.current = {};
    sending.current = false;
    setBusy(false);
    if (res.ok) { window.scrollTo({ top: 0 }); return setDone(res.data); }
    const problem = errorOf(res);
    const field = problem.field?.split(".").pop();
    setError({ ...problem, field: STEP_OF[field] ? field : null });
    if (STEP_OF[field]) setStep(STEP_OF[field]);
  };
  const next = () => (step < 3 ? (setStep(step + 1), setError(null)) : send());
  const back = () => (step > 1 ? (setStep(step - 1), setError(null)) : onBack());
  const addDate = (d) => d && !form.dates.includes(d) && form.dates.length < 10 && setForm({ ...form, dates: [...form.dates, d].sort() });

  if (done) {
    return (
      <section style={{ maxWidth: "760px", margin: "0 auto" }}>
        <div className="card" style={{ padding: "32px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
          <span aria-hidden="true" style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#E3F4EA", display: "flex", alignItems: "center", justifyContent: "center" }}>{okIcon}</span>
          <h1 style={{ font: "600 24px 'Rubik', sans-serif", color: "#040308" }}>קיבלנו את הבקשה</h1>
          {done.message && <p role="status" style={{ fontSize: "15px", whiteSpace: "pre-line" }}>{done.message}</p>}
          <p style={{ fontSize: "13px", color: "#6B7280" }}>המועד לא משוריין עד שנאשר אותו איתך.</p>
          <button type="button" className="btn btn-s" onClick={onBack}>חזרה לחיפוש</button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="h-quote" style={{ maxWidth: "760px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <h1 id="h-quote" style={{ font: "600 24px 'Rubik', sans-serif", color: "#040308" }}>בקשת הצעת מחיר{space ? ` · ${space.name}` : ""}</h1>
        <p style={{ fontSize: "15px", color: "#6B7280" }}>{`שלב ${step} מתוך 3 · ${LABELS[step - 1]} · בלי מחיר ובלי תשלום. הצוות חוזר אליך עם זמינות והצעה.`}</p>
      </div>
      <form className="card" onSubmit={(e) => { e.preventDefault(); next(); }} style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
        {step === 1 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
            {space
              ? <label className="field">חדר<input className="inp" type="text" value={space.name} readOnly /></label>
              : (
                <label className="field">סוג החדר
                  <select className="inp" {...bind("type")}>
                    <option value="">בחרו סוג</option>
                    {types.map((t) => <option key={t.type} value={t.type}>{t.typeLabel}</option>)}
                  </select>
                  <span style={err}>{at("type")}</span>
                </label>
              )}
            <div className="field">
              <label htmlFor="q-date">תאריכים (אפשר כמה)</label>
              <input id="q-date" className="inp num" type="date" value="" min={todayIL()} onChange={(e) => addDate(e.target.value)} />
              {form.dates.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {form.dates.map((d) => (
                    <button key={d} type="button" className="chip chip-on num" aria-label={`הסרת ${short(d)}`} onClick={() => setForm({ ...form, dates: form.dates.filter((x) => x !== d) })}>{short(d)} ✕</button>
                  ))}
                </div>
              )}
              <span style={err}>{at("dates")}</span>
            </div>
            <label className="field">שעות<input className="inp num" type="text" placeholder="למשל 09:00–14:00" {...bind("hours")} /><span style={err}>{at("hours")}</span></label>
            <label className="field">משתתפים<input className="inp num" type="number" min="1" inputMode="numeric" {...bind("participants")} /><span style={err}>{at("participants")}</span></label>
          </div>
        )}
        {step === 2 && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
              <label className="field">סוג אירוע
                <select className="inp" {...bind("eventType")}>
                  <option value="">בחרו</option>
                  {EVENTS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </label>
              <label className="field">תקציב משוער<input className="inp num" type="text" placeholder="₪" {...bind("budget")} /></label>
              <label className="field">סידור ישיבה
                <select className="inp" {...bind("seating")}>
                  <option value="">בחרו</option>
                  {seats.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
                </select>
              </label>
              <div className="field"><span>קייטרינג</span>
                <div style={{ display: "flex", gap: "8px" }}>
                  {[[true, "כן"], [false, "לא"]].map(([v, l]) => (
                    <button key={l} type="button" className={form.catering === v ? "chip chip-on" : "chip"} aria-pressed={form.catering === v} onClick={() => setForm({ ...form, catering: v })}>{l}</button>
                  ))}
                </div>
              </div>
            </div>
            <label className="field">בקשות נוספות<textarea className="inp" maxLength={1000} {...bind("notes")} /></label>
          </>
        )}
        {step === 3 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
            <label className="field">שם מלא<input className="inp" type="text" autoComplete="name" {...bind("fullName")} /><span style={err}>{at("firstName")}</span></label>
            <label className="field">חברה<input className="inp" type="text" autoComplete="organization" {...bind("businessName")} /></label>
            <label className="field">טלפון נייד<input className="inp num" type="tel" dir="ltr" inputMode="tel" autoComplete="tel" style={{ textAlign: "right" }} {...bind("phone")} /><span style={err}>{at("phone")}</span></label>
            <label className="field">מייל<input className="inp" type="email" dir="ltr" autoComplete="email" style={{ textAlign: "right" }} {...bind("email")} /><span style={err}>{at("email")}</span></label>
          </div>
        )}
        {error && !error.field && <p role="alert" style={{ fontSize: "14px", color: "#9B2C20", background: "#FDF1EF", padding: "10px 14px", borderRadius: "10px" }}>{error.message}</p>}
        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-s" onClick={back}>› חזרה</button>
          <button type="submit" className="btn btn-p" disabled={busy}>{busy ? "שולחים…" : step < 3 ? "המשך ‹" : "שליחת הבקשה ‹"}</button>
        </div>
      </form>
    </section>
  );
}

