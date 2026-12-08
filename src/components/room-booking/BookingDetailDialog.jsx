import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AIO_RETRY, AIO_STALE, STATUS, PAYMENT, bookingApi, longDayLabel, creditsLabel, cutoffLabel, timeRange } from "@/lib/roomBooking";

const UNIT_MIN = { minutes: 1, hours: 60, days: 1440 };
const stamp = (date, time) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), +time.slice(0, 2), +time.slice(3));

export default function BookingDetailDialog({ booking: b, data, onClose, onEdit, onChanged, onStale }) {
  const { rules, me } = data;
  const staff = me.kind === "staff";
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const unclear = useRef(false);
  const left = (stamp(b.date, b.start) - stamp(data.today, data.now)) / 60000;
  // A booking that lives in AIO follows AIO's own deadline; without one, only the staff can change it.
  const until = b.can_change_until ? new Date(b.can_change_until) : null;
  const locked = b.aio ? !until || until <= new Date() : !staff && left < rules.edit_cutoff_value * (UNIT_MIN[rules.edit_cutoff_unit] || 60);
  const untilText = until && until.toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
  const policy = !b.aio
    ? (locked ? `אי אפשר לשנות או לבטל פחות מ-${cutoffLabel(rules)} לפני תחילת הפגישה. לשינוי, פנו לצוות.` : `אפשר לשנות או לבטל עד ${cutoffLabel(rules)} לפני תחילת הפגישה.`)
    : !until ? "לשינוי או לביטול של ההזמנה הזו, פנו לצוות השירות."
      : locked ? `המועד האחרון לשינוי או ביטול בפורטל היה ${untilText}. לשינוי, פנו לצוות. הקרדיטים לא חוזרים.`
        : `אפשר לשנות או לבטל בפורטל עד ${untilText}. אחרי המועד הזה פונים לצוות, והקרדיטים לא חוזרים.`;

  const cancel = async (scope) => {
    setSaving(true);
    setError("");
    try { onChanged(await bookingApi("cancel", { id: b.id, scope, ...(unclear.current ? { retry: true } : {}) })); }
    catch (err) {
      // No clear answer from AIO: the next press repeats the cancel, and only then a 404 means it was already done.
      unclear.current = !err.code || AIO_RETRY.includes(err.code);
      setError(unclear.current ? `${err.message} לא בטוח שהביטול נקלט. אפשר ללחוץ שוב, ובינתיים כדאי לרענן את הרשימה.` : err.message);
      setSaving(false);
      if (AIO_STALE.includes(err.code)) onStale?.();
    }
  };
  const rows = [
    ["תאריך", longDayLabel(b.date)],
    ["שעות", b.unit === "day" ? "יום שלם" : timeRange(b.start, b.end)],
    (!b.aio || b.title) && ["נושא", b.title || "—"],
    b.series_id && ["סדרה", `שבועית · מופע ${b.series_index} מתוך ${b.series_count}`],
    ["תשלום", b.credits ? creditsLabel(b.credits) : PAYMENT[b.payment_method]],
    staff && !b.aio && ["לקוח", b.account_name || "—"],
    staff && !b.aio && ["הוזמן על ידי", b.user_name || "—"],
    b.aio && ["יומן", "AIO"],
    ["מספר הזמנה", b.booking_number],
    b.notes && ["הערות", b.notes],
  ].filter(Boolean);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="booking-theme max-w-md" dir="rtl">
        <DialogHeader className="text-start">
          <DialogTitle>{b.space_name}</DialogTitle>
          <DialogDescription>{STATUS[b.status]?.label}</DialogDescription>
        </DialogHeader>
        <dl className="text-sm divide-y divide-border">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium text-end">{v}</dd></div>)}
        </dl>
        <p className="text-sm rounded-xl bg-accent p-3">
          {policy}
        </p>
        {error && <p className="text-sm text-destructive font-medium" role="alert">{error}</p>}
        {confirming ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">{b.aio ? "לבטל את ההזמנה? הקרדיטים שיוחזרו יוצגו אחרי הביטול, לפי מדיניות הביטול." : b.credits ? `לבטל את ההזמנה? ${creditsLabel(b.credits)} יחזרו ליתרה.` : "לבטל את ההזמנה?"}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="destructive" className="h-11" disabled={saving} onClick={() => cancel("one")}>{b.series_id ? "ביטול המופע הזה" : "ביטול ההזמנה"}</Button>
              {b.series_id && <Button variant="outline" className="h-11" disabled={saving} onClick={() => cancel("following")}>ביטול זה וכל הבאים</Button>}
              <Button variant="ghost" className="h-11" disabled={saving} onClick={() => setConfirming(false)}>חזרה</Button>
            </div>
          </div>
        ) : b.aio && !until ? null : (
          <div className="flex gap-2">
            <Button className="h-11 flex-1" disabled={locked || !data.spaces.some((s) => s.id === b.space_id)} onClick={() => onEdit(b)}>עריכה</Button>
            <Button variant="outline" className="h-11 flex-1" disabled={locked} onClick={() => setConfirming(true)}>ביטול הזמנה</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}