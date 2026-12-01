import { Search } from "lucide-react";
import { niceDate, durationLabel } from "@/lib/guestBooking";

// One line instead of the whole search form, once results are shown.
export default function SearchSummary({ when, onEdit }) {
  return (
    <button type="button" onClick={onEdit} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-right shadow-sm">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Search className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{niceDate(when.date)}</span>
        <span className="block truncate text-xs text-muted-foreground">{when.start} · {durationLabel(when.minutes)} · {when.people} משתתפים</span>
      </span>
      <span className="shrink-0 text-sm font-semibold underline underline-offset-4">שינוי</span>
    </button>
  );
}