import { useState } from "react";
import { CalendarDays, Clock, Users, Zap, Loader2, Minus, Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioDatePicker from "@/components/guest-aio/AioDatePicker";
import AioTimeRange from "@/components/guest-aio/AioTimeRange";
import { startsOf, toMin, toTime } from "@/lib/guestAio";
import { cn } from "@/lib/utils";

const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const longDate = (day) => (day ? `יום ${day.dayLabel}, ${Number(day.date.slice(8, 10))} ב${MONTHS[Number(day.date.slice(5, 7)) - 1]}` : "");
const length = (m) => (m === 30 ? "חצי שעה" : m === 60 ? "שעה" : m === 90 ? "שעה וחצי" : m === 120 ? "שעתיים" : m % 60 ? `${Math.floor(m / 60)} שעות וחצי` : `${m / 60} שעות`);
const chip = (on) => cn("flex min-h-11 flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-base font-bold tabular-nums transition",
  on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:border-primary hover:bg-primary/10");
const Problem = ({ error, names }) => (names.includes(error?.field) ? <p role="alert" className="text-sm text-destructive">{error.message}</p> : null);

function Step({ n, title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">{n}</span>{title}
      </h2>
      {children}
    </section>
  );
}

// The search in steps, one question at a time: date, start, end, participants. Nothing is filled in for the customer.
// When all four are chosen they fold into one line at the top, where the date or the hours can be changed on their own.
export default function AioSearchForm({ value, onChange, spaceId, texts, busy, error, onNow, onQuoteDay, onClear }) {
  const [edit, setEdit] = useState(null);
  const [people, setPeople] = useState(value.people || "");
  const day = value.day;
  const step = edit || (!value.date ? "date" : !value.start ? "start" : !value.end ? "end" : !value.go ? "people" : null);

  const pickDay = (d) => {
    const fits = value.start && value.end && startsOf(d, d.date).includes(toMin(value.start)) && toMin(value.end) <= toMin(d.to);
    onChange(fits ? { ...value, date: d.date, day: d } : { ...value, date: d.date, day: d, start: "", end: "" });
    setEdit(fits ? null : edit === "date" ? "start" : null);
  };
  const pickStart = (m) => {
    const t = toTime(m);
    const keep = value.end && toMin(value.end) > m && toMin(value.end) <= toMin(day.to);
    onChange({ ...value, start: t, end: keep && edit !== "start" ? value.end : "" });
    setEdit(edit ? "end" : null);
  };
  const pickEnd = (m) => { onChange({ ...value, end: toTime(m) }); setEdit(null); };
  const confirmPeople = () => { onChange({ ...value, people: String(people), go: true }); setEdit(null); };

  if (!step) {
    return (
      <div className="rounded-2xl border border-border bg-card p-3 shadow-sm md:p-4">
        <div className="grid gap-2 sm:grid-cols-3">
          <button type="button" onClick={() => setEdit("date")} className="flex min-h-12 items-center gap-2 rounded-xl bg-muted px-3 text-right">
            <CalendarDays className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate font-semibold">{longDate(day)}</span><Pencil className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="sr-only">שינוי תאריך</span>
          </button>
          <button type="button" onClick={() => setEdit("start")} className="flex min-h-12 items-center gap-2 rounded-xl bg-muted px-3 text-right">
            <Clock className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate font-semibold"><AioTimeRange start={value.start} end={value.end} /></span><Pencil className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="sr-only">שינוי שעות</span>
          </button>
          <button type="button" onClick={() => setEdit("people")} className="flex min-h-12 items-center gap-2 rounded-xl bg-muted px-3 text-right">
            <Users className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate font-semibold">{value.people} משתתפים</span><Pencil className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="sr-only">שינוי מספר משתתפים</span>
          </button>
        </div>
        <Problem error={error} names={["date", "start", "duration", "participants"]} />
        <button type="button" onClick={() => { setEdit(null); setPeople(""); onClear(); }} className="mt-1 min-h-11 text-sm font-semibold underline underline-offset-4">חיפוש חדש</button>
      </div>
    );
  }

  const starts = day ? startsOf(day, value.date) : [];
  const ends = [];
  if (value.start && day) for (let m = toMin(value.start) + 30; m <= toMin(day.to); m += 30) ends.push(m);

  return (
    <div className="space-y-5 rounded-2xl border border-border bg-card p-4 shadow-sm md:p-5">
      {step !== "date" && day && (
        <button type="button" onClick={() => setEdit("date")} className="flex min-h-11 w-full items-center gap-2 rounded-xl bg-muted px-3 text-right">
          <CalendarDays className="h-5 w-5 text-primary" /><span className="flex-1 font-semibold">{longDate(day)}</span><span className="text-sm underline underline-offset-4">שינוי</span>
        </button>
      )}
      {step === "people" && value.start && value.end && (
        <button type="button" onClick={() => setEdit("start")} className="flex min-h-11 w-full items-center gap-2 rounded-xl bg-muted px-3 text-right">
          <Clock className="h-5 w-5 text-primary" /><span className="flex-1 font-semibold"><AioTimeRange start={value.start} end={value.end} /></span><span className="text-sm underline underline-offset-4">שינוי</span>
        </button>
      )}

      {step === "date" && (
        <Step n={1} title="באיזה תאריך?">
          <AioDatePicker spaceId={spaceId} value={value.date} onPick={pickDay} onQuoteDay={onQuoteDay} />
          <Problem error={error} names={["date"]} />
        </Step>
      )}
      {step === "start" && (
        <Step n={2} title="מאיזו שעה?">
          {starts.length
            ? <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">{starts.map((m) => <button key={m} type="button" onClick={() => pickStart(m)} aria-pressed={value.start === toTime(m)} className={chip(value.start === toTime(m))}>{toTime(m)}</button>)}</div>
            : <p className="text-sm text-muted-foreground">אין יותר שעות פנויות להזמנה ביום הזה. בחרו תאריך אחר.</p>}
          <Problem error={error} names={["start"]} />
        </Step>
      )}
      {step === "end" && (
        <Step n={3} title={`עד איזו שעה? (מתחילים ב־${value.start})`}>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {ends.map((m) => (
              <button key={m} type="button" onClick={() => pickEnd(m)} aria-pressed={value.end === toTime(m)} className={chip(value.end === toTime(m))}>
                {toTime(m)}<span className="text-xs font-medium opacity-80">{length(m - toMin(value.start))}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setEdit("start")} className="min-h-11 text-sm font-semibold underline underline-offset-4">שינוי שעת ההתחלה</button>
          <Problem error={error} names={["duration"]} />
        </Step>
      )}
      {step === "people" && (
        <Step n={4} title="כמה משתתפים?">
          <form onSubmit={(e) => { e.preventDefault(); if (Number(people) >= 1) confirmPeople(); }} className="space-y-3">
            <div className="flex items-center gap-2">
              <button type="button" aria-label="פחות" disabled={!(Number(people) > 1)} onClick={() => setPeople(Number(people) - 1)} className="flex h-12 w-12 items-center justify-center rounded-xl border border-input disabled:opacity-40"><Minus className="h-5 w-5" /></button>
              <input type="number" inputMode="numeric" min={1} max={500} aria-label="מספר משתתפים" placeholder="כמה?" value={people} onChange={(e) => setPeople(e.target.value)}
                className="h-12 w-24 rounded-xl border border-input bg-background text-center text-lg font-bold outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
              <button type="button" aria-label="יותר" onClick={() => setPeople((Number(people) || 0) + 1)} className="flex h-12 w-12 items-center justify-center rounded-xl border border-input"><Plus className="h-5 w-5" /></button>
            </div>
            <Button type="submit" disabled={!(Number(people) >= 1)} className="h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-10">הצגת החללים הפנויים</Button>
          </form>
          <Problem error={error} names={["participants"]} />
        </Step>
      )}

      {step === "date" && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <Button type="button" variant="outline" disabled={!!busy} onClick={onNow} className="h-12 rounded-xl text-base font-semibold">
            {busy === "now" ? <><Loader2 className="animate-spin" />{texts.searchLoading}</> : <><Zap />מה פנוי עכשיו</>}
          </Button>
          {edit === "date" && <button type="button" onClick={() => setEdit(null)} className="min-h-11 text-sm font-semibold underline underline-offset-4">ביטול</button>}
        </div>
      )}
      {edit && edit !== "date" && <button type="button" onClick={() => setEdit(null)} className="min-h-11 text-sm font-semibold underline underline-offset-4">ביטול</button>}
      {value.date && !edit && <button type="button" onClick={() => { setPeople(""); onClear(); }} className="min-h-11 text-sm font-semibold underline underline-offset-4">התחלה מחדש</button>}
    </div>
  );
}
