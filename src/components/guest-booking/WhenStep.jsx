import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const field = "h-12 w-full rounded-xl border border-input bg-card px-3 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
const TIMES = Array.from({ length: 28 }, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const DURATIONS = [60, 90, 120, 180, 240, 300, 360, 480, 600];
const durLabel = (m) => (m % 60 ? `${Math.floor(m / 60)}.5 שעות` : m === 60 ? "שעה" : m === 120 ? "שעתיים" : `${m / 60} שעות`);

export default function WhenStep({ value, onChange, onSubmit, loading, submitLabel = "הצגת חללים פנויים" }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="rounded-2xl border border-border bg-card p-5 shadow-sm md:p-7">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1.5 text-sm font-medium">תאריך
          <input type="date" required min={today} value={value.date} onChange={set("date")} className={field} />
        </label>
        <label className="space-y-1.5 text-sm font-medium">שעת התחלה
          <select value={value.start} onChange={set("start")} className={field}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <label className="space-y-1.5 text-sm font-medium">משך
          <select value={value.minutes} onChange={(e) => onChange({ ...value, minutes: Number(e.target.value) })} className={field}>
            {DURATIONS.map((m) => <option key={m} value={m}>{durLabel(m)}</option>)}
          </select>
        </label>
        <label className="space-y-1.5 text-sm font-medium">משתתפים
          <input type="number" required min={1} max={200} value={value.people} onChange={set("people")} className={field} />
        </label>
      </div>
      <Button type="submit" disabled={loading} className="mt-6 h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-8">
        {loading ? <Loader2 className="animate-spin" /> : <Search />}{submitLabel}
      </Button>
    </form>
  );
}