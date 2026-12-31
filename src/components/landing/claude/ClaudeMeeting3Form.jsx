import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { getLeadSid } from "@/lib/ctmSid";
import CallboxSidField from "@/components/landing/CallboxSidField";
import { completeLandingLead } from "@/lib/landingTracking";
import { saveToken, saveWaitlist } from "@/lib/claudeEvent";
import { CAMPAIGN } from "@/lib/claudeMeeting3";

const FIELDS = [
  ["name", "שם מלא", v => v.length > 1, "חסר שם", { autoComplete: "name", maxLength: 100 }],
  ["phone", "טלפון נייד", v => /^05\d{8}$/.test(v.replace(/[\s-]/g, "")), "מספר נייד לא תקין", { type: "tel", inputMode: "tel", autoComplete: "tel", dir: "ltr", maxLength: 30 }],
  ["email", "אימייל", v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "אימייל לא תקין", { type: "email", autoComplete: "email", dir: "ltr", maxLength: 150 }],
];

export default function ClaudeMeeting3Form({ full }) {
  const [bad, setBad] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(FIELDS.map(([k]) => [k, form.elements[k].value.trim()]));
    const issues = Object.fromEntries(FIELDS.filter(([k, , ok]) => !ok(data[k])).map(([k, , , text]) => [k, text]));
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
    {full && <p className="full" role="status"><b>25 המקומות נתפסו.</b> אפשר להירשם לרשימת ההמתנה. אם יתפנה מקום, נתקשר.</p>}
    {FIELDS.map(([name, label, , , props]) => <label key={name}>{label}<input name={name} required disabled={busy} className={bad[name] ? "bad" : ""} aria-invalid={!!bad[name]} {...props} />{bad[name] && <em>{bad[name]}</em>}</label>)}
    <label className="c"><input type="checkbox" name="consent" disabled={busy} /><span>מאשר/ת לקבל מ־Workies עדכונים ודיוור. אפשר להסיר בכל עת{bad.consent && <><br /><em>{bad.consent}</em></>}</span></label>
    {error && <p className="err" role="alert">{error}</p>}
    <button className="btn" type="submit" disabled={busy}>{busy ? "שולחים…" : full ? "הצטרפות לרשימת ההמתנה" : "שמרו לי מקום"}</button>
    <p className="fn">{full ? "אישור כניסה לרשימת ההמתנה יישלח למייל" : "אישור הרשמה יישלח למייל"}</p>
  </form>;
}
