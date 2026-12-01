import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { shiftDate, weekdayOf } from "@/lib/guestBooking";

const SHORT = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const PAGE = 14;
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

// Two weeks at a time, paged with arrows or a jump to any date, up to the booking window in the rules.
export default function DayStrip({ today, closed, value, onChange, maxDays = 90 }) {
  const last = shiftDate(today, maxDays);
  const pageOf = (d) => Math.floor(Math.max(0, daysBetween(today, d)) / PAGE) * PAGE;
  const [offset, setOffset] = useState(() => pageOf(value || today));
  const days = Array.from({ length: PAGE }, (_, i) => shiftDate(today, offset + i)).filter((d) => d <= last);
  const arrow = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-card hover:bg-muted disabled:opacity-30";
  const jump = (d) => { if (!d || d < today || d > last) return; setOffset(pageOf(d)); if (!closed.includes(weekdayOf(d))) onChange(d); };
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="ימים קודמים" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))} className={arrow}><ChevronRight className="h-4 w-4" /></button>
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {days.map((d) => {
            const off = closed.includes(weekdayOf(d));
            return (
              <button key={d} type="button" disabled={off} onClick={() => onChange(d)} aria-pressed={d === value}
                className={cn("flex w-14 shrink-0 flex-col items-center rounded-2xl border py-2 transition",
                  d === value ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground/40",
                  off && "opacity-35")}>
                <span className="text-xs">{d === today ? "היום" : SHORT[weekdayOf(d)]}</span>
                <span className="text-lg font-bold leading-tight">{+d.slice(8, 10)}</span>
                <span className="text-[10px] opacity-70">{+d.slice(5, 7)}/{d.slice(2, 4)}</span>
              </button>
            );
          })}
        </div>
        <button type="button" aria-label="ימים הבאים" disabled={offset + PAGE > maxDays} onClick={() => setOffset(offset + PAGE)} className={arrow}><ChevronLeft className="h-4 w-4" /></button>
      </div>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        מעבר לתאריך
        <input type="date" min={today} max={last} value={value || ""} onChange={(e) => jump(e.target.value)}
          className="h-9 rounded-lg border border-border bg-card px-2 text-foreground" />
      </label>
    </div>
  );
}