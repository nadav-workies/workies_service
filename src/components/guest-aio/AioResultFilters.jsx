import { cn } from "@/lib/utils";

const chip = "h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition";

// Filtering and sorting work on the answer already on the page. No further call to the server.
export default function AioResultFilters({ types, value, onChange, showFreeOnly }) {
  const set = (patch) => onChange({ ...value, ...patch });
  return (
    <div className="mb-4 space-y-3">
      {types.length > 1 && (
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ type: "", typeLabel: "הכל" }, ...types].map((t) => (
            <button key={t.type} type="button" aria-pressed={value.type === t.type} onClick={() => set({ type: t.type })}
              className={cn(chip, value.type === t.type ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-muted")}>
              {t.typeLabel}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted-foreground">מיון
          <select value={value.sort} onChange={(e) => set({ sort: e.target.value })} className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base text-foreground sm:max-w-xs">
            <option value="">לפי הסדר המומלץ</option>
            <option value="price">מחיר, מהנמוך לגבוה</option>
            <option value="capacity">קיבולת, מהגדול לקטן</option>
          </select>
        </label>
        {showFreeOnly && (
          <label className="flex h-11 items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={value.freeOnly} onChange={(e) => set({ freeOnly: e.target.checked })} className="h-5 w-5 accent-[hsl(var(--primary))]" />
            רק פנויים
          </label>
        )}
      </div>
    </div>
  );
}