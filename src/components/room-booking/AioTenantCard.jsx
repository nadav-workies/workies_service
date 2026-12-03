import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bookingApi } from "@/lib/roomBooking";

const when = (iso) => new Date(iso).toLocaleString("he-IL", { weekday: "long", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

// The identified tenant: who is connected, until when, and the credit balance as AIO reports it.
export default function AioTenantCard({ tenant: t, onEnd }) {
  const [busy, setBusy] = useState(false);
  const c = t.credits;
  const pct = c?.monthly ? Math.min(100, Math.round(((c.monthly - c.monthly_left) / c.monthly) * 100)) : 0;
  const end = async () => {
    setBusy(true);
    try { await bookingApi("aio_end"); await onEnd(); } finally { setBusy(false); }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-4 md:p-5 space-y-3" aria-label="חיבור ל-AIO וקרדיטים">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><BadgeCheck className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h2 className="font-bold truncate">{t.company || "לקוח מזוהה"}{t.office ? ` · משרד ${t.office}` : ""}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">ההזדהות פעילה עד {when(t.expires_at)}. הזמנות בחדרי הישיבות נכתבות ביומן AIO.</p>
          </div>
        </div>
        <Button variant="outline" className="h-10 shrink-0" disabled={busy} onClick={end}>{busy ? "מתנתק…" : "יציאה"}</Button>
      </div>
      {!t.ok || !c ? (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">ההזמנות והקרדיטים מ-AIO לא נטענו כרגע. הנתונים יוצגו כשהחיבור יחזור.</p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-accent p-3">
            <p className="text-xs text-muted-foreground">זמינים להזמנה</p>
            <p className="text-2xl font-bold tabular-nums mt-0.5">{c.available}</p>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-xs text-muted-foreground">חודשיים</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">{c.monthly_left} <span className="text-sm font-medium text-muted-foreground">מתוך {c.monthly}</span></p>
            <div className="h-1.5 rounded-full bg-border mt-2 overflow-hidden"><div className="h-full bg-blue-600" style={{ width: `${pct}%` }} /></div>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-xs text-muted-foreground">מחבילות</p>
            <p className="text-xl font-bold tabular-nums mt-0.5">{c.package_left}</p>
          </div>
        </div>
      )}
      {t.ok && c && <p className="text-xs text-muted-foreground">היתרה מגיעה מ-AIO ומתעדכנת אחרי כל הזמנה, שינוי או ביטול.</p>}
    </section>
  );
}