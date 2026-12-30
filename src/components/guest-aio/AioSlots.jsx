import { freeEnd, minLength, toMin, toTime } from "@/lib/guestAio";
import { cn } from "@/lib/utils";

// The half hours of one day. A free one sets the start, and the end is chosen from what is still free after it.
export default function AioSlots({ day, space, sel, onSel }) {
  const min = minLength(space);
  const slots = [];
  for (let m = toMin(day.from); m + 30 <= toMin(day.to); m += 30) slots.push(m);
  const picked = sel.date === day.date && sel.start;
  const start = picked ? toMin(sel.start) : null;
  const end = picked ? toMin(sel.end) : null;
  const ends = [];
  if (picked) for (let m = start + min; m <= freeEnd(day, start); m += 30) ends.push(m);
  const canStart = (m) => freeEnd(day, m) - m >= min;
  const choose = (m) => {
    const length = picked ? Math.max(end - start, min) : min;
    onSel({ date: day.date, start: toTime(m), end: toTime(m + (length <= freeEnd(day, m) - m ? length : min)) });
  };

  if (!slots.some(canStart)) return <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">אין מועד פנוי ביום הזה</p>;
  return (
    <div className="space-y-3">
      <div dir="ltr" className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {slots.map((m) => {
          const on = picked && m >= start && m < end;
          return (
            <button key={m} type="button" disabled={!canStart(m) && !on} aria-pressed={!!on} onClick={() => choose(m)}
              className={cn("h-11 rounded-xl border text-sm font-semibold tabular-nums transition",
                on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-accent",
                "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground disabled:line-through")}>
              {toTime(m)}
            </button>
          );
        })}
      </div>
      {picked && (
        <label className="block space-y-1 text-xs font-medium text-muted-foreground sm:max-w-xs">עד שעה
          <select value={sel.end} onChange={(e) => onSel({ ...sel, end: e.target.value })} className="h-11 w-full rounded-xl border border-input bg-background px-3 text-base text-foreground">
            {ends.map((m) => <option key={m}>{toTime(m)}</option>)}
          </select>
        </label>
      )}
      {space.minimumMinutes > 30 && <p className="text-xs text-muted-foreground">מינימום הזמנה: {space.minimumMinutes} דקות</p>}
    </div>
  );
}