import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { FIELD } from "@/lib/roomBooking";
import { CARD } from "@/lib/bookingAdmin";
import Field from "@/components/room-booking/manage/Field";

const AREA = cn(FIELD, "h-auto py-2 leading-relaxed");

export default function TermsEditor({ doc, current, onClose, onSaved }) {
  const [highlights, setHighlights] = useState(current?.highlights || "");
  const [body, setBody] = useState(current?.body || "");
  const [consent, setConsent] = useState(current?.requires_consent !== false);
  const [saving, setSaving] = useState(false);
  const next = (current?.version || 0) + 1;
  const dirty = highlights !== (current?.highlights || "") || body !== (current?.body || "") || consent !== (current?.requires_consent !== false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    await base44.entities.BookingTerms.create({ doc_type: doc.type, title: doc.title, version: next, highlights: highlights.trim(), body: body.trim(), requires_consent: consent });
    setSaving(false);
    toast({ title: `${doc.title} נשמר כגרסה ${next}` });
    onSaved();
  };

  return (
    <form onSubmit={save} className={cn(CARD, "p-5 space-y-4")}>
      <h2 className="text-lg font-bold">{doc.title} · {current ? `גרסה נוכחית ${current.version}` : "מסמך חדש"}</h2>
      <Field label="עיקרי הדברים (שורה לכל עיקר, מוצגים ליד האישור)" htmlFor="tm-high">
        <textarea id="tm-high" rows={4} maxLength={1500} className={AREA} value={highlights} onChange={(e) => setHighlights(e.target.value)} />
      </Field>
      <Field label="נוסח מלא (״קרא עוד״)" htmlFor="tm-body">
        <textarea id="tm-body" rows={12} required maxLength={20000} className={AREA} value={body} onChange={(e) => setBody(e.target.value)} />
      </Field>
      <label className="flex items-center gap-2 min-h-11 text-sm"><input type="checkbox" className="w-5 h-5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />נדרש אישור של הלקוח למסמך הזה</label>
      <p className="text-sm text-muted-foreground">שמירה יוצרת גרסה חדשה. הגרסאות הקודמות נשמרות, והזמנות קיימות נשארות עם הגרסה שאושרה.</p>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" className="h-11" onClick={onClose}>סגירה</Button>
        <Button type="submit" className="h-11" disabled={saving || !dirty}>שמירה כגרסה {next}</Button>
      </div>
    </form>
  );
}