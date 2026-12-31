import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioWeekGrid from "@/components/guest-aio/AioWeekGrid";
import { useCalendar, addDays, todayIL, shortDate, freeEnd, minLength, toMin, toTime } from "@/lib/guestAio";
import { cn } from "@/lib/utils";

// A week of the space's availability. Hourly spaces mark hours on a week grid (click or drag),
// full-day spaces pick the day itself.
export default function AioCalendar({ space, sel, onSel, texts, onQuote }) {
  const today = todayIL();
  const byDay = space.soldBy === "day";
  const [from, setFrom] = useState(sel.date || today);
  const [quoteDate, setQuoteDate] = useState(null);
  const cal = useCalendar(space.spaceId, from);
  const days = cal.data?.days || [];
  const day = days.find((d) => d.date === sel.date);
  const canPick = (d) => d.date >= today && (d.open ? !d.busy?.length : d.byQuote);
  const quoteDays = days.filter((d) => d.date >= today && !d.open && d.byQuote);
  const min = minLength(space);
  const ends = [];
  if (!byDay && day && sel.start) for (let m = toMin(sel.start) + min; m <= freeEnd(day, toMin(sel.start)); m += 30) ends.push(m);

  const pickDay = (d) => {
    if (!d.open) return setQuoteDate(d.date);
    setQuoteDate(null);
    onSel({ date: d.date, start: "", end: "" });
  };

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-bold">{byDay ? "בחירת יום" : "בחירת מועד"}</h2>
      <p className="text-sm text-muted-foreground">
        {byDay ? texts.availabilityHint : "לחצו על שעת ההתחלה וגררו עד שעת הסיום. אפשר גם ללחוץ על שעה, ואחר כך על שעה מאוחרת יותר באותו יום כדי להאריך."}
      </p>
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" disabled={from <= today} onClick={() => setFrom(addDays(from, -7) < today ? today : addDays(from, -7))} className="h-11 rounded-xl"><ChevronRight />שבוע קודם</Button>
        <Button type="button" variant="outline" onClick={() => setFrom(addDays(from, 7))} className="h-11 rounded-xl">שבוע הבא<ChevronLeft /></Button>
      </div>
      {cal.isLoading && <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
      {cal.error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{cal.error.message}</p>}

      {days.length > 0 && !byDay && (
        <div className={cn("transition-opacity", cal.isFetching && "opacity-60")}>
          <AioWeekGrid days={days} space={space} sel={sel} onSel={onSel} />
        </div>
      )}
      {days.length > 0 && byDay && (
        <div className={cn("grid grid-cols-7 gap-1 transition-opacity", cal.isFetching && "opacity-60")}>
          {days.map((d) => {
            const on = quoteDate ? d.date === quoteDate : d.date === sel.date;
            return (
              <button key={d.date} type="button" disabled={!canPick(d)} aria-pressed={on} onClick={() => pickDay(d)}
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

      {!byDay && day && sel.start && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="block space-y-1 text-xs font-medium text-muted-foreground">עד שעה
            <select value={sel.end} onChange={(e) => onSel({ ...sel, end: e.target.value })} className="h-11 w-36 rounded-xl border border-input bg-background px-3 text-base text-foreground">
              {ends.map((m) => <option key={m}>{toTime(m)}</option>)}
            </select>
          </label>
          {space.minimumMinutes > 30 && <p className="pb-3 text-xs text-muted-foreground">מינימום הזמנה: {space.minimumMinutes} דקות</p>}
        </div>
      )}
      {byDay && quoteDate && <Button type="button" variant="outline" onClick={() => onQuote(quoteDate)} className="h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-8">בקשת הצעת מחיר לתאריך הזה</Button>}
      {!byDay && quoteDays.length > 0 && (
        <p className="text-sm">אירוע בשישי או בחג? <button type="button" onClick={() => onQuote(quoteDays[0].date)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">בקשת הצעת מחיר</button></p>
      )}
    </section>
  );
}
