import { useRef, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioField from "@/components/guest-aio/AioField";
import AioQuoteDates from "@/components/guest-aio/AioQuoteDates";
import { workies, errorOf, useSpace, quoteBody } from "@/lib/guestAio";
import { cn } from "@/lib/utils";

const FIELDS = ["firstName", "phone", "email", "businessName", "dates", "hours", "participants", "eventType", "budget", "seating", "catering", "notes", "type"];
const ltr = { dir: "ltr", style: { textAlign: "right" } };
const back = "mb-3 flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground";

// A quote request. The space, the date and the people that were already chosen arrive filled in.
export default function AioQuoteForm({ target, types, onBack }) {
  const info = useSpace(target.space?.spaceId);
  const seats = (info.data?.space || target.space)?.seating || [];
  const [form, setForm] = useState({
    fullName: "", phone: "", email: "", businessName: "", dates: target.date ? [target.date] : [], hours: "",
    participants: target.people || "", eventType: "", budget: "", seating: "", catering: null, notes: "", type: target.type || "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  // One request at a time, and the same click id for a resend of the same form, so a double press sends one request.
  const sending = useRef(false);
  const attempt = useRef({});
  const at = (field) => (error?.field === field ? error.message : null);
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), error: at(key) });

  const send = async (e) => {
    e.preventDefault();
    if (sending.current) return;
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
    setError({ ...problem, field: FIELDS.includes(field) ? field : null });
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <p role="status" className="whitespace-pre-line text-lg font-semibold">{done.message}</p>
        <Button variant="outline" onClick={onBack} className="mt-4 h-12 rounded-xl px-8 text-base font-semibold">חזרה</Button>
      </div>
    );
  }
  return (
    <form onSubmit={send} className="mx-auto max-w-2xl">
      <button type="button" onClick={onBack} className={back}><ArrowRight className="h-4 w-4" />חזרה</button>
      <h1 className="text-2xl font-extrabold tracking-tight md:text-4xl">בקשת הצעת מחיר</h1>
      {target.space && <p className="mt-1 text-muted-foreground">{target.space.name}</p>}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <AioField label="שם מלא" required autoComplete="name" {...bind("fullName")} error={at("firstName")} />
        <AioField label="טלפון" required type="tel" inputMode="tel" autoComplete="tel" {...ltr} {...bind("phone")} />
        <AioField label="מייל" type="email" autoComplete="email" {...ltr} {...bind("email")} />
        <AioField label="שם העסק" autoComplete="organization" {...bind("businessName")} />
        {!target.space && (
          <AioField as="select" label="סוג החדר או המשרד" className="sm:col-span-2" {...bind("type")}>
            <option value="">בחרו סוג</option>
            {types.map((t) => <option key={t.type} value={t.type}>{t.typeLabel}</option>)}
          </AioField>
        )}
        <div className="sm:col-span-2"><AioQuoteDates dates={form.dates} onChange={(dates) => setForm({ ...form, dates })} error={at("dates")} /></div>
        <AioField label="שעות" placeholder="למשל 09:00 עד 14:00" {...bind("hours")} />
        <AioField label="משתתפים" type="number" inputMode="numeric" min={1} {...bind("participants")} />
        <AioField label="סוג האירוע" {...bind("eventType")} />
        <AioField label="תקציב" {...bind("budget")} />
        {seats.length > 0 ? (
          <AioField as="select" label="סידור ישיבה" {...bind("seating")}>
            <option value="">בחרו סידור</option>
            {seats.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </AioField>
        ) : <AioField label="סידור ישיבה" {...bind("seating")} />}
        <fieldset className="space-y-1">
          <legend className="text-xs font-medium text-muted-foreground">כיבוד</legend>
          <div className="grid grid-cols-2 gap-2">
            {[[true, "כן"], [false, "לא"]].map(([value, label]) => (
              <button key={label} type="button" aria-pressed={form.catering === value} onClick={() => setForm({ ...form, catering: value })}
                className={cn("h-11 rounded-xl border text-sm font-semibold transition", form.catering === value ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-accent")}>
                {label}
              </button>
            ))}
          </div>
          {at("catering") && <p role="alert" className="text-xs text-destructive">{at("catering")}</p>}
        </fieldset>
        <AioField as="textarea" label="הערות" maxLength={1000} className="sm:col-span-2" {...bind("notes")} />
      </div>
      {error && !error.field && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error.message}</p>}
      <Button type="submit" disabled={busy} className="mt-5 h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-10">
        {busy ? <><Loader2 className="animate-spin" />שולחים…</> : "שליחת הבקשה"}
      </Button>
    </form>
  );
}