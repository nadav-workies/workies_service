import { useState } from "react";
import { cn } from "@/lib/utils";
import { tMin, tStr, rangeOpen } from "@/lib/guestBooking";

// Half-hour chips: first tap picks the start (and the minimum length), second tap picks the end.
export default function SlotPicker({ open, close, busy, earliest, sel, minMinutes, onChange }) {
  const [extending, setExtending] = useState(false);
  const slots = [];
  for (let m = open; m < close; m += 30) slots.push(m);
  const free = (start, minutes) => rangeOpen({ busy, start, minutes, earliest, close });
  const s = sel ? tMin(sel.start) : -1;
  const e = sel ? s + sel.minutes : -1;
  const minLen = Math.max(30, Math.ceil(minMinutes / 30) * 30);

  const tap = (m) => {
    if (extending && sel && m >= s && m + 30 - s >= minLen && free(s, m + 30 - s)) {
      onChange({ start: sel.start, minutes: m + 30 - s });
      return setExtending(false);
    }
    onChange({ start: tStr(m), minutes: free(m, minLen) ? minLen : 30 });
    setExtending(true);
  };

  if (!slots.some((m) => free(m, 30))) return <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">אין שעות פנויות ביום הזה. בחרו יום אחר.</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{extending ? "עכשיו לוחצים על שעת הסיום, או ממשיכים כך." : "לוחצים על שעת ההתחלה."}</p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
        {slots.map((m) => {
          const taken = !free(m, 30);
          const on = m >= s && m < e;
          return (
            <button key={m} type="button" disabled={taken} onClick={() => tap(m)} aria-pressed={on}
              className={cn("h-11 rounded-xl border text-sm font-semibold tabular-nums transition",
                on ? "border-primary bg-primary text-primary-foreground" : taken ? "border-transparent bg-muted text-muted-foreground/50 line-through" : "border-border bg-card hover:border-primary")}>
              {tStr(m)}
            </button>
          );
        })}
      </div>
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-border bg-card" />פנוי</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-primary" />הבחירה שלך</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-muted" />תפוס</span>
      </div>
    </div>
  );
}