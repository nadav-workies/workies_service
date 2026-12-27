import { useState } from "react";
import { Search, Zap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioDayNotice from "@/components/guest-aio/AioDayNotice";
import { hoursOf, startsOf, minDate, toMin, toTime } from "@/lib/guestAio";

const NONE = { open: false, byQuote: false };

const field = "h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
const label = "block min-w-0 space-y-1 text-xs font-medium text-muted-foreground";
const Problem = ({ error, name }) => (error?.field === name ? <span role="alert" className="block text-xs font-normal text-destructive">{error.message}</span> : null);

// Everything starts empty. Nothing is searched until the customer has chosen a date and hours.
export default function AioSearchForm({ value, onChange, weekly, types, texts, busy, error, onSearch, onNow, onQuote, onClear }) {
  const [closed, setClosed] = useState(false);
  const hours = value.date ? hoursOf(weekly, value.date) : NONE;
  const starts = startsOf(hours, value.date);
  const ends = [];
  if (value.start) for (let m = toMin(value.start) + 30; m <= toMin(hours.to); m += 30) ends.push(m);
  const quoteDay = !hours.open && hours.byQuote;

  // A closed day cannot be chosen: the date stays as it was and the reason is shown.
  const pickDate = (date) => {
    if (!date) return;
    const next = hoursOf(weekly, date);
    if (!next.open && !next.byQuote) return setClosed(true);
    setClosed(false);
    // Hours already chosen stay only when they still fit the new day. Nothing is filled in for the customer.
    const starts = startsOf(next, date);
    const start = value.start && starts.includes(toMin(value.start)) ? value.start : "";
    const end = start && value.end && toMin(value.end) <= toMin(next.to) ? value.end : "";
    onChange({ ...value, date, start, end });
  };
  const pickStart = (start) => {
    const keep = start && value.end && toMin(value.end) > toMin(start) && toMin(value.end) <= toMin(hours.to);
    onChange({ ...value, start, end: keep ? value.end : "" });
  };
  const ready = value.date && value.start && value.end && Number(value.people) >= 1;
  const touched = value.date || value.start || value.people || value.type;

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSearch(); }} className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-5">
      <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-5">
        <label className={`${label} col-span-2 lg:col-span-1`}>תאריך
          <input type="date" required min={minDate(weekly)} value={value.date} onChange={(e) => pickDate(e.target.value)} className={field} />
          {closed && texts.closedDay && <span role="alert" className="block text-xs font-normal text-destructive">{texts.closedDay}</span>}
          <Problem error={error} name="date" />
        </label>
        {!quoteDay && (
          <>
            <label className={label}>שעת התחלה
              <select value={value.start} disabled={!value.date} onChange={(e) => pickStart(e.target.value)} className={field}>
                <option value="">{value.date ? "בחירה" : "קודם תאריך"}</option>
                {starts.map((m) => <option key={m}>{toTime(m)}</option>)}
              </select>
              <Problem error={error} name="start" />
            </label>
            <label className={label}>שעת סיום
              <select value={value.end} disabled={!value.start} onChange={(e) => onChange({ ...value, end: e.target.value })} className={field}>
                <option value="">{value.start ? "בחירה" : "קודם התחלה"}</option>
                {ends.map((m) => <option key={m}>{toTime(m)}</option>)}
              </select>
              <Problem error={error} name="duration" />
            </label>
          </>
        )}
        <label className={label}>משתתפים
          <input type="number" inputMode="numeric" required min={1} max={500} placeholder="כמה?" value={value.people} onChange={(e) => onChange({ ...value, people: e.target.value })} className={field} />
          <Problem error={error} name="participants" />
        </label>
        <label className={label}>סוג חלל (לא חובה)
          <select value={value.type} onChange={(e) => onChange({ ...value, type: e.target.value })} className={field}>
            <option value="">כל הסוגים</option>
            {types.map((t) => <option key={t.type} value={t.type}>{t.typeLabel}</option>)}
          </select>
          <Problem error={error} name="type" />
        </label>
      </div>
      {quoteDay && <AioDayNotice byQuote texts={texts} onQuote={onQuote} className="mt-4" />}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {!quoteDay && (
          <Button type="submit" disabled={!!busy || !ready} className="h-12 rounded-xl text-base font-semibold">
            {busy === "search" ? <><Loader2 className="animate-spin" />{texts.searchLoading}</> : <><Search />בדיקת זמינות</>}
          </Button>
        )}
        <Button type="button" variant="outline" disabled={!!busy} onClick={onNow} className="h-12 rounded-xl text-base font-semibold">
          {busy === "now" ? <><Loader2 className="animate-spin" />{texts.searchLoading}</> : <><Zap />מה פנוי עכשיו</>}
        </Button>
      </div>
      {touched && onClear && (
        <button type="button" onClick={() => { setClosed(false); onClear(); }} className="mt-2 min-h-11 text-sm font-semibold underline underline-offset-4">ניקוי והצגת כל החללים</button>
      )}
    </form>
  );
}