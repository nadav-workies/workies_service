import { tMin, tStr, rangeOpen, durationLabel } from "@/lib/guestBooking";

const field = "h-11 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
const label = "min-w-0 space-y-1 text-xs font-medium text-muted-foreground";

// Start time and length as fields. They show and change the same selection as the slot chips.
export default function TimeFields({ open, close, busy, earliest, sel, minMinutes, onChange }) {
  const minLen = Math.max(30, Math.ceil(minMinutes / 30) * 30);
  const starts = [];
  for (let m = open; m + minLen <= close; m += 30) if (rangeOpen({ busy, start: m, minutes: 30, earliest, close })) starts.push(m);
  const from = sel ? tMin(sel.start) : null;
  const lengths = [];
  for (let len = minLen; from !== null && from + len <= close; len += 30) lengths.push(len);
  return (
    <div className="grid grid-cols-2 gap-3 sm:max-w-md">
      <label className={label}>שעת התחלה
        <select className={field} value={sel?.start || ""} onChange={(e) => onChange({ start: e.target.value, minutes: sel?.minutes || minLen })}>
          <option value="" disabled>בחירה</option>
          {sel && !starts.includes(from) && <option>{sel.start}</option>}
          {starts.map((m) => <option key={m}>{tStr(m)}</option>)}
        </select>
      </label>
      <label className={label}>משך
        <select className={field} disabled={!sel} value={sel?.minutes || minLen} onChange={(e) => onChange({ start: sel.start, minutes: Number(e.target.value) })}>
          {sel && !lengths.includes(sel.minutes) && <option value={sel.minutes}>{durationLabel(sel.minutes)}</option>}
          {(lengths.length ? lengths : [minLen]).map((len) => <option key={len} value={len}>{durationLabel(len)}</option>)}
        </select>
      </label>
    </div>
  );
}