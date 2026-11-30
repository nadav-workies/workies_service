import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { longDayLabel } from "@/lib/roomBooking";
import { ADMIN_STATUS, SOURCE, adminStatus, paymentSummary, stamp } from "@/lib/bookingAdmin";
import BookingActions from "@/components/room-booking/manage/BookingActions";
import BookingDetails from "@/components/room-booking/manage/BookingDetails";

const LABEL = "text-xs text-muted-foreground";

export default function BookingCard({ b, today, onAction }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const key = adminStatus(b, today);
  const st = ADMIN_STATUS[key] || ADMIN_STATUS.cancelled;
  const pay = paymentSummary(b);
  const act = async (action, payload, message) => {
    setBusy(true);
    const ok = await onAction(action, { id: b.id, ...payload }, message);
    setBusy(false);
    return ok;
  };

  return (
    <article className="relative rounded-2xl bg-card border border-border overflow-hidden transition-shadow hover:shadow-sm">
      <span aria-hidden="true" className={cn("absolute inset-y-0 right-0 w-1.5", st.bar)} />
      <div className="p-4 pr-6 grid gap-4 md:grid-cols-3">
        <div className="min-w-0 space-y-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-bold tabular-nums">{b.booking_number}</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", st.tag)}>{st.label}</span>
          </p>
          <p className="font-bold truncate">{b.account_name || b.user_name || "הזמנת צוות"}</p>
          <p className="text-sm text-muted-foreground truncate">{[b.account_name && b.user_name, b.user_email].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="min-w-0 space-y-1">
          <p className={LABEL}>חלל</p>
          <p className="font-bold truncate">{b.space_name}</p>
          <p className="text-sm tabular-nums">{longDayLabel(b.date)} · {b.unit === "day" ? "יום שלם" : `${b.start}–${b.end}`}</p>
        </div>
        <div className="min-w-0 space-y-1">
          <p className={LABEL}>סכום</p>
          <p className="font-bold tabular-nums">{pay.main}</p>
          <p className="text-sm text-muted-foreground">{pay.sub}</p>
        </div>
      </div>
      <div className="px-4 pr-6 pb-4 flex flex-wrap items-end justify-between gap-3">
        <BookingActions b={b} statusKey={key} busy={busy} act={act} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <p className="text-muted-foreground">{SOURCE[b.source] || SOURCE.portal} · עודכן {stamp(b.updated_date)}</p>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 inline-flex items-center gap-1 font-medium underline underline-offset-4">
            פרטים ויומן פעילות<ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
          </button>
        </div>
      </div>
      {open && <BookingDetails b={b} statusKey={key} />}
    </article>
  );
}