import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioSlots from "@/components/guest-aio/AioSlots";
import { useCalendar, addDays, todayIL, shortDate, freeEnd, toMin } from "@/lib/guestAio";
import { cn } from "@/lib/utils";

// A week of the space's availability. Hourly spaces pick hours inside a day, full-day spaces pick the day itself.
export default function AioCalendar({ space, sel, onSel, texts, onQuote }) {
  const today = todayIL();
  const byDay = space.soldBy === "day";
  const [from, setFrom] = useState(sel.date || today);
  const [quoteDate, setQuoteDate] = useState(null);
  const cal = useCalendar(space.spaceId, from);
  const days = cal.data?.days || [];
  const day = !quoteDate && days.find((d) => d.date === sel.date);
  const canPick = (d) => d.date >= today && (d.open ? !byDay || !d.busy?.length : d.byQuote);

  const pick = (d) => {
    if (!d.open) return setQuoteDate(d.date);
    setQuoteDate(null);
    const fits = !byDay && sel.start && freeEnd(d, toMin(sel.start)) >= toMin(sel.end);
    onSel(fits ? { ...sel, date: d.date } : { date: d.date, start: "", end: "" });
  };

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold">{byDay ? "בחירת יום" : "בחירת מועד"}</h2>
      {texts.availabilityHint && <p className="text-sm text-muted-foreground">{texts.availabilityHint}</p>}
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" disabled={from <= today} onClick={() => setFrom(addDays(from, -7) < today ? today : addDays(from, -7))} className="h-11 rounded-xl"><ChevronRight />שבוע קודם</Button>
        <Button type="button" variant="outline" onClick={() => setFrom(addDays(from, 7))} className="h-11 rounded-xl">שבוע הבא<ChevronLeft /></Button>
      </div>
      {cal.isLoading && <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
      {cal.error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{cal.error.message}</p>}
      {days.length > 0 && (
        <div className={cn("grid grid-cols-7 gap-1 transition-opacity", cal.isFetching && "opacity-60")}>
          {days.map((d) => {
            const on = quoteDate ? d.date === quoteDate : d.date === sel.date;
            return (
              <button key={d.date} type="button" disabled={!canPick(d)} aria-pressed={on} onClick={() => pick(d)}
                className={cn("flex h-14 min-w-0 flex-col items-center justify-center rounded-xl border text-[11px] font-medium transition",
                  on ? "border-foreground bg-foreground text-background" : "border-input bg-card hover:bg-accent",
                  "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground")}>
                <span>{d.dayLabel}</span>
                <span dir="ltr" className="text-xs font-semibold tabular-nums">{shortDate(d.date)}</span>
              </button>
            );
          })}
        </div>
      )}
      {quoteDate && <Button type="button" variant="outline" onClick={() => onQuote(quoteDate)} className="h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-8">בקשת הצעת מחיר לתאריך הזה</Button>}
      {day && !byDay && <AioSlots day={day} space={space} sel={sel} onSel={onSel} />}
    </section>
  );
}