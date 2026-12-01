import { cn } from "@/lib/utils";
import { shiftDate, weekdayOf } from "@/lib/guestBooking";

const SHORT = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

// Three weeks of days to swipe through. Closed days are shown but can't be chosen.
export default function DayStrip({ today, closed, value, onChange }) {
  const days = Array.from({ length: 21 }, (_, i) => shiftDate(today, i));
  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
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
  );
}