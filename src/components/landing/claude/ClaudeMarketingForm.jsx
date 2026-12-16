import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { getLeadSid } from "@/lib/ctmSid";
import CallboxSidField from "@/components/landing/CallboxSidField";
import { completeLandingLead } from "@/lib/landingTracking";
import { CAMPAIGN, saveToken, saveWaitlist } from "@/lib/claudeEvent";

const RULES = {
  name: [v => v.length > 1, "חסר שם"],
  phone: [v => /^05\d{8}$/.test(v.replace(/[\s-]/g, "")), "מספר נייד לא תקין"],
  email: [v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "אימייל לא תקין"],
};
const FIELDS = [["name", "שם מלא", { autoComplete: "name", maxLength: 100 }], ["phone", "טלפון נייד", { type: "tel", inputMode: "tel", autoComplete: "tel", dir: "ltr", maxLength: 30 }], ["email", "אימייל", { type: "email", autoComplete: "email", dir: "ltr", maxLength: 150 }]];

export default function ClaudeMarketingForm() {
  const [bad, setBad] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [full, setFull] = useState(false);
  useEffect(() => { base44.functions.invoke("eventRsvp", { action: "status", campaign: CAMPAIGN }).then(({ data }) => setFull(!!data.full)).catch(() => {}); }, []);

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
      const res = await base44.functions.invoke("submitCampaignLead", { campaign: CAMPAIGN, ...data, marketing_consent: true, sid: getLeadSid() });
      if (!res.data?.success) throw new Error("Lead not saved");
      saveToken(res.data.token);
      saveWaitlist(res.data.waitlisted);
      completeLandingLead(CAMPAIGN);
    } catch (err) {
      setError(err?.response?.data?.error || "ההרשמה לא נשלחה. נסו שוב בעוד רגע.");
      setBusy(false);
    }
  }

  return <form onSubmit={submit} noValidate>
    <CallboxSidField />
    {full && <p className="full" role="status"><b>25 המקומות נתפסו.</b> אפשר להצטרף לרשימת ההמתנה, ונחזור אליכם אם יתפנה מקום.</p>}
    {FIELDS.map(([name, label, props]) => <label key={name}>{label}<input name={name} required disabled={busy} className={bad[name] ? "bad" : ""} aria-invalid={!!bad[name]} {...props} />{bad[name] && <em>{bad[name]}</em>}</label>)}
    <label className="c"><input type="checkbox" name="consent" disabled={busy} /><span>מאשר/ת לקבל מ־Workies עדכונים ודיוור. אפשר להסיר בכל עת{bad.consent && <><br /><em>{bad.consent}</em></>}</span></label>
    {error && <p className="err" role="alert">{error}</p>}
    <button className="btn" type="submit" disabled={busy}>{busy ? "שולחים…" : full ? "הצטרפות לרשימת ההמתנה" : "הרשמה"}</button>
    <p className="fn">{full ? "אישור כניסה לרשימת ההמתנה יישלח למייל" : "אישור הרשמה וקישור להתקנת Claude יישלחו למייל"}</p>
  </form>;
}
