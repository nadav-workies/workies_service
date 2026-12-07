import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { dayLabel, creditsLabel, timeRange } from "@/lib/roomBooking";

// Where this month's credits went, one row per booking.
export default function CreditsUsage({ usage }) {
  const [open, setOpen] = useState(false);
  if (!usage.length) return <p className="text-xs text-muted-foreground">עוד לא נוצלו קרדיטים החודש.</p>;
  return (
    <div>
      <button type="button" className="flex items-center gap-1 text-sm font-medium min-h-11" onClick={() => setOpen(!open)} aria-expanded={open}>
        פירוט הניצול החודש ({usage.length})
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="divide-y divide-border text-sm">
          {usage.map((u) => (
            <li key={u.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-medium truncate">{u.space_name}</p>
                <p className="text-xs text-muted-foreground">{dayLabel(u.date)} · {u.unit === "day" ? "יום שלם" : timeRange(u.start, u.end)}{u.user_name ? ` · ${u.user_name}` : ""}</p>
              </div>
              <div className="text-end shrink-0">
                <p className="font-semibold tabular-nums">{creditsLabel(u.credits)}</p>
                {u.prepaid > 0 && <p className="text-xs text-muted-foreground">{u.prepaid} מחבילה שנרכשה</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}