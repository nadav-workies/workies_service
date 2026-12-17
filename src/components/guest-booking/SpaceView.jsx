import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Loader2, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import SpaceInfo from "@/components/guest-booking/SpaceInfo";
import DayStrip from "@/components/guest-booking/DayStrip";
import SlotPicker from "@/components/guest-booking/SlotPicker";
import TimeFields from "@/components/guest-booking/TimeFields";
import SelectionBar from "@/components/guest-booking/SelectionBar";
import { guestApi, money, niceDate, tMin, tStr, shiftDate, weekdayOf, nowTimeIL, rangeOpen } from "@/lib/guestBooking";

export default function SpaceView({ space, spaces, config, when, onSwitch, onBack, onContinue }) {
  const { today, closed_weekdays: closed = [] } = config;
  const firstOpen = Array.from({ length: 14 }, (_, i) => shiftDate(today, i)).find((d) => !closed.includes(weekdayOf(d))) || today;
  const [date, setDate] = useState(when.date >= today ? when.date : firstOpen);
  const [sel, setSel] = useState(when.date ? { start: when.start, minutes: when.minutes } : null);
  const [people, setPeople] = useState(Math.min(Math.max(1, Number(when.people) || 1), space.capacity || 500));
  const avail = useQuery({ queryKey: ["guest-avail", space.id, date], queryFn: () => guestApi("availability", { space_id: space.id, date }) });

  const busy = avail.data?.busy || [];
  const open = tMin(config.hours_from), close = tMin(config.hours_to);
  const earliest = date === today ? Math.floor(tMin(nowTimeIL()) / 30) * 30 + 30 : 0;
  const daily = space.pricing_model === "daily";
  // Quote-only spaces: the customer sees when it is free and picks a day; the hours are agreed in the quote.
  const quoteOnly = space.requires_quote;
  const from = Math.max(open, earliest);
  const choice = !avail.data || avail.data.closed ? null
    : quoteOnly ? (from < close ? { start: tStr(from), minutes: close - from } : null)
    : daily ? (rangeOpen({ busy, start: open, minutes: close - open, earliest, close }) ? { start: config.hours_from, minutes: close - open } : null)
    : sel && rangeOpen({ busy, start: tMin(sel.start), minutes: sel.minutes, earliest, close }) ? sel : null;
  const quote = useQuery({
    queryKey: ["guest-quote-bar", space.id, date, choice, people], retry: false, enabled: !!choice && !space.requires_quote,
    queryFn: () => guestApi("quote", { space_id: space.id, date, ...choice, people, addons: [] }),
  });
  const current = { date, ...(choice || sel || { start: when.start, minutes: when.minutes }), people };

  return (
    <div className="space-y-6">
      <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4" />כל החללים</button>
      <SpaceInfo space={space} spaces={spaces} onSwitch={(s) => onSwitch(s, current)} />
      <section className="space-y-3">
        <h2 className="text-lg font-bold">באיזה יום?</h2>
        <DayStrip today={today} closed={closed} value={date} onChange={setDate} maxDays={config.max_advance_days || 90} />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{quoteOnly ? "מתי פנוי?" : daily ? `יום מלא · ${config.hours_from}–${config.hours_to}` : "באילו שעות?"}</h2>
        {avail.isLoading ? <Loader2 className="h-6 w-6 animate-spin text-primary" />
          : avail.data?.unverified ? (
            <div role="alert" className="space-y-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              <p>לא ניתן לאמת כרגע את הזמינות של החלל הזה, ולכן אי אפשר לבחור שעות. נסו שוב בעוד כמה דקות.</p>
              <button type="button" className="font-semibold underline" onClick={() => avail.refetch()}>לנסות שוב</button>
            </div>
          )
          : avail.data?.closed ? <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">אין הזמנות ביום הזה. בחרו יום אחר.</p>
          : quoteOnly ? (
            <div className="space-y-3">
              <p className="rounded-xl bg-accent p-3 text-sm text-accent-foreground">זה החלל בהצעת מחיר: בוחרים יום, ואת השעות והצרכים מתאמים איתנו בהצעה.</p>
              <SlotPicker readOnly open={open} close={close} busy={busy} earliest={earliest} sel={null} minMinutes={30} onChange={() => {}} />
            </div>
          )
          : daily ? <p className={cn("rounded-xl p-3 text-sm font-medium", choice ? "bg-emerald-50 text-emerald-800" : "bg-muted text-muted-foreground")}>{choice ? "החלל פנוי לכל היום" : "החלל לא פנוי ביום הזה. בחרו יום אחר."}</p>
          : (
            <div className="space-y-4">
              <TimeFields open={open} close={close} busy={busy} earliest={earliest} sel={sel} minMinutes={space.min_minutes || 60} onChange={setSel} />
              {sel && !choice && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">השעות האלה לא פנויות ביום הזה. בחרו שעות אחרות.</p>}
              <SlotPicker open={open} close={close} busy={busy} earliest={earliest} sel={choice} minMinutes={space.min_minutes || 60} onChange={setSel} />
            </div>
          )}
      </section>
      <section className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">משתתפים</h2>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="פחות" disabled={people <= 1} onClick={() => setPeople(people - 1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card disabled:opacity-40"><Minus className="h-4 w-4" /></button>
          <span className="w-8 text-center text-xl font-bold tabular-nums">{people}</span>
          <button type="button" aria-label="יותר" disabled={people >= (space.capacity || 500)} onClick={() => setPeople(people + 1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card disabled:opacity-40"><Plus className="h-4 w-4" /></button>
        </div>
      </section>
      <SelectionBar
        title={!choice ? "עוד לא נבחר מועד" : quoteOnly ? `${niceDate(date)} · שעות לתיאום` : `${niceDate(date)} · ${choice.start}–${tStr(tMin(choice.start) + choice.minutes)}`}
        note={quote.error?.message || (space.requires_quote ? "המחיר יישלח בהצעה" : quote.data ? `${money(quote.data.total_gross)} כולל מע״מ` : choice ? "מחשב מחיר…" : "")}
        cta={space.requires_quote ? "בקשת הצעת מחיר" : "המשך"}
        disabled={!choice || !!quote.error}
        onClick={() => onContinue({ date, ...choice, people })}
      />
    </div>
  );
}