import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { getLeadSid } from "@/lib/ctmSid";
import CallboxSidField from "@/components/landing/CallboxSidField";
import { completeLandingLead } from "@/lib/landingTracking";
import { seatsText } from "@/hooks/useSeats";
import { CAMPAIGN, saveSlot, saveToken, saveWaitlist } from "@/lib/claudeEvent";

const RULES = {
  name: [v => v.length > 1, "חסר שם"],
  phone: [v => /^05\d{8}$/.test(v.replace(/[\s-]/g, "")), "מספר נייד לא תקין"],
  email: [v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "אימייל לא תקין"],
};
const FIELDS = [["name", "שם מלא", { autoComplete: "name", maxLength: 100 }], ["phone", "טלפון נייד", { type: "tel", inputMode: "tel", autoComplete: "tel", dir: "ltr", maxLength: 30 }], ["email", "אימייל", { type: "email", autoComplete: "email", dir: "ltr", maxLength: 150 }]];

export default function ClaudeMarketingForm({ seats }) {
  const { full, slot } = seats;
  const [bad, setBad] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(Object.keys(RULES).map(k => [k, form.elements[k].value.trim()]));
    const issues = Object.fromEntries(Object.entries(RULES).filter(([k, [ok]]) => !ok(data[k])).map(([k, [, text]]) => [k, text]));
    if (!form.elements.consent.checked) issues.consent = "צריך לאשר דיוור כדי להירשם";
    setBad(issues); setError("");
    const first = Object.keys(issues)[0];
    if (first) { form.elements[first].focus(); return; }
    setBusy(true);
    try {
      const res = await base44.functions.invoke("submitCampaignLead", { campaign: CAMPAIGN, ...data, slot, marketing_consent: true, sid: getLeadSid() });
      if (!res.data?.success) throw new Error("Lead not saved");
      saveToken(res.data.token);
      saveWaitlist(res.data.waitlisted);
      saveSlot(res.data.slot);
      completeLandingLead(CAMPAIGN);
    } catch (err) {
      const reply = err?.response?.data;
      // The date filled up while the form was being filled: show the new date and let them confirm it.
      if (reply?.slot !== undefined) { await seats.reload(); setError("המועד של 23.12 התמלא בינתיים, ונפתח מועד נוסף: שני 28.12 ב־17:00. לחצו שוב על הרשמה כדי להירשם אליו."); }
      else setError(reply?.error || "ההרשמה לא נשלחה. נסו שוב בעוד רגע.");
      setBusy(false);
    }
  }

  return <form onSubmit={submit} noValidate>
    <CallboxSidField />
    {full && <p className="full" role="status">{slot ? <><b>המקומות בשני המועדים נתפסו.</b> אפשר להירשם לרשימת ההמתנה. נעדכן אתכם אם יתפנה מקום, וכשתיפתח ההרשמה למפגש הבא.</> : <><b>25 המקומות נתפסו.</b> אפשר להירשם לרשימת ההמתנה. נעדכן אתכם אם יתפנה מקום או ייפתח מועד נוסף.</>}</p>}
    {FIELDS.map(([name, label, props]) => <label key={name}>{label}<input name={name} required disabled={busy} className={bad[name] ? "bad" : ""} aria-invalid={!!bad[name]} {...props} />{bad[name] && <em>{bad[name]}</em>}</label>)}
    <label className="c"><input type="checkbox" name="consent" disabled={busy} /><span>מאשר/ת לקבל מ־Workies עדכונים ודיוור. אפשר להסיר בכל עת{bad.consent && <><br /><em>{bad.consent}</em></>}</span></label>
    {error && <p className="err" role="alert">{error}</p>}
    <button className="btn" type="submit" disabled={busy}><span className="ct">{busy ? "שולחים…" : full ? "הצטרפות לרשימת ההמתנה" : "הרשמה"}{!busy && !full && seatsText(seats) && <small>{seatsText(seats)}</small>}</span></button>
    <p className="fn">{full ? "אישור כניסה לרשימת ההמתנה יישלח למייל" : "אישור הרשמה וקישור להתקנת Claude יישלחו למייל"}</p>
  </form>;
}
