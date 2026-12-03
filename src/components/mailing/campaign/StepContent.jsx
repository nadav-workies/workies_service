import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Panel } from "@/components/mailing-mockup/shared";
import { LINKS } from "@/lib/mailingFlow";
import MailingPreview from "./MailingPreview";

function Field({ label, children }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}

export default function StepContent({ m, set }) {
  const text = (k, max) => <Input value={m[k] || ""} maxLength={max} onChange={(e) => set({ [k]: e.target.value })} />;
  return <div className="grid gap-4 lg:grid-cols-2">
    <Panel title="תוכן הדיוור" className="self-start">
      <div className="space-y-3">
        <Field label="כותרת">{text("headline", 120)}</Field>
        <Field label="כותרת משנה">{text("subheadline", 200)}</Field>
        <Field label="טקסט הדיוור"><Textarea rows={5} maxLength={1500} value={m.body || ""} onChange={(e) => set({ body: e.target.value })} /></Field>
        <Field label="טקסט הכפתור">{text("cta_label", 40)}</Field>
        <Field label="קישור הכפתור">
          <Input dir="ltr" value={m.cta_url || ""} maxLength={300} onChange={(e) => set({ cta_url: e.target.value })} />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {LINKS.map((l) => <button key={l.url} type="button" onClick={() => set({ cta_url: l.url })} className="rounded-full border bg-muted/50 px-3 py-1 text-xs hover:bg-muted">{l.label}</button>)}
          </div>
        </Field>
        {m.style === "event" && <div className="grid gap-3 sm:grid-cols-2">
          <Field label="תאריך האירוע">{text("event_date", 60)}</Field>
          <Field label="שעות">{text("event_time", 60)}</Field>
          <div className="sm:col-span-2"><Field label="מיקום">{text("event_location", 200)}</Field></div>
        </div>}
        <p className="text-xs text-muted-foreground">שם הנמען ולינק ההסרה מרשימת התפוצה נוספים אוטומטית. עריכת הדיוור לא משנה את עמוד הנחיתה.</p>
      </div>
    </Panel>
    <div className="space-y-2">
      <p className="text-sm font-semibold">תצוגה מקדימה</p>
      <MailingPreview m={m} />
    </div>
  </div>;
}