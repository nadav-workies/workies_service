import { X } from "lucide-react";
import { showDate, todayIL } from "@/lib/guestAio";

const MAX = 10;

// The dates the customer is asking about, up to ten. Choosing a date in the field adds it to the list.
export default function AioQuoteDates({ dates, onChange, error }) {
  const add = (date) => date && !dates.includes(date) && onChange([...dates, date].sort());
  return (
    <div className="space-y-2">
      <label className="block space-y-1 text-xs font-medium text-muted-foreground">תאריכים (עד {MAX})
        <input type="date" value="" min={todayIL()} disabled={dates.length >= MAX} onChange={(e) => add(e.target.value)} aria-invalid={!!error}
          className="h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50" />
        {error && <span role="alert" className="block text-xs font-normal text-destructive">{error}</span>}
      </label>
      {dates.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {dates.map((d) => (
            <li key={d} className="flex items-center rounded-xl border border-input bg-card pr-3 text-sm font-semibold">
              <span dir="ltr" className="tabular-nums">{showDate(d)}</span>
              <button type="button" aria-label={`הסרת ${showDate(d)}`} onClick={() => onChange(dates.filter((x) => x !== d))} className="flex h-11 w-11 items-center justify-center">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}