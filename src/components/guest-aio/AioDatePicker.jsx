import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useCalendar, addDays, todayIL } from "@/lib/guestAio";
import { cn } from "@/lib/utils";

const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const HEAD = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const weekStart = (d) => addDays(d, -new Date(`${d}T12:00:00Z`).getUTCDay());

// Two weeks at a time, Sunday first. Which days are open comes from AIO's calendar,
// so Fridays, Saturdays and holidays that AIO closes cannot be picked. A day open only by quote says so.
export default function AioDatePicker({ spaceId, value, onPick, onQuoteDay }) {
  const today = todayIL();
  const first = weekStart(today);
  const [from, setFrom] = useState(() => (value && value > today ? weekStart(value) : first));
  const a = useCalendar(spaceId, from);
  const b = useCalendar(spaceId, addDays(from, 7));
  const days = [...(a.data?.days || []), ...(b.data?.days || [])];
  const loading = a.isLoading || b.isLoading;
  const month = (d) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
  const last = addDays(from, 13);
  const label = month(from) === month(last) ? month(from) : `${month(from)} – ${month(last)}`;
  const quoteDays = days.filter((d) => d.date >= today && !d.open && d.byQuote);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" disabled={from <= first} onClick={() => setFrom(addDays(from, -14) < first ? first : addDays(from, -14))}
          aria-label="שבועיים קודמים" className="flex h-11 w-11 items-center justify-center rounded-xl border border-input disabled:opacity-40"><ChevronRight className="h-5 w-5" /></button>
        <p className="text-base font-bold" aria-live="polite">{label}</p>
        <button type="button" onClick={() => setFrom(addDays(from, 14))} aria-label="שבועיים הבאים"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-input"><ChevronLeft className="h-5 w-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground" aria-hidden="true">
        {HEAD.map((h) => <span key={h}>{h}</span>)}
      </div>
      {loading && !days.length
        ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        : (
          <div className={cn("grid grid-cols-7 gap-1", (a.isFetching || b.isFetching) && "opacity-60")}>
            {days.map((d) => {
              const ok = d.open && d.date >= today;
              const on = d.date === value;
              const name = `${d.dayLabel} ${Number(d.date.slice(8, 10))} ב${MONTHS[Number(d.date.slice(5, 7)) - 1]}${!ok && d.note ? `, ${d.note}` : ""}${!ok ? ", לא ניתן להזמין" : ""}`;
              return (
                <button key={d.date} type="button" disabled={!ok} aria-pressed={on} aria-label={name} onClick={() => onPick(d)}
                  className={cn("flex aspect-square min-h-11 flex-col items-center justify-center rounded-xl border text-base font-bold tabular-nums transition",
                    on ? "border-primary bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2"
                      : ok ? "border-input bg-card hover:border-primary hover:bg-primary/10"
                        : "cursor-not-allowed border-transparent bg-muted/60 text-muted-foreground/60 line-through")}>
                  {Number(d.date.slice(8, 10))}
                  {d.date === today && <span className="text-[10px] font-medium leading-none">היום</span>}
                </button>
              );
            })}
          </div>
        )}
      <p className="text-xs text-muted-foreground">ימים מחוקים סגורים להזמנה: שישי, שבת וחגים.</p>
      {quoteDays.length > 0 && onQuoteDay && (
        <p className="text-sm">אירוע בשישי או בחג? <button type="button" onClick={() => onQuoteDay(quoteDays[0].date)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">בקשת הצעת מחיר</button></p>
      )}
    </div>
  );
}
