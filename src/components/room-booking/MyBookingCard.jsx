import { cn } from "@/lib/utils";
import { STATUS, dayLabel, timeRange } from "@/lib/roomBooking";

// One booking as a card, for narrow screens: the actions are always visible without sideways scrolling.
export default function MyBookingCard({ b, today, color, upcoming, onShow, onOpen }) {
  return (
    <li className="p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{dayLabel(b.date)}{b.date === today ? " · היום" : ""}</p>
          <p className="text-sm tabular-nums">{b.unit === "day" ? "יום שלם" : timeRange(b.start, b.end)}</p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS[b.status]?.cls)}>{STATUS[b.status]?.label}</span>
      </div>
      <p className="text-sm"><span className="inline-block w-2.5 h-2.5 rounded-full me-2 bg-muted-foreground" style={{ background: color }} />{b.space_name}</p>
      {(b.title || b.credits > 0) && (
        <p className="text-sm text-muted-foreground">{[b.title, b.credits ? `${b.credits} קרדיטים` : ""].filter(Boolean).join(" · ")}</p>
      )}
      <div className="flex gap-2 pt-1">
        <button className="h-11 flex-1 rounded-lg border border-input text-sm font-semibold" onClick={() => onShow(b)}>הצג ביומן</button>
        {upcoming && <button className="h-11 flex-1 rounded-lg bg-foreground text-background text-sm font-semibold" onClick={() => onOpen(b)}>פרטים ושינוי</button>}
      </div>
    </li>
  );
}