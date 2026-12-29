import { useState } from "react";
import { BadgeCheck, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bookingApi } from "@/lib/roomBooking";
import { hasDevice, logoutCustomer } from "@/lib/customerSession";
import { cn } from "@/lib/utils";
import BookingEmailsToggle from "@/components/room-booking/BookingEmailsToggle";

const when = (iso) => new Date(iso).toLocaleString("he-IL", { weekday: "long", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

// The identified tenant in one compact strip: available credits up front, the breakdown and email settings on demand.
export default function AioTenantCard({ tenant: t, onEnd }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const c = t.credits;
  const end = async () => {
    setBusy(true);
    if (hasDevice()) return logoutCustomer();
    try { await bookingApi("aio_end"); await onEnd(); } finally { setBusy(false); }
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-3 md:p-4" aria-label="חיבור ל-AIO וקרדיטים">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><BadgeCheck className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{t.company || "לקוח מזוהה"}{t.office ? ` · משרד ${t.office}` : ""}</p>
          {t.ok && c
            ? <p className="text-xs text-muted-foreground"><span className="text-base font-bold text-foreground tabular-nums">{c.available}</span> קרדיטים זמינים</p>
            : <p className="text-xs text-destructive">הקרדיטים מ-AIO לא נטענו כרגע</p>}
        </div>
        <Button variant="ghost" size="sm" className="h-9 shrink-0 gap-1 px-2" onClick={() => setOpen(!open)} aria-expanded={open}>
          פרטים<ChevronDown className={cn("transition-transform", open && "rotate-180")} />
        </Button>
      </div>
      {open && (
        <div className="mt-3 space-y-3 border-t border-border pt-3 animate-in fade-in slide-in-from-top-1 duration-200">
          {t.ok && c && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-accent p-2"><p className="text-xs text-muted-foreground">זמינים</p><p className="text-lg font-bold tabular-nums">{c.available}</p></div>
              <div className="rounded-xl bg-muted p-2"><p className="text-xs text-muted-foreground">חודשית</p><p className="text-lg font-bold tabular-nums">{c.monthly_left}<span className="text-xs font-normal text-muted-foreground"> / {c.monthly}</span></p></div>
              <div className="rounded-xl bg-muted p-2"><p className="text-xs text-muted-foreground">מחבילות</p><p className="text-lg font-bold tabular-nums">{c.package_left}</p></div>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">ההזדהות פעילה עד {when(t.expires_at)}. היתרה מגיעה מ-AIO.</p>
            <Button variant="outline" size="sm" className="h-9 shrink-0" disabled={busy} onClick={end}>{busy ? "מתנתק…" : "יציאה"}</Button>
          </div>
          <BookingEmailsToggle embedded />
        </div>
      )}
    </section>
  );
}