import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { durationLabel } from "@/lib/guestBooking";

const field = "h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
const label = "min-w-0 space-y-1 text-xs font-medium text-muted-foreground";
const TIMES = Array.from({ length: 28 }, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const DURATIONS = [60, 90, 120, 180, 240, 300, 360, 480, 600];

// Compact search: date on its own row on phones, then two fields per row.
export default function WhenStep({ value, onChange, onSubmit, loading }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="rounded-2xl border border-border bg-card p-4 shadow-sm md:p-5">
      <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr_auto]">
        <label className={`${label} col-span-2 lg:col-span-1`}>תאריך
          <input type="date" required min={today} value={value.date} onChange={set("date")} className={field} />
        </label>
        <label className={label}>שעת התחלה
          <select value={value.start} onChange={set("start")} className={field}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <label className={label}>משך
          <select value={value.minutes} onChange={(e) => onChange({ ...value, minutes: Number(e.target.value) })} className={field}>
            {DURATIONS.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
          </select>
        </label>
        <label className={label}>משתתפים
          <input type="number" required min={1} max={200} value={value.people} onChange={set("people")} className={field} />
        </label>
        <Button type="submit" disabled={loading} className="h-11 rounded-xl font-semibold lg:px-6">
          {loading ? <Loader2 className="animate-spin" /> : <Search />}חיפוש
        </Button>
      </div>
    </form>
  );
}