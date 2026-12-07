import { ChevronRight, ChevronLeft, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GROUPS, FIELD, addDays, longDayLabel, shortDate, weekStart, cutoffLabel, timeRange } from "@/lib/roomBooking";

export default function CalendarToolbar({ data, date, setDate, view, setView, groups, setGroups, weekSpace, setWeekSpaceId, onPreview }) {
  const { rules, today, spaces } = data;
  const step = view === "week" ? 7 : 1;
  // Opening hours of the shown day, as AIO returned them.
  const aioDay = data.aio?.hours?.[date];
  const from = weekStart(date);
  const title = view === "week" ? `${shortDate(from)} – ${shortDate(addDays(from, 6))}.${date.slice(0, 4)}` : `${longDayLabel(date)}${date === today ? " · היום" : ""}`;
  const toggle = (key) => setGroups(groups.includes(key) ? groups.filter((g) => g !== key) : [...groups, key]);

  return (
    <div className="space-y-3 p-4 border-b border-border">
      <div className="flex flex-wrap items-center gap-2">
        <Button className="h-11" onClick={() => setDate(today)}>היום</Button>
        <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => setDate(addDays(date, -step))} aria-label="הקודם"><ChevronRight /></Button>
        <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => setDate(addDays(date, step))} aria-label="הבא"><ChevronLeft /></Button>
        <p className="font-semibold px-1" aria-live="polite">{title}</p>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          מעבר לתאריך
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={cn(FIELD, "w-auto")} />
        </label>
        <div className="ms-auto inline-flex rounded-lg border border-input overflow-hidden" role="tablist" aria-label="תצוגת יומן">
          {[["day", "יומי"], ["week", "שבועי"]].map(([key, label]) => (
            <button key={key} role="tab" aria-selected={view === key} onClick={() => setView(key)}
              className={cn("h-11 px-5 text-sm font-medium", view === key ? "bg-foreground text-background" : "bg-card text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === "day" ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">חללים:</span>
          {GROUPS.map((g) => {
            const n = spaces.filter((s) => s.group === g.key).length;
            if (!n) return null;
            const on = groups.includes(g.key);
            return (
              <button key={g.key} aria-pressed={on} onClick={() => toggle(g.key)}
                className={cn("inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-sm", on ? "border-foreground bg-accent font-medium" : "border-input bg-card text-muted-foreground")}>
                {on ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}{g.label} · {n}
              </button>
            );
          })}
          <button className="text-sm font-medium underline px-2 h-9" onClick={() => setGroups(rules.default_groups)}>כל החדרים</button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="rb-week-space" className="text-sm text-muted-foreground">חדר:</label>
          <select id="rb-week-space" value={weekSpace?.id || ""} onChange={(e) => setWeekSpaceId(e.target.value)} className={cn(FIELD, "w-auto min-w-48")}>
            {spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {weekSpace && <button className="text-sm font-medium underline px-2 h-9" onClick={() => onPreview(weekSpace)}>לצפייה בחדר</button>}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        הזמנה עד {rules.max_advance_days} ימים קדימה · עד {rules.max_consecutive_hours} שעות ברצף · {aioDay ? timeRange(aioDay.open, aioDay.close) : timeRange(rules.hours_from, rules.hours_to)}
        {data.aio ? " · המועד האחרון לשינוי וביטול מופיע בכל הזמנה" : ` · שינוי וביטול עד ${cutoffLabel(rules)} לפני`}
        {rules.recurrence_enabled ? ` · סדרות עד ${rules.recurrence_max_months} חודשים` : ""}
      </p>
    </div>
  );
}